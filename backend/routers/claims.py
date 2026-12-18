import secrets
from realtime import queue_event
from datetime import datetime, timedelta, timezone

from notifications import send_otp_notification, send_claim_notification
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from schemas import as_utc
from sqlalchemy.orm import Session
from geo import eta_minutes, haversine_km

from database import get_db
from deps import require_role,  get_current_user
from models import Claim, FoodListing, StatusEvent, User
from schemas import ClaimOut, LocationUpdate, OtpOut, OtpVerify, TrackOut
from security import hash_password, verify_password

router = APIRouter(prefix="/claims", tags=["claims"])

OTP_VALID_MINUTES = 10
MAX_OTP_ATTEMPTS = 5


def now() -> datetime:
    return datetime.now(timezone.utc)


def verified_ngo(user: User = Depends(require_role("ngo"))) -> User:
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Your NGO is waiting for admin approval")
    return user


def log_event(db: Session, listing: FoodListing, actor: User, status: str, note: str | None = None):
    """Change the listing status, record it in the audit log, and queue a live update."""
    listing.status = status
    db.add(
        StatusEvent(
            entity_type="listing",
            entity_id=listing.id,
            status=status,
            actor_id=actor.id,
            note=note,
        )
    )
    # Everyone sees whether food is still on offer; only the people involved
    # (and the admin) see pickup progress.
    public = status in ("available", "claimed", "cancelled", "expired")
    queue_event(
        db,
        {
            "type": "listing_status",
            "listing_id": listing.id,
            "title": listing.title,
            "status": status,
            "note": note,
        },
        user_ids={listing.donor_id, actor.id},
        roles={"admin", "ngo"} if public else {"admin"},
    )


def get_ngo_claim(db: Session, claim_id: int, ngo: User) -> Claim:
    claim = db.get(Claim, claim_id)
    if not claim or claim.ngo_id != ngo.id:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim


@router.get("/mine", response_model=list[ClaimOut])
def my_claims(db: Session = Depends(get_db), ngo: User = Depends(verified_ngo)):
    stmt = select(Claim).where(Claim.ngo_id == ngo.id).order_by(Claim.claimed_at.desc())
    return db.scalars(stmt).all()


@router.get("/incoming", response_model=list[ClaimOut])
def incoming_claims(db: Session = Depends(get_db), donor: User = Depends(require_role("donor"))):
    stmt = (
        select(Claim)
        .join(FoodListing, Claim.listing_id == FoodListing.id)
        .where(FoodListing.donor_id == donor.id)
        .order_by(Claim.claimed_at.desc())
    )
    return db.scalars(stmt).all()


@router.post("/listing/{listing_id}", response_model=ClaimOut, status_code=201)
def claim_listing(
    listing_id: int,
    db: Session = Depends(get_db),
    ngo: User = Depends(verified_ngo),
):
    # FOR UPDATE locks this row, so two NGOs clicking at the same moment
    # cannot both claim the same food.
    listing = db.scalar(select(FoodListing).where(FoodListing.id == listing_id).with_for_update())
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing.status != "available":
        raise HTTPException(status_code=409, detail="This food was already claimed or is no longer available")
    if as_utc(listing.safe_until) <= now():
        raise HTTPException(status_code=400, detail="This food is past its safe-until time")

    # Keep the row lock and guard the write on engines without FOR UPDATE.
    changed = db.execute(update(FoodListing).where(
        FoodListing.id == listing_id, FoodListing.status == "available",
        FoodListing.safe_until > now()
    ).values(status="claimed").execution_options(synchronize_session=False))
    if changed.rowcount != 1:
        raise HTTPException(409, "The pickup window closed or this food was claimed")

    claim = Claim(listing_id=listing.id, ngo_id=ngo.id)
    db.add(claim)
    log_event(db, listing, ngo, "claimed")
    db.commit()
    db.refresh(claim)

    # Dispatch email notification to donor
    donor_user = db.get(User, listing.donor_id)
    if donor_user:
        send_claim_notification(
            to_donor_email=donor_user.email,
            donor_name=donor_user.name,
            listing_title=listing.title,
            ngo_name=ngo.org_name or ngo.name,
        )

    return claim


@router.post("/{claim_id}/start", response_model=ClaimOut)
def start_pickup(claim_id: int, db: Session = Depends(get_db), ngo: User = Depends(verified_ngo)):
    claim = get_ngo_claim(db, claim_id, ngo)
    listing = db.get(FoodListing, claim.listing_id)
    if claim.status != "active" or listing.status != "claimed":
        raise HTTPException(status_code=400, detail="Cannot start pickup right now")
    log_event(db, listing, ngo, "in_transit")
    db.commit()
    db.refresh(claim)
    return claim


@router.post("/{claim_id}/otp", response_model=OtpOut)
def generate_otp(claim_id: int, db: Session = Depends(get_db), donor: User = Depends(require_role("donor"))):
    claim = db.get(Claim, claim_id)
    listing = db.get(FoodListing, claim.listing_id) if claim else None
    if not claim or not listing or listing.donor_id != donor.id:
        raise HTTPException(status_code=404, detail="Claim not found")
    if claim.status != "active" or listing.status not in ("claimed", "in_transit"):
        raise HTTPException(status_code=400, detail="A handover code can't be created right now")

    otp = f"{secrets.randbelow(1_000_000):06d}"
    claim.otp_hash = hash_password(otp)  # only the hash is stored
    claim.otp_expires_at = now() + timedelta(minutes=OTP_VALID_MINUTES)
    claim.otp_attempts = 0
    db.commit()

    # Dispatch email notification with OTP
    send_otp_notification(
        to_email=donor.email,
        recipient_name=donor.name,
        otp=otp,
        listing_title=listing.title,
    )

    return OtpOut(otp=otp, expires_at=claim.otp_expires_at)


