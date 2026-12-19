# Plate2Plate verification rollout

## Database and access

Back up PostgreSQL and test on staging. From backend install requirements and check alembic current. Revision d728fa903401 follows c831ae509f12. Apply alembic upgrade head before starting the new API. Deploy the client and API together. The WebSocket expects a token in its first frame. Older tokens lack the session version and require a new login.

The migration retains existing users and rescue records. Previously automatic donor approvals are reset. Schedule the rollout around active pickups and arrange re-verification for those donors. Previously approved NGOs remain approved. Unverified accounts without an application complete step two on sign-in. Downgrading drops application records and cannot reconstruct prior donor flags. Plan a backup restore for rollback.

Set DATABASE_URL, a strong random SECRET_KEY, ALLOWED_ORIGINS and the client VITE_API_URL. Use HTTPS and WSS. Configure ADMIN_EMAIL and ADMIN_PASSWORD for the existing seed_admin.py command in a controlled environment. Never seed demos in production. Remove or rotate legacy demo access before launch. Demo seeding is CLI only and requires DEMO_PASSWORD. Admin sign-in uses the common login. Treat browser route names as discoverable. Authorization is enforced by the API.

Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and FROM_EMAIL for delivery. Without SMTP the service records simulated notifications. Status also refreshes in the application. Mail delivery is best effort without durable retries.

## Privacy and operations

JPEG and PNG uploads are decoded and converted to JPEG without source metadata. Private database blobs are cleared on approval, rejection or correction request. Review events and submitted contact details remain. Limit ingress body size at the proxy, allowing two 5 MiB files plus multipart overhead. Apply rate limits and configure encrypted storage, backup expiry, database permissions and restricted logs. Disable request body and SQL parameter capture. Consider isolated scanning before deployment.

Aadhaar is excluded. Free text and photos cannot reliably be classified automatically. Establish a redaction and incident process for accidental disclosures. Have qualified reviewers assess notice, lawful basis, data minimization, representative consent, document choices, access requests, deletion, abandoned application expiry and audit retention before launch. No compliance certification is implied.

Tokens are tab scoped. A successful logout invalidates all sessions for that account. Apply a restrictive content security policy. Live notifications use the existing process-local connection manager. Multi-worker deployments need a shared event transport. Validate delivery, backups and recovery with production infrastructure.
