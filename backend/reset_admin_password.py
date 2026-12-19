"""Local database operator utility for resetting an existing admin password."""
from getpass import getpass
from sqlalchemy import select

from database import SessionLocal, engine
from models import StatusEvent, User
from security import hash_password


def main():
    if engine.url.host not in {"localhost", "127.0.0.1", "::1"}:
        raise SystemExit("Use the local PostgreSQL database.")
    with SessionLocal() as db:
        admins = dict(db.execute(select(User.id, User.email).where(
            User.role == "admin", User.disabled == 0
        ).order_by(User.id)).all())
    for uid, email in admins.items():
        print(f"{uid}  {email}")
    selection = input("Enter your admin account ID: ").strip()
    if not selection.isdecimal() or int(selection) not in admins:
        raise SystemExit("Invalid selection. No changes made.")
    uid = int(selection)
    password = getpass("New password (12 to 128 characters): ")
    if not 12 <= len(password) <= 128 or password.isspace():
        raise SystemExit("Invalid password length or blank password. No changes made.")
    if password != getpass("Confirm password: "):
        raise SystemExit("Passwords differ. No changes made.")
    digest = hash_password(password)
    with SessionLocal.begin() as db:
        user = db.scalar(select(User).where(
            User.id == uid, User.email == admins[uid], User.role == "admin",
            User.disabled == 0
        ).with_for_update())
        if user is None:
            raise SystemExit("Account changed. No changes made.")
        user.password_hash = digest
        user.session_version += 1
        db.add(StatusEvent(entity_type="user", entity_id=uid, status="local_password_reset"))
    print("Password updated. Sign in with", admins[uid])


if __name__ == "__main__":
    main()