@router.post("/{claim_id}/verify-pickup", response_model=ClaimOut)
def verify_pickup(
    claim_id: int,
    data: OtpVerify,
    db: Session = Depends(get_db),
    ngo: User = Depends(verified_ngo),
):
    claim = get_ngo_claim(db, claim_id, ngo)
    listing = db.get(FoodListing, claim.listing_id)
    if claim.status != "active" or listing.status != "in_transit":
        raise HTTPException(status_code=400, detail="Start the pickup first")
    if not claim.otp_hash or not claim.otp_expires_at or as_utc(claim.otp_expires_at) <= now():
        raise HTTPException(status_code=400, detail="No valid code. Ask the donor to generate a new one")
    if claim.otp_attempts >= MAX_OTP_ATTEMPTS:
        raise HTTPException(status_code=429, detail="Too many wrong attempts. Ask the donor for a new code")

    if not verify_password(data.otp, claim.otp_hash):
        claim.otp_attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail="Incorrect code")

    claim.otp_hash = None
    claim.otp_expires_at = None
    claim.picked_up_at = now()
    log_event(db, listing, ngo, "picked_up")
    db.commit()
    db.refresh(claim)
    return claim


@router.post("/{claim_id}/deliver", response_model=ClaimOut)
def deliver(claim_id: int, db: Session = Depends(get_db), ngo: User = Depends(verified_ngo)):
    claim = get_ngo_claim(db, claim_id, ngo)
    listing = db.get(FoodListing, claim.listing_id)
    if claim.status != "active" or listing.status != "picked_up":
        raise HTTPException(status_code=400, detail="Food must be picked up before it is delivered")
    claim.status = "completed"
    claim.delivered_at = now()
    log_event(db, listing, ngo, "delivered")
    db.commit()
    db.refresh(claim)
    return claim


@router.post("/{claim_id}/cancel", response_model=ClaimOut)
def cancel_claim(
    claim_id: int,
    reason: str | None = None,
    db: Session = Depends(get_db),
    ngo: User = Depends(verified_ngo),
):
    claim = get_ngo_claim(db, claim_id, ngo)
    listing = db.get(FoodListing, claim.listing_id)
    if claim.status != "active" or listing.status not in ("claimed", "in_transit"):
        raise HTTPException(status_code=400, detail="Too late to cancel this claim")

    claim.status = "cancelled"
    claim.cancel_reason = reason or "Cancelled by NGO"
    claim.otp_hash = None
    claim.otp_expires_at = None
    # Put the food back for other NGOs, unless it has expired meanwhile
    new_status = "available" if as_utc(listing.safe_until) > now() else "expired"
    log_event(db, listing, ngo, new_status, note=f"Claim cancelled: {claim.cancel_reason}")
    db.commit()
    db.refresh(claim)
    return claim

def build_track(claim: Claim, listing: FoodListing) -> TrackOut:
    distance = None
    eta = None
    # Distance to the pickup point only matters until the food is picked up
    if listing.status == "in_transit" and None not in (
        claim.last_latitude,
        claim.last_longitude,
        listing.latitude,
        listing.longitude,
    ):
        distance = round(
            haversine_km(claim.last_latitude, claim.last_longitude, listing.latitude, listing.longitude), 2
        )
        eta = eta_minutes(distance)

    return TrackOut(
        claim_id=claim.id,
        listing_id=listing.id,
        listing_status=listing.status,
        pickup_latitude=listing.latitude,
        pickup_longitude=listing.longitude,
        ngo_latitude=claim.last_latitude,
        ngo_longitude=claim.last_longitude,
        last_update=claim.last_location_at,
        distance_km=distance,
        eta_minutes=eta,
    )


@router.post("/{claim_id}/location", response_model=TrackOut)
def update_location(
    claim_id: int,
    data: LocationUpdate,
    db: Session = Depends(get_db),
    ngo: User = Depends(verified_ngo),
):
    claim = get_ngo_claim(db, claim_id, ngo)
    listing = db.get(FoodListing, claim.listing_id)
    if claim.status != "active" or listing.status not in ("in_transit", "picked_up"):
        raise HTTPException(status_code=400, detail="Tracking only works while a pickup is under way")

    claim.last_latitude = data.latitude
    claim.last_longitude = data.longitude
    claim.last_location_at = now()

    track = build_track(claim, listing)
    queue_event(
        db,
        {"type": "location", **track.model_dump(mode="json")},
        user_ids={listing.donor_id},
        roles={"admin"},
    )
    db.commit()
    return track


@router.get("/{claim_id}/track", response_model=TrackOut)
def track_claim(
    claim_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    claim = db.get(Claim, claim_id)
    listing = db.get(FoodListing, claim.listing_id) if claim else None
    allowed = listing is not None and (
        user.role == "admin" or user.id == claim.ngo_id or user.id == listing.donor_id
    )
    if not allowed:
        raise HTTPException(status_code=404, detail="Claim not found")
    return build_track(claim, listing)