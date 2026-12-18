from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from deps import require_role
from models import Claim, FoodListing, NgoTransfer, StatusEvent, User
from notifications import notification_log
from realtime import queue_event
from schemas import ClaimOut, ListingOut, TransferOut, UserOut

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
def admin_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    total_users = db.scalar(select(func.count(User.id))) or 0
    total_donors = db.scalar(select(func.count(User.id)).where(User.role == "donor")) or 0
    total_ngos = db.scalar(select(func.count(User.id)).where(User.role == "ngo", User.is_verified.is_(True))) or 0
    pending_ngos = db.scalar(select(func.count(User.id)).where(User.role == "ngo", User.is_verified.is_(False))) or 0

    total_listings = db.scalar(select(func.count(FoodListing.id))) or 0
    available_listings = db.scalar(select(func.count(FoodListing.id)).where(FoodListing.status == "available")) or 0
    claimed_listings = db.scalar(select(func.count(FoodListing.id)).where(FoodListing.status.in_(["claimed", "in_transit"]))) or 0
    delivered_listings = db.scalar(select(func.count(FoodListing.id)).where(FoodListing.status == "delivered")) or 0
    expired_listings = db.scalar(select(func.count(FoodListing.id)).where(FoodListing.status == "expired")) or 0

    # Meals saved from delivered listings
    delivered_servings = (
        db.scalar(select(func.sum(FoodListing.quantity_servings)).where(FoodListing.status == "delivered"))
        or 0
    )
    # Plus completed NGO transfers
    transfer_servings = (
        db.scalar(select(func.sum(NgoTransfer.quantity_servings)).where(NgoTransfer.status == "completed"))
        or 0
    )
    total_servings_saved = delivered_servings + transfer_servings

    # 1 serving ≈ 0.4 kg food saved; 1 kg food waste ≈ 1.9 kg CO2e
    kg_food_diverted = round(total_servings_saved * 0.4, 1)
    co2_kg_prevented = round(kg_food_diverted * 1.9, 1)

    total_transfers = db.scalar(select(func.count(NgoTransfer.id))) or 0

    return {
        "donors_count": total_donors,
        "verified_ngos_count": total_ngos,
        "pending_ngos_count": pending_ngos,
        "total_users": total_users,
        "total_listings": total_listings,
        "available_listings": available_listings,
        "in_progress_listings": claimed_listings,
        "delivered_listings": delivered_listings,
        "expired_listings": expired_listings,
        "total_transfers": total_transfers,
        "meals_saved": total_servings_saved,
        "kg_diverted": kg_food_diverted,
        "co2_prevented_kg": co2_kg_prevented,
    }


@router.get("/ngos/pending", response_model=list[UserOut])
def pending_ngos(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    stmt = select(User).where(User.role == "ngo", User.is_verified.is_(False)).order_by(User.created_at.desc())
    return db.scalars(stmt).all()


@router.post("/ngos/{ngo_id}/approve", response_model=UserOut)
def approve_ngo(
    ngo_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    ngo = db.get(User, ngo_id)
    if not ngo or ngo.role != "ngo":
        raise HTTPException(status_code=404, detail="NGO not found")
    db.add(StatusEvent(entity_type="user", entity_id=ngo.id, status="approved", actor_id=admin.id))
    ngo.is_verified = True
    db.commit()
    db.refresh(ngo)
    return ngo


@router.post("/ngos/{ngo_id}/reject")
def reject_ngo(
    ngo_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    ngo = db.get(User, ngo_id)
    if not ngo or ngo.role != "ngo":
        raise HTTPException(status_code=404, detail="NGO not found")
    if ngo.is_verified:
        raise HTTPException(409, "Only pending applications can be rejected")
    db.add(StatusEvent(entity_type="user", entity_id=ngo.id, status="rejected", actor_id=admin.id))
    db.delete(ngo)
    db.commit()
    return {"message": "NGO application rejected and record removed"}


@router.get("/listings", response_model=list[ListingOut])
def all_listings(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    stmt = select(FoodListing).order_by(FoodListing.created_at.desc())
    return db.scalars(stmt).all()


@router.get("/claims", response_model=list[ClaimOut])
def all_claims(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    stmt = select(Claim).order_by(Claim.claimed_at.desc())
    return db.scalars(stmt).all()


@router.get("/transfers", response_model=list[TransferOut])
def all_transfers(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    stmt = select(NgoTransfer).order_by(NgoTransfer.created_at.desc())
    return db.scalars(stmt).all()


@router.get("/users", response_model=list[UserOut])
def all_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    stmt = select(User).order_by(User.created_at.desc())
    return db.scalars(stmt).all()


@router.post("/expire-check")
def trigger_expiry_sweep(
    db: Session = Depends(get_db),
    admin: User = Depends(require_role("admin")),
):
    """Auto-expiry job: checks listings past safe_until and marks them expired."""
    return run_expiry_sweep(db)


def run_expiry_sweep(db: Session) -> dict:
    now = datetime.now(timezone.utc)
    expired_listings = db.scalars(
        select(FoodListing).where(
            FoodListing.status == "available",
            FoodListing.safe_until <= now,
        )
    ).all()

    count = 0
    for l in expired_listings:
        l.status = "expired"
        db.add(
            StatusEvent(
                entity_type="listing",
                entity_id=l.id,
                status="expired",
                note="Automatically expired after safe-until deadline",
            )
        )
        queue_event(
            db,
            {
                "type": "listing_status",
                "listing_id": l.id,
                "title": l.title,
                "status": "expired",
                "note": "Expired",
            },
            user_ids={l.donor_id},
            roles={"admin", "ngo"},
        )
        count += 1

    if count > 0:
        db.commit()

    return {"expired_count": count, "timestamp": now.isoformat()}


@router.get("/notifications")
def get_notification_logs(
    admin: User = Depends(require_role("admin")),
):
    return notification_log
