from typing import Annotated, Literal
from pydantic import AfterValidator, BaseModel, EmailStr, Field
from datetime import datetime, timezone


def as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


Timestamp = Annotated[datetime, AfterValidator(as_utc)]


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Literal["ngo", "donor"]
    phone: str | None = None
    org_name: str | None = None
    address: str | None = None
    latitude: float | None = None
    longitude: float | None = None


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    org_name: str | None
    is_verified: bool

    model_config = {"from_attributes": True}

class PartyPublic(BaseModel):
    id: int
    name: str
    org_name: str | None

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class ListingDetails(BaseModel):
    quantity: str | None = Field(default=None, max_length=80)
    storage: str | None = Field(default=None, max_length=200)
    safety: str | None = Field(default=None, max_length=500)
    prepared_at: Timestamp | None = None


class ListingCreate(ListingDetails):
    title: str = Field(min_length=2, max_length=150)
    food_type: str = Field(max_length=50)
    description: str | None = None
    quantity_servings: int = Field(gt=0)
    address: str = Field(max_length=300)
    latitude: float | None = None
    longitude: float | None = None
    safe_until: Timestamp
    image_url: str | None = None


class ListingOut(ListingDetails):
    id: int
    donor_id: int
    donor: PartyPublic
    title: str
    food_type: str
    description: str | None
    quantity_servings: int
    address: str
    latitude: float | None
    longitude: float | None
    safe_until: Timestamp
    status: str
    image_url: str | None = None
    created_at: Timestamp

    model_config = {"from_attributes": True}


class ClaimOut(BaseModel):
    volunteer: str | None = None
    id: int
    listing_id: int
    ngo_id: int
    listing: ListingOut
    ngo: PartyPublic
    status: str
    cancel_reason: str | None
    claimed_at: Timestamp
    picked_up_at: Timestamp | None
    delivered_at: Timestamp | None

    model_config = {"from_attributes": True}


class OtpVerify(BaseModel):
    otp: str = Field(min_length=6, max_length=6)


class OtpOut(BaseModel):
    otp: str
    expires_at: Timestamp

class NgoPublic(BaseModel):
    id: int
    name: str
    org_name: str | None
    address: str | None
    latitude: float | None
    longitude: float | None

    model_config = {"from_attributes": True}


class TransferCreate(BaseModel):
    other_ngo_id: int
    kind: Literal["offer", "request"]
    item_description: str = Field(min_length=2, max_length=200)
    quantity_servings: int = Field(gt=0)
    note: str | None = Field(default=None, max_length=300)


class TransferRespond(BaseModel):
    accept: bool


class TransferOut(BaseModel):
    id: int
    from_ngo_id: int
    to_ngo_id: int
    initiated_by_id: int
    item_description: str
    quantity_servings: int
    status: str
    note: str | None
    created_at: Timestamp

    model_config = {"from_attributes": True}


class LocationUpdate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class TrackOut(BaseModel):
    claim_id: int
    listing_id: int
    listing_status: str
    pickup_latitude: float | None
    pickup_longitude: float | None
    ngo_latitude: float | None
    ngo_longitude: float | None
    last_update: Timestamp | None
    distance_km: float | None
    eta_minutes: int | None