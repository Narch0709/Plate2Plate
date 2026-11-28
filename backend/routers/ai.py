from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ai_engine import rank_ngos_for_listing, surplus_ai
from database import get_db
from deps import get_current_user
from models import FoodListing, User

router = APIRouter(prefix="/ai", tags=["ai"])


class SurplusPredictRequest(BaseModel):
    event_type: str = Field(default="buffet", description="buffet, wedding, corporate, party, conference, daily_prep")
    attendees: int = Field(default=100, ge=10, le=5000)
    meal_type: str = Field(default="dinner", description="breakfast, lunch, dinner, snack")
    day_of_week: int = Field(default=5, ge=0, le=6, description="0=Mon, 6=Sun")
    planned_servings: int = Field(default=120, ge=10, le=6000)


@router.post("/predict-surplus")
def predict_surplus(data: SurplusPredictRequest, user: User = Depends(get_current_user)):
    """Predict expected surplus servings using trained scikit-learn RandomForest model."""
    return surplus_ai.predict(
        event_type=data.event_type,
        attendees=data.attendees,
        meal_type=data.meal_type,
        day_of_week=data.day_of_week,
        planned_servings=data.planned_servings,
    )


@router.get("/model-info")
def model_info():
    """Return model architecture, training details, and verified evaluation metrics."""
    return surplus_ai.metrics


@router.get("/match/{listing_id}")
def match_ngos(listing_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Rank registered verified NGOs by matching compatibility for a food listing."""
    listing = db.get(FoodListing, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    # NGO contact details are only for the donor who owns the listing, or an admin
    if user.role != "admin" and listing.donor_id != user.id:
        raise HTTPException(status_code=403, detail="You can only view matches for your own listings")
    return rank_ngos_for_listing(db, listing)
