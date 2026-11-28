import hashlib
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from database import get_db
from deps import get_current_user
from models import Claim, FoodListing, NgoTransfer, User

router = APIRouter(prefix="/impact", tags=["impact"])


@router.get("/stats")
def platform_impact(db: Session = Depends(get_db)):
    """Global impact metrics: meals saved, kg of food diverted, CO2e emissions avoided."""
    delivered_servings = (
        db.scalar(select(func.sum(FoodListing.quantity_servings)).where(FoodListing.status == "delivered"))
        or 0
    )
    transfer_servings = (
        db.scalar(select(func.sum(NgoTransfer.quantity_servings)).where(NgoTransfer.status == "completed"))
        or 0
    )
    total_servings = delivered_servings + transfer_servings

    # Environmental constants:
    # 1 serving ≈ 0.40 kg food
    # 1 kg diverted food ≈ 1.90 kg CO2e emissions avoided
    # 1 serving ≈ 400 litres of water saved (supply chain agriculture)
    # 1 mature tree absorbs ~21 kg CO2/year -> equivalent trees
    kg_diverted = round(total_servings * 0.4, 1)
    co2_kg = round(kg_diverted * 1.9, 1)
    water_litres = round(total_servings * 400)
    trees_equiv = round(co2_kg / 21.0, 1)

    completed_pickups = db.scalar(select(func.count(Claim.id)).where(Claim.status == "completed")) or 0

    return {
        "meals_saved": total_servings,
        "kg_diverted": kg_diverted,
        "co2_prevented_kg": co2_kg,
        "water_saved_litres": water_litres,
        "trees_equivalent": trees_equiv,
        "completed_deliveries": completed_pickups,
    }


@router.get("/certificate")
def donor_certificate(db: Session = Depends(get_db), donor: User = Depends(get_current_user)):
    """Generate official impact certificate metadata for a donor."""
    donor_servings = (
        db.scalar(
            select(func.sum(FoodListing.quantity_servings)).where(
                FoodListing.donor_id == donor.id,
                FoodListing.status == "delivered",
            )
        )
        or 0
    )
    kg_diverted = round(donor_servings * 0.4, 1)
    co2_kg = round(kg_diverted * 1.9, 1)

    # Verification token
    raw_str = f"P2P-CERT-{donor.id}-{donor_servings}-{donor.created_at}"
    cert_id = "P2P-" + hashlib.sha256(raw_str.encode()).hexdigest()[:10].upper()

    return {
        "certificate_id": cert_id,
        "donor_name": donor.org_name or donor.name,
        "donor_address": donor.address or "Chennai, India",
        "meals_contributed": donor_servings,
        "kg_diverted": kg_diverted,
        "co2_saved_kg": co2_kg,
        "issued_at": datetime.now(timezone.utc).strftime("%d %B %Y"),
        "issuer": "Plate2Plate Food Redistribution Network",
        "status": "Verified Impact Certificate",
    }
