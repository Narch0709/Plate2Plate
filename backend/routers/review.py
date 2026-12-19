import json
import re
from datetime import datetime, timezone
from io import BytesIO
from typing import Literal

from notifications import send_email
from fastapi import BackgroundTasks, APIRouter, Depends, Form, HTTPException, Response, UploadFile
from PIL import Image
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from database import get_db
from deps import authenticated, require_role
from models import Application, StatusEvent, User

router = APIRouter()
staff = require_role("admin")


def registration_open(db):
    latest = db.scalar(select(StatusEvent.status).where(
        StatusEvent.entity_type == "registration").order_by(StatusEvent.id.desc()).limit(1))
    return latest != "paused"


@router.post("/admin/registration/{state}")
def registration(state: Literal["open", "paused"], admin: User = Depends(staff), db: Session = Depends(get_db)):
    db.add(StatusEvent(entity_type="registration", entity_id=0, actor_id=admin.id, status=state))
    db.commit()
    return {"state": state}



def clean(file):
    raw = file.file.read(5 * 1024 * 1024 + 1)
    if len(raw) > 5 * 1024 * 1024:
        raise HTTPException(413, "Each image must be under 5 MB")
    try:
        with Image.open(BytesIO(raw), formats=["PNG", "JPEG"]) as image:
            if image.width * image.height > 16000000 or getattr(image, "is_animated", False):
                raise ValueError()
            output = BytesIO()
            copy = image.convert("RGB")
            copy.info.clear()
            copy.save(output, "JPEG", quality=90)
            return output.getvalue()
    except Exception:
        raise HTTPException(422, "Use a valid JPEG or PNG up to 16 megapixels")


def summary(row):
    if not row:
        return {}
    return dict(id=row.user_id, state=row.state, submitted=row.submitted,
                reason=row.reason, **json.loads(row.details))


@router.post("/auth/logout")
def logout(user: User = Depends(authenticated), db: Session = Depends(get_db)):
    db.execute(update(User).where(User.id == user.id).values(session_version=User.session_version + 1))
    db.commit()


@router.get("/application")
def mine(user: User = Depends(authenticated), db: Session = Depends(get_db)):
    return summary(db.get(Application, user.id))


@router.post("/application")
def submit(identity: UploadFile, certificate: UploadFile | None = None,
           kind: Literal["PAN", "Driving licence", "Business proof"] = Form(),
           phone: str = Form(min_length=7, max_length=20),
           address: str = Form(min_length=5, max_length=300),
           organisation: str = Form(min_length=2, max_length=150),
           contact: str = Form(min_length=2, max_length=100),
           category: str = Form(min_length=2, max_length=80),
           user: User = Depends(authenticated), db: Session = Depends(get_db)):
    user = db.get(User, user.id, with_for_update=True, populate_existing=True)
    row = db.get(Application, user.id)
    if user.role not in ("ngo", "donor") or user.is_verified or (row and row.state != "RESUBMISSION_REQUIRED"):
        raise HTTPException(403, "Submission unavailable")
    if user.role == "ngo" and (not certificate or kind == "Business proof"):
        raise HTTPException(422, "Representative ID and registration certificate required")
    if any(re.search(r"(?<!\d)(?:\d[ -]?){11}\d(?!\d)", value)
           for value in (contact, organisation, category, address)):
        raise HTTPException(422, "Remove personal ID numbers from text fields")
    if not re.fullmatch(r"[+]?[0-9]{7,15}", phone) or any(len(v.strip()) < 2 for v in (contact, organisation, category, address)):
        raise HTTPException(422, "Check contact details and use digits for phone")
    user.name, user.org_name, user.address, user.phone = contact, organisation, address, phone
    row = row or Application(user_id=user.id)
    row.identity = clean(identity)
    row.certificate = clean(certificate) if user.role == "ngo" else None
    row.details = json.dumps(dict(kind=kind, category=category, contact=contact,
                                  organisation=organisation, phone=phone, address=address))
    row.submitted = datetime.now(timezone.utc)
    row.state, row.reason = "PENDING", None
    db.add(row)
    db.add(StatusEvent(entity_type="application", entity_id=user.id, actor_id=user.id, status=row.state))
    db.commit()
    return summary(row)


@router.get("/admin/applications")
def queue(admin: User = Depends(staff), db: Session = Depends(get_db)):
    return [dict(**summary(row), role=u.role, email=u.email, disabled=u.disabled)
            for row, u in db.execute(select(Application, User).join(User).order_by(Application.submitted.desc()))]


@router.post("/admin/applications/{uid}")
def decide(tasks: BackgroundTasks, uid: int, action: Literal["UNDER_REVIEW", "APPROVED", "REJECTED", "RESUBMISSION_REQUIRED", "disable", "enable"],
           reason: str = Form("", max_length=300), admin: User = Depends(staff), db: Session = Depends(get_db)):
    user = db.get(User, uid, with_for_update=True)
    row = db.get(Application, uid)
    if not user or user.role not in ("ngo", "donor"):
        raise HTTPException(404, "Unknown applicant")
    reason = reason.strip()
    if action in ("disable", "enable"):
        user.disabled = int(action == "disable")
        user.session_version += 1
    else:
        if not row or row.state not in ("PENDING", "UNDER_REVIEW") and not (
                row.state == "REJECTED" and action == "RESUBMISSION_REQUIRED"):
            raise HTTPException(409, "Refresh the application queue")
        if action in ("REJECTED", "RESUBMISSION_REQUIRED") and not reason:
            raise HTTPException(422, "Explain what needs correction")
        if action == "APPROVED" and row.state != "UNDER_REVIEW":
            raise HTTPException(409, "Start review first")
        row.state, row.reason = action, reason or None
        user.is_verified = action == "APPROVED"
        if action != "UNDER_REVIEW":
            row.identity = row.certificate = None
    db.add(StatusEvent(entity_type="application", entity_id=uid, actor_id=admin.id,
                       status=action, note=reason or None))
    db.commit()
    if action in ("APPROVED", "REJECTED", "RESUBMISSION_REQUIRED"):
        message = "Application status updated to " + action.replace("_", " ") + ". Sign in to Plate2Plate for details."
        tasks.add_task(send_email, user.email, "Plate2Plate verification update", message, message)
    return summary(row)


@router.get("/admin/applications/{uid}/{part}")
def preview(uid: int, part: Literal["identity", "certificate"],
            admin: User = Depends(staff), db: Session = Depends(get_db)):
    row = db.get(Application, uid)
    if not row or row.state != "UNDER_REVIEW" or not (data := getattr(row, part)):
        raise HTTPException(404, "Document unavailable")
    db.add(StatusEvent(entity_type="application", entity_id=uid, actor_id=admin.id, status="view_" + part))
    db.commit()
    return Response(data, media_type="image/jpeg", headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})
