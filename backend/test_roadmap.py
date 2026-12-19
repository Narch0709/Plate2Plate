from secrets import token_urlsafe
from unittest import TestCase
from unittest.mock import patch
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app
from seed_demo import seed_demo_data


class Roadmap(TestCase):
    def test_operations(self):
        engine = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        sessions = sessionmaker(bind=engine)
        password = token_urlsafe(24)
        with patch("seed_demo.SessionLocal", sessions):
            seed_demo_data(password)
        def isolated():
            with sessions() as db:
                yield db
        app.dependency_overrides[get_db] = isolated
        self.addCleanup(app.dependency_overrides.pop, get_db)
        client = TestClient(app)
        self.addCleanup(client.close)
        key = patch("security.SECRET_KEY", token_urlsafe(40))
        key.start()
        self.addCleanup(key.stop)
        print('--- 1. Testing Auth & One-Tap Demo Logins ---')
        r = client.post('/auth/login', data={'username': 'admin@demo.com', 'password': password})
        assert r.status_code == 200, r.text
        admin_token = r.json()['access_token']
        h_admin = {'Authorization': f'Bearer {admin_token}'}

        r = client.post('/auth/login', data={'username': 'donor@demo.com', 'password': password})
        assert r.status_code == 200, r.text
        donor_token = r.json()['access_token']
        h_donor = {'Authorization': f'Bearer {donor_token}'}

        r = client.post('/auth/login', data={'username': 'ngo@demo.com', 'password': password})
        assert r.status_code == 200, r.text
        ngo1_token = r.json()['access_token']
        h_ngo1 = {'Authorization': f'Bearer {ngo1_token}'}

        r = client.post('/auth/login', data={'username': 'hope@demo.com', 'password': password})
        assert r.status_code == 200, r.text
        ngo2_token = r.json()['access_token']
        h_ngo2 = {'Authorization': f'Bearer {ngo2_token}'}
        print('All 4 demo logins verified!')

        print('\n--- 2. Testing Admin Screen Endpoints ---')
        r = client.get('/admin/stats', headers=h_admin)
        assert r.status_code == 200
        stats = r.json()
        print('Admin stats:', stats)
        assert 'meals_saved' in stats and 'kg_diverted' in stats

        r = client.get('/admin/applications', headers=h_admin)
        assert r.status_code == 200
        r = client.get('/admin/listings', headers=h_admin)
        assert r.status_code == 200
        print('Total listings visible to admin:', len(r.json()))

        r = client.post('/admin/expire-check', headers=h_admin)
        assert r.status_code == 200
        print('Auto-expiry sweep result:', r.json())

        print('\n--- 3. Testing NGO Transfers Screen Endpoints ---')
        r = client.get('/transfers/ngos', headers=h_ngo1)
        assert r.status_code == 200
        other_ngos = r.json()
        print('Verified partner NGOs visible to NGO1:', len(other_ngos))
        # Get ngo2 user id
        ngo2_me = client.get('/auth/me', headers=h_ngo2).json()
        target_ngo_id = ngo2_me['id']

        t_payload = {
            'other_ngo_id': target_ngo_id,
            'kind': 'offer',
            'item_description': 'Surplus 40 Packaged Sandwiches',
            'quantity_servings': 40,
            'note': 'Freshly prepared for evening distribution'
        }
        r = client.post('/transfers', json=t_payload, headers=h_ngo1)
        assert r.status_code == 201, r.text
        transfer = r.json()
        t_id = transfer['id']
        print('Created transfer id:', t_id, 'status:', transfer['status'])

        r = client.post(f'/transfers/{t_id}/respond', json={'accept': True}, headers=h_ngo2)
        assert r.status_code == 200, r.text
        print('Transfer accepted, new status:', r.json()['status'])

        r = client.post(f'/transfers/{t_id}/dispatch', headers=h_ngo1)
        assert r.status_code == 200, r.text
        print('Transfer dispatched, new status:', r.json()['status'])

        r = client.post(f'/transfers/{t_id}/receive', headers=h_ngo2)
        assert r.status_code == 200, r.text
        print('Transfer completed, new status:', r.json()['status'])

        print('\n--- 4. Testing AI Feature 1: Smart NGO Matching ---')
        r = client.get('/listings/mine', headers=h_donor)
        assert r.status_code == 200
        my_listings = r.json()
        sample_listing = my_listings[0]
        r = client.get(f"/ai/match/{sample_listing['id']}", headers=h_donor)
        assert r.status_code == 200
        matches = r.json()
        print('AI matches found:', len(matches))
        if matches:
            print('Top matched NGO:', matches[0]['ngo_name'], 'Score:', matches[0]['match_score'], 'Badges:', matches[0]['badges'])

        print('\n--- 5. Testing AI Feature 2: Surplus Prediction (scikit-learn) ---')
        r = client.get('/ai/model-info')
        assert r.status_code == 200
        print('Model info:', r.json())

        pred_req = {
            'event_type': 'wedding',
            'attendees': 200,
            'meal_type': 'dinner',
            'day_of_week': 6,
            'planned_servings': 240
        }
        r = client.post('/ai/predict-surplus', json=pred_req, headers=h_donor)
        assert r.status_code == 200
        pred = r.json()
        print('Surplus prediction result:', pred['predicted_surplus_servings'], 'servings, safe hours:', pred['suggested_safe_hours'])

        print('\n--- 6. Testing Impact Dashboard & Certificate ---')
        r = client.get('/impact/stats')
        assert r.status_code == 200
        print('Impact stats:', r.json())

        r = client.get('/impact/certificate', headers=h_donor)
        assert r.status_code == 200
        cert = r.json()
        print('Certificate generated:', cert['certificate_id'], 'for', cert['donor_name'])

        print('\n--- 7. Testing Ratings & Trust Score ---')
        trust_res = client.get(f"/ratings/user/{sample_listing['donor_id']}")
        assert trust_res.status_code == 200
        print('Donor trust score:', trust_res.json()['trust_score'], 'Stars:', trust_res.json()['average_stars'])

        print('\n>>> ALL FULL-APP ROADMAP FEATURES VERIFIED AND PASSING 100%! <<<')
