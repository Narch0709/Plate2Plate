from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from deps import get_current_user, require_role, verified_ngo
from models import Claim, FoodListing, StatusEvent, User
from realtime import queue_event
from schemas import as_utc

router = APIRouter(tags=["workspace"])


class Profile(BaseModel):
    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True, extra="forbid")
    name: str = Field(min_length=2, max_length=100)
    org_name: str | None = Field(max_length=150)
    address: str | None = Field(max_length=300)
    phone: str | None = Field(max_length=20)
    latitude: float | None = Field(ge=-90, le=90)
    longitude: float | None = Field(ge=-180, le=180)
    capacity: int | None = Field(gt=0, le=1000000)
    food_preference: str | None = Field(max_length=50)


@router.get("/profile", response_model=Profile)
def profile(user: User = Depends(get_current_user)):
    return user


@router.put("/profile", response_model=Profile)
def save_profile(data: Profile, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if (data.latitude is None) != (data.longitude is None):
        raise HTTPException(422, "Both coordinates are required")
    if user.role == "ngo" and not user.is_verified:
        raise HTTPException(403, "Approval pending")
    if user.role == "ngo" and data.org_name != user.org_name:
        raise HTTPException(403, "Verified organisation names cannot be changed here")
    for key, value in data.model_dump().items():
        setattr(user, key, value)
    db.add(StatusEvent(entity_type="user", entity_id=user.id, status="updated", actor_id=user.id))
    db.commit()
    return user


class Assignment(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    volunteer: str | None = Field(min_length=1, max_length=100)


@router.put("/claims/{claim_id}/volunteer")
def assign(claim_id: int, data: Assignment, db: Session = Depends(get_db), ngo: User = Depends(verified_ngo)):
    claim = db.scalar(select(Claim).where(Claim.id == claim_id, Claim.ngo_id == ngo.id).with_for_update())
    if not claim:
        raise HTTPException(404, "Claim not found")
    if claim.status != "active" or claim.listing.status not in ("claimed", "in_transit"):
        raise HTTPException(409, "This pickup cannot be reassigned")
    claim.volunteer = data.volunteer
    db.add(StatusEvent(entity_type="claim", entity_id=claim.id, status="assigned" if data.volunteer else "unassigned", actor_id=ngo.id))
    queue_event(db, {"type": "assignment", "claim_id": claim_id},
                user_ids={ngo.id, claim.listing.donor_id}, roles={"admin"})
    db.commit()
    return data


@router.get("/admin/activity")
def activity(before: int | None = None, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    stmt = select(StatusEvent.id, StatusEvent.entity_type, StatusEvent.entity_id,
                  StatusEvent.status, StatusEvent.note, StatusEvent.created_at, StatusEvent.actor_id, User.name.label("actor")
                  ).outerjoin(User, StatusEvent.actor_id == User.id)
    if before is not None:
        stmt = stmt.where(StatusEvent.id < before)
    rows = db.execute(stmt.order_by(StatusEvent.id.desc()).limit(100)).mappings()
    return [{**row, "created_at": as_utc(row.created_at)} for row in rows]


@router.get("/impact/deliveries")
def deliveries(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Role-scoped, dated deliveries only. Transfers may contain the same food.
    stmt = (select(Claim.delivered_at, FoodListing.quantity_servings, FoodListing.donor_id, Claim.ngo_id)
            .join(FoodListing, FoodListing.id == Claim.listing_id)
            .where(Claim.status == "completed", Claim.delivered_at.is_not(None)))
    if user.role == "donor":
        stmt = stmt.where(FoodListing.donor_id == user.id)
    elif user.role == "ngo":
        stmt = stmt.where(Claim.ngo_id == user.id)
    elif user.role != "admin":
        raise HTTPException(403, "Access denied")
    rows = db.execute(stmt.order_by(Claim.delivered_at.desc())).mappings()
    return [{**row, "delivered_at": as_utc(row.delivered_at)} for row in rows]


class Contact(BaseModel):
    phone: str | None = Field(max_length=20)
    address: str | None = Field(max_length=300)


@router.get("/admin/contacts")
def contacts(db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    return db.execute(select(User.id, User.phone, User.address)).mappings().all()


@router.put("/admin/contacts/{user_id}", response_model=Contact)
def edit_contact(user_id: int, data: Contact, db: Session = Depends(get_db), admin: User = Depends(require_role("admin"))):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "Account not found")
    user.phone, user.address = data.phone, data.address
    db.add(StatusEvent(entity_type="user", entity_id=user.id, status="contact_updated", actor_id=admin.id))
    db.commit()
    return data
