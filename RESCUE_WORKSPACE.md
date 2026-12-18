# Plate2Plate workspace release

## Deployment order

1. Back up the target database. Check the current Alembic revision before deploying.
2. Deploy the API first. The existing Render, Docker and Procfile startup commands run `alembic upgrade head` from the backend directory. The new revision `c831ae509f12` follows `b7e3c9a1d2f4`. Verify the revision with `alembic current`. Existing rows remain valid.
3. Build the frontend with the deployed HTTPS API origin configured for Vite. Verify the allowed frontend origin on the API. The local development URL is unsuitable for production.
4. Exercise registration, verification, publication, claiming, collection, delivery and the impact view on staging. Check GPS on a physical device over HTTPS. The current WebSocket manager lives in one process. Multiple API workers need shared event distribution before they can guarantee cross-worker updates.

The migration adds nullable NGO capacity and preferred category to users, quantity, storage and safety notes to listings, and a volunteer name to claims. Downgrading removes those fields and any values written there. To roll back the UI and API, the older code can run with the extra nullable columns left in place.

## Code map

| Area | Main files |
| --- | --- |
| App, permissions and session | frontend/src/App.jsx, AuthContext.jsx, auth/session.js, components/Layout.jsx |
| Settings and live updates | pages/Profile.jsx, components/LiveFeed.jsx, hooks/useLive.js, hooks/useResource.js |
| Donor | pages/donor/MyListings.jsx, pages/donor/PostFood.jsx, features/donor/ |
| Marketplace and transfers | pages/ngo/Available.jsx, pages/ngo/Transfers.jsx, features/ngo/Partners.jsx, lib/market.js, lib/food.js |
| Collection | pages/ngo/Pickups.jsx, features/ngo/Assignment.jsx, features/ngo/PickupCard.jsx, components/HandoverPanel.jsx, CodeTimer.jsx, TravelEstimate.jsx, hooks/useShareLocation.js |
| Administration | pages/admin/AdminDashboard.jsx, features/admin/Activity.jsx, features/admin/Directory.jsx |
| Impact | pages/Impact.jsx, features/impact/DeliveryTrends.jsx, lib/trends.js, components/Counter.jsx |
| Protected API extensions | backend/main.py, backend/routers/workspace.py, models.py, schemas.py, alembic/versions/c831ae509f12_rescue_details.py |
| Existing workflow updates | backend/routers/claims.py, admin.py, listings.py, impact.py, backend/ai_engine.py |
| Regression tests | backend/test_rescue.py, backend/test_notification_privacy.py, frontend/workflows.test.mjs, frontend/icons.test.mjs |

Frontend paths after the first row are relative to frontend/src unless otherwise indicated.

## Interpretation

- The marketplace ranks a preferred category, nearby listings and urgency. Capacity is an editable filter. Travel estimates use straight-line distance and 25 km/h. Traffic and roads are excluded. A timestamp older than two minutes suppresses the ETA.
- Donor matching uses up to 35 points for distance, 15 for time margin, 20 for recorded capacity, 10 for food preference and 20 for the completed share of closed claims. Missing evidence earns no points. The score is a ranking aid. It does not predict a probability. The surplus estimator uses synthetic training data and only fills portions.
- A volunteer is a name recorded by the collecting organisation. GPS comes from the device sharing its location for that pickup while the page is open. The assignment does not issue account credentials.
- Delivery charts use completed claims with timestamps, scoped to the current role. Date bounds include the whole UTC day. Only periods containing deliveries appear. Platform totals also count completed transfers and may count the same food again.
- Impact assumptions are 0.4 kg per serving, 1.9 kg CO2e per kg of food, 400 litres per serving and 21 kg CO2e per tree per year. These are estimates. There is no certified carbon offset.
- The audit view shows recorded status events. It can filter cancellations, rejections and expiries on the current page. No formal dispute subsystem exists.

## Local checks

In frontend, run `npm test`, `npm run lint` and `npm run build`. In backend with the project's virtual environment active and a disposable database URL configured, run `python -m unittest test_rescue test_notification_privacy`. These tests use SQLite and mocked email. The migration round trip covers the new revision only. The existing test_roadmap.py performs writes and should only be used with a disposable demo deployment.
