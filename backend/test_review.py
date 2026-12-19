from io import BytesIO
from secrets import token_urlsafe
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app
from models import User
from security import create_access_token


class Review(TestCase):
    def test_auth_cors_on_database_failure(self):
        from sqlalchemy.exc import ProgrammingError

        def unavailable():
            raise ProgrammingError("SELECT private_column", {}, Exception("private details"))

        app.dependency_overrides[get_db] = unavailable
        self.addCleanup(app.dependency_overrides.pop, get_db)
        client = TestClient(app)
        self.addCleanup(client.close)
        origin = "http://localhost:5173"
        for path in ("/auth/login", "/auth/register"):
            preflight = client.options(path, headers={
                "Origin": origin, "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            })
            self.assertEqual(preflight.status_code, 200)
            self.assertEqual(preflight.headers["access-control-allow-origin"], origin)
            with self.assertLogs("main", level="ERROR") as log:
                res = client.post(path, headers={"Origin": origin})
            self.assertEqual(res.status_code, 503)
            self.assertEqual(res.headers["access-control-allow-origin"], origin)
            self.assertIn("detail", res.json())
            self.assertNotIn("private", res.text + str(log.output))
        blocked = client.options("/auth/register", headers={
            "Origin": "https://untrusted.invalid", "Access-Control-Request-Method": "POST",
        })
        self.assertNotIn("access-control-allow-origin", blocked.headers)


    def test_upgrade(self):
        from alembic.operations import Operations
        from alembic.migration import MigrationContext
        from pathlib import Path
        from runpy import run_path
        migration = run_path(str(Path(__file__).parent / "alembic/versions/d728fa903401_review.py"))
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        with engine.begin() as conn:
            conn.exec_driver_sql("create table users(id integer primary key, role text, is_verified boolean)")
            conn.exec_driver_sql("insert into users values(1,'donor',true),(2,'ngo',true)")
            with Operations.context(MigrationContext.configure(conn)):
                migration["upgrade"]()
            self.assertEqual(conn.exec_driver_sql("select id,is_verified,disabled from users order by id").all(),
                             [(1,0,0),(2,1,0)])


    @patch("routers.review.send_email")
    def test_roles(self, mail):
        engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
        Base.metadata.create_all(engine)
        self.addCleanup(engine.dispose)
        key = patch("security.SECRET_KEY", token_urlsafe(40))
        key.start()
        self.addCleanup(key.stop)
        db = Session(engine)
        self.addCleanup(db.close)
        db.add(User(id=1, role="admin", email="staff@example.org", name="Staff", password_hash="unused"))
        db.commit()
        app.dependency_overrides[get_db] = lambda: db
        self.addCleanup(app.dependency_overrides.pop, get_db)
        c = TestClient(app)
        self.addCleanup(c.close)
        c.headers["Origin"] = "http://localhost:5173"
        queue = "/admin/applications"
        self.assertEqual(c.get(queue).status_code, 401)
        staff = {"Authorization": "Bearer " + create_access_token(1, "admin")}
        buf = BytesIO()
        Image.new("RGB", (10, 10)).save(buf, "PNG")
        data = dict(contact="Applicant", organisation="Food", kind="PAN", phone="1234567890",
                    category="Organisation", address="Test city")
        files = {"identity": ("proof.png", buf.getvalue())}
        for role in ("admin", "donor", "ngo"):
            email = role + "@example.org"
            password = token_urlsafe(18)
            res = c.post("/auth/register", json=dict(name="Person", role=role, email=email, password=password))
            if role == "admin":
                self.assertEqual(res.status_code, 422)
                continue
            self.assertEqual(res.status_code, 201)
            self.assertEqual(res.headers["access-control-allow-origin"], c.headers["Origin"])
            path = queue + "/" + str(res.json()["id"])
            login = c.post("/auth/login", data=dict(username=email, password=password))
            self.assertEqual(login.status_code, 200)
            self.assertEqual(login.headers["access-control-allow-origin"], c.headers["Origin"])
            token = login.json()["access_token"]
            auth = {"Authorization": "Bearer " + token}
            if role == "ngo":
                files["certificate"] = files["identity"]
            def apply():
                self.assertEqual(c.post("/application", data=data, files=files, headers=auth).json()["state"], "PENDING")
            def decide(action):
                result = c.post(path+"?action="+action, data={"reason":"Correct name"} if action in ("REJECTED","RESUBMISSION_REQUIRED") else {}, headers=staff)
                self.assertEqual(result.json()["state"], action)
            apply()
            portal = "/listings" if role == "ngo" else "/listings/mine"
            self.assertEqual(c.get(portal, headers=auth).status_code, 403)
            self.assertEqual(c.post("/claims/listing/1", headers=auth).status_code, 403)
            self.assertEqual(c.post(path+"?action=REJECTED", headers=staff).status_code, 422)
            decide("REJECTED")
            self.assertEqual(c.get("/application", headers=auth).json()["reason"], "Correct name")
            decide("RESUBMISSION_REQUIRED")
            apply()
            decide("UNDER_REVIEW")
            self.assertEqual(c.get(path+"/identity", headers=staff).status_code, 200)
            if role == "ngo":
                self.assertEqual(c.get(path+"/identity", headers=donor).status_code, 403)
            else:
                donor = auth
            decide("APPROVED")
            self.assertEqual(c.get(path+"/identity", headers=staff).status_code, 404)
            self.assertEqual(c.get(portal, headers=auth).status_code, 200)
            self.assertEqual(c.get(queue, headers=auth).status_code, 403)
            if role == "donor":
                self.assertEqual(c.post("/claims/listing/1", headers=auth).status_code, 403)
        self.assertTrue(mail.called)
        c.post("/auth/logout", headers=auth)
        self.assertEqual(c.get("/auth/me", headers=auth).status_code, 401)
