"""Run with unittest. No application database, email delivery or external requests."""
from concurrent.futures import ThreadPoolExecutor
from tempfile import TemporaryDirectory
from threading import Barrier
from datetime import datetime, timedelta, timezone
from unittest import TestCase
from unittest.mock import patch

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from alembic.operations import Operations
from alembic.migration import MigrationContext
from pathlib import Path
from runpy import run_path

from database import Base, get_db
from deps import get_current_user
from models import User, FoodListing, Claim
from routers import listings, claims, workspace, admin, transfers, impact


class Rescue(TestCase):
    def setUp(self):
        engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
        Base.metadata.create_all(engine)
        self.addCleanup(engine.dispose)
        self.db = Session(engine)
        self.addCleanup(self.db.close)
        app = FastAPI()
        for module in (listings, claims, workspace, admin, transfers, impact):
            app.include_router(module.router)
        for i, role in enumerate(["donor", "ngo", "admin", "ngo"], 1):
            self.db.add(User(id=i, role=role, name=role, email=f"test{i}@example.org",
                             password_hash="unused", is_verified=True))
        self.db.commit()
        self.actor = 1
        app.dependency_overrides[get_db] = lambda: self.db
        app.dependency_overrides[get_current_user] = lambda: self.db.get(User, self.actor)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def test_revision_round_trip(self):
        migration = run_path(str(next(Path(__file__).parent.glob("alembic/versions/*rescue_details.py"))))
        with self.db.get_bind().begin() as conn:
            with Operations.context(MigrationContext.configure(conn)):
                migration["downgrade"]()
                migration["upgrade"]()
        self.assertEqual(self.client.get("/profile").json()["name"], "donor")

    @patch("routers.claims.send_otp_notification")
    @patch("routers.claims.send_claim_notification")
    def test_delivery(self, *_):
        now = datetime.now(timezone.utc)
        body = dict(title="Rice", food_type="Cooked meals", quantity_servings=20, address="Kitchen",
                    prepared_at=now.isoformat(), safe_until=(now + timedelta(hours=1)).isoformat(),
                    storage="Insulated container", quantity="2 boxes", safety="Contains milk")
        client = self.client
        self.assertEqual(client.post("/listings", json=body).status_code, 201)
        self.assertEqual(client.get("/admin/activity").status_code, 403)
        self.actor = 2
        self.assertEqual(client.get("/listings").json()[0]["storage"], body["storage"])
        profile = client.get("/profile").json()
        self.assertEqual(client.put("/profile", json={**profile, "capacity": 30}).json()["capacity"], 30)
        self.assertEqual(client.post("/claims/listing/1").status_code, 201)
        self.assertEqual(client.post("/claims/listing/1").status_code, 409)
        self.assertEqual(client.put("/claims/1/volunteer", json={"volunteer":"Alex"}).status_code, 200)
        self.assertEqual(client.post("/claims/1/start").status_code, 200)
        self.actor = 1
        self.assertEqual(client.get("/claims/incoming").json()[0]["volunteer"], "Alex")
        result = client.post("/claims/1/otp").json()
        code = result["otp"]
        expiry = datetime.fromisoformat(result["expires_at"])
        self.assertIsNotNone(expiry.tzinfo)
        self.assertGreater(expiry, now)
        self.assertLessEqual(expiry, datetime.now(timezone.utc) + timedelta(minutes=10))
        self.actor = 2
        self.assertNotIn("otp", client.get("/claims/mine").text)
        wrong = "000000" if code != "000000" else "111111"
        self.assertEqual(client.post("/claims/1/verify-pickup", json={"otp": wrong}).status_code, 400)
        self.assertEqual(client.post("/claims/1/location", json={"latitude": 12, "longitude": 77}).status_code, 200)
        track = client.get("/claims/1/track").json()
        self.assertIsNone(track["eta_minutes"])
        self.assertIsNotNone(datetime.fromisoformat(track["last_update"]).tzinfo)
        self.assertEqual(client.post("/claims/1/verify-pickup", json={"otp": code}).status_code, 200)
        self.assertEqual(client.post("/claims/1/deliver").status_code, 200)
        self.assertEqual(client.get("/impact/deliveries").json()[0]["quantity_servings"], 20)
        self.actor = 4
        self.assertEqual(client.get("/impact/deliveries").json(), [])
        self.actor = 3
        self.assertTrue(client.get("/admin/activity").json())

    @patch("routers.claims.send_claim_notification")
    def test_simultaneous_claims(self, notify):
        # Use independent connections and synchronize both reads before the guarded write.
        with TemporaryDirectory() as folder:
            engine = create_engine("sqlite:///" + (Path(folder) / "claims.db").as_posix())
            try:
                Base.metadata.create_all(engine)
                with Session(engine) as db:
                    for i, role in enumerate(("donor", "ngo", "ngo"), 1):
                        db.add(User(id=i, name=role, role=role, email=f"race{i}@example.org",
                                    password_hash="unused", is_verified=True))
                    db.add(FoodListing(id=1, donor_id=1, title="Bread", food_type="Bakery items",
                                       address="Bakery", quantity_servings=5,
                                       safe_until=datetime.now(timezone.utc) + timedelta(hours=1)))
                    db.commit()
                barrier = Barrier(2)

                class RacingSession(Session):
                    def scalar(self, statement, *args, **kwargs):
                        value = super().scalar(statement, *args, **kwargs)
                        if isinstance(value, FoodListing):
                            barrier.wait(timeout=10)
                        return value

                def attempt(ngo_id):
                    with RacingSession(engine) as db:
                        try:
                            claims.claim_listing(1, db, db.get(User, ngo_id))
                            return 201
                        except HTTPException as error:
                            return error.status_code

                with ThreadPoolExecutor(max_workers=2) as pool:
                    self.assertEqual(sorted(pool.map(attempt, [2, 3])), [201, 409])
                with Session(engine) as db:
                    self.assertEqual(len(db.scalars(select(Claim)).all()), 1)
                notify.assert_called_once()
            finally:
                engine.dispose()

    def test_directory_and_transfers(self):
        client = self.client
        self.actor = 3
        contact = {"phone": None, "address": "Receiving kitchen"}
        self.assertEqual(client.put("/admin/contacts/1", json=contact).json(), contact)
        self.assertEqual(len(client.get("/admin/contacts").json()), 4)
        self.assertEqual(client.post("/admin/ngos/2/reject").status_code, 409)
        self.actor = 2
        self.assertEqual(client.put("/admin/contacts/1", json=contact).status_code, 403)
        body = dict(kind="request", other_ngo_id=4, item_description="Fruit", quantity_servings=25)
        self.assertEqual(client.post("/transfers", json=body).status_code, 201)
        self.assertEqual(client.post("/transfers/1/respond", json={"accept":True}).status_code, 403)
        self.actor = 4
        self.assertEqual(client.post("/transfers/1/respond", json={"accept":True}).status_code, 200)
        self.assertEqual(client.post("/transfers/1/dispatch").status_code, 200)
        self.assertEqual(client.post("/transfers/1/receive").status_code, 403)
        self.actor = 2
        self.assertEqual(client.post("/transfers/1/receive").json()["status"], "completed")
        self.assertEqual(client.get("/impact/stats").json()["meals_saved"], 25)
        self.assertEqual(client.get("/impact/deliveries").json(), [])
