# Plate2Plate

Plate2Plate connects people and businesses with surplus food to local NGOs that can collect and distribute it. Donors publish what they have and when it needs to be collected. NGOs claim donations, coordinate pickup with the donor, and record delivery.

## Who can do what?

| Role | Main functions |
| --- | --- |
| Donor | Post food, manage listings, find matching NGOs, track pickups, and generate handover codes. |
| NGO | Browse available food, claim listings, assign volunteers, confirm collection and delivery, rate donors, and arrange transfers with other NGOs. |
| Administrator | Approve or reject NGO registrations, review users and activity, monitor listings and transfers, and run an expiry check. |

Donors can start posting after registration. NGOs need administrator approval before they can claim food or arrange transfers.

## How a donation works

1. **Post food.** The donor enters the food type, quantity, pickup location, and safe-until time. They can add a photo, storage instructions, and safety notes. A surplus estimator can suggest a portion count.
2. **Find a match.** The donor can view suggested NGOs. The ranking considers distance, time remaining, capacity, food preferences, and past completion rates. A recommendation leaves the listing open for an NGO to claim.
3. **Claim and collect.** An approved NGO browses listings, checks how much it can carry, and claims a donation. It can record a volunteer's name and start the pickup. With permission, the device running the pickup page shares its location with the donor while the page stays open.
4. **Confirm handover.** When the volunteer arrives, the donor generates a six-digit, time-limited code. The NGO enters the code to confirm collection. The donor can generate a new code if needed.
5. **Record delivery.** Once the food reaches its destination, the NGO marks it delivered. The completed delivery appears in the impact view, and the NGO can rate the donor.

If an NGO cancels a claim before collection, the listing becomes available again if its safe-until time is still in the future. Otherwise, it expires.

## Other features

- **NGO transfers.** An NGO can offer food to another organisation or request food from it. The partner can accept or decline. The sender records dispatch and the recipient confirms receipt.
- **Live updates.** WebSocket notifications keep users informed about changes. The map estimates arrival using straight-line distance and an assumed speed of 25 km/h. It hides the estimate when the location is more than two minutes old.
- **Impact reports.** Users can filter delivery trends by date and see estimated food weight, water savings, and carbon emissions avoided. Platform totals include completed transfers, so food transferred between NGOs may be counted more than once.

## Run locally

The frontend uses React, Vite, Tailwind CSS, and Leaflet. The API uses FastAPI, SQLAlchemy, Alembic, and scikit-learn. These PowerShell examples assume Python, Node.js with npm, and an empty PostgreSQL database are available. Start both terminals in the repository root.

### 1. Set up the API

```powershell
Set-Location backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(32))"
```

Create `backend/.env` with your database connection and the secret printed above. Choose a new email address and password for the first administrator. Keep these values private.

```dotenv
DATABASE_URL=postgresql+psycopg://USERNAME:PASSWORD@localhost:5432/plate2plate
SECRET_KEY=REPLACE_WITH_GENERATED_SECRET
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=REPLACE_WITH_A_UNIQUE_PASSWORD
```

Apply the migrations, create the administrator once, and start the API.

```powershell
.\venv\Scripts\alembic.exe upgrade head
.\venv\Scripts\python.exe seed_admin.py
.\venv\Scripts\python.exe -m uvicorn main:app --reload
```

Open the [API status page](http://127.0.0.1:8000/) or explore the [interactive API documentation](http://127.0.0.1:8000/docs).

### 2. Start the frontend

In the second terminal, run

```powershell
Set-Location frontend
npm ci
$env:VITE_API_URL = "http://127.0.0.1:8000"
npm run dev
```

Open [Plate2Plate](http://localhost:5173). To try the full workflow, register a donor and an NGO with separate email addresses. Sign in as the administrator to approve the NGO, then use separate browser profiles for the donor and NGO so both can follow the same pickup.

## Development checks

From `frontend/`, run `npm test`, `npm run lint`, and `npm run build`.

From `backend/`, with a disposable test database configured, run

```powershell
.\venv\Scripts\python.exe -m unittest test_rescue test_notification_privacy
```

See [RESCUE_WORKSPACE.md](RESCUE_WORKSPACE.md) for the code map, deployment instructions, scoring rules, and impact calculations.
