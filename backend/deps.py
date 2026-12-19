from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jwt import InvalidTokenError
from sqlalchemy.orm import Session

from database import get_db
from models import User
from security import decode_access_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def authenticated(
    token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> User:
    error = HTTPException(
        status_code=401,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
        user_id = int(payload["sub"])
    except (InvalidTokenError, KeyError, ValueError):
        raise error
    user = db.get(User, user_id)
    if user is None or user.disabled or user.session_version != payload.get("v"):
        raise error
    return user


def get_current_user(user: User = Depends(authenticated)) -> User:
    if user.role in ("ngo", "donor") and not user.is_verified:
        raise HTTPException(403, "Approval required")
    return user


def require_role(*roles: str):
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="You don't have permission to do this")
        return user

    return checker

def verified_ngo(user: User = Depends(require_role("ngo"))) -> User:
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Your NGO is waiting for admin approval")
    return user