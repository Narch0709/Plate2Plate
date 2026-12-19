from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from deps import get_current_user
from models import Claim, Rating, User
from schemas import PartyPublic

router = APIRouter(prefix="/ratings", tags=["ratings"])


class RatingCreate(BaseModel):
    to_user_id: int
    claim_id: int | None = None
    stars: int = Field(ge=1, le=5)
    feedback: str | None = Field(default=None, max_length=300)


class RatingOut(BaseModel):
    id: int
    from_user_id: int
    to_user_id: int
    claim_id: int | None
    stars: int
    feedback: str | None
    created_at: datetime
    from_user: PartyPublic

    model_config = {"from_attributes": True}


@router.post("", response_model=RatingOut, status_code=201)
def create_rating(
    data: RatingCreate,
    db: Session = Depends(get_db),
    me: User = Depends(get_current_user),
):
    if data.to_user_id == me.id:
        raise HTTPException(status_code=400, detail="You cannot rate yourself")

    target = db.get(User, data.to_user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    # If claim_id provided, verify relation
    if data.claim_id:
        existing = db.scalar(
            select(Rating).where(Rating.claim_id == data.claim_id, Rating.from_user_id == me.id)
        )
        if existing:
            raise HTTPException(status_code=400, detail="You have already rated this handover")

    rating = Rating(
        from_user_id=me.id,
        to_user_id=data.to_user_id,
        claim_id=data.claim_id,
        stars=data.stars,
        feedback=data.feedback,
    )
    db.add(rating)
    db.commit()
    db.refresh(rating)
    return rating


@router.get("/user/{user_id}")
def user_trust_score(user_id: int, db: Session = Depends(get_db)):
    """Calculate trust score, average rating and recent reviews for a donor or NGO."""
    user = db.get(User, user_id)
    if not user or user.role == "admin" or not user.is_verified or user.disabled:
        raise HTTPException(status_code=404, detail="User not found")

    ratings = db.scalars(
        select(Rating).where(Rating.to_user_id == user_id).order_by(Rating.created_at.desc())
    ).all()

    avg_stars = round(sum(r.stars for r in ratings) / len(ratings), 1) if ratings else 5.0
    total_reviews = len(ratings)

    # Trust Score calculation (out of 100):
    # Base: 70 pts for verified account, 20 pts for rating (avg_stars/5 * 20), 10 pts for volume
    base = 75 if user.is_verified else 50
    star_pts = (avg_stars / 5.0) * 20
    vol_pts = min(10, total_reviews * 2)
    trust_score = round(min(100, base + star_pts + vol_pts))

    return {
        "user_id": user.id,
        "name": user.org_name or user.name,
        "role": user.role,
        "is_verified": user.is_verified,
        "average_stars": avg_stars,
        "total_reviews": total_reviews,
        "trust_score": trust_score,
        "reviews": [
            {
                "id": r.id,
                "stars": r.stars,
                "feedback": r.feedback,
                "created_at": r.created_at.isoformat(),
                "reviewer": r.from_user.org_name or r.from_user.name if r.from_user else "Anonymous",
            }
            for r in ratings[:10]
        ],
    }
