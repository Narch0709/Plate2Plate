import os
import smtplib
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

# In-memory notification log for inspection during demo / testing
notification_log: list[dict] = []

SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASS = os.getenv("SMTP_PASS")
FROM_EMAIL = os.getenv("FROM_EMAIL", "notifications@plate2plate.org")


def send_email(to_email: str, subject: str, html_content: str, text_content: str | None = None, *, sensitive: bool = False) -> bool:
    """Send an email via SMTP if configured, or record in notification_log as fallback."""
    entry = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "to": to_email,
        "subject": "Plate2Plate handover code" if sensitive else subject,
        "preview": "[redacted]" if sensitive else (text_content or html_content[:150]),
        "sent_via": "smtp" if SMTP_HOST and SMTP_USER else "simulated",
    }
    notification_log.insert(0, entry)
    if len(notification_log) > 50:
        notification_log.pop()

    if not (SMTP_HOST and SMTP_USER and SMTP_PASS):
        print("Email delivery disabled. Notification recorded.")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = FROM_EMAIL
        msg["To"] = to_email

        if text_content:
            msg.attach(MIMEText(text_content, "plain"))
        msg.attach(MIMEText(html_content, "html"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)
        return True
    except Exception as e:
        print(f"Email delivery failed ({type(e).__name__})")
        return False


def send_otp_notification(to_email: str, recipient_name: str, otp: str, listing_title: str):
    subject = "Plate2Plate handover code"
    text = (
        f"Hello {recipient_name},\n\n"
        f"Your secure handover code for pickup '{listing_title}' is:\n\n"
        f"    {otp}\n\n"
        f"Share this code with the NGO volunteer only when they arrive in person.\n"
        f"This code expires in 10 minutes."
    )
    html = f"""
    <div style="font-family:sans-serif;max-width:500px;margin:auto;padding:24px;border:1px solid #e5e5e5;border-radius:8px">
      <h2 style="color:#0e5a46;margin-top:0">Plate2Plate Handover Code</h2>
      <p>Hello <strong>{recipient_name}</strong>,</p>
      <p>The NGO volunteer is on their way for <strong>{listing_title}</strong>.</p>
      <div style="background:#f4fbf7;border:1px solid #0e5a46;border-radius:6px;padding:16px;text-align:center;margin:20px 0">
        <span style="font-size:32px;letter-spacing:6px;font-weight:bold;color:#0e5a46;font-family:monospace">{otp}</span>
      </div>
      <p style="font-size:13px;color:#666">
        Share this code with the volunteer when they arrive. The code expires in 10 minutes.
      </p>
    </div>
    """
    send_email(to_email, subject, html, text, sensitive=True)


def send_claim_notification(to_donor_email: str, donor_name: str, listing_title: str, ngo_name: str):
    subject = f"Food Claimed! {ngo_name} is collecting '{listing_title}'"
    text = f"Good news {donor_name}! {ngo_name} has claimed your donation '{listing_title}'. They will coordinate pickup shortly."
    html = f"""
    <div style="font-family:sans-serif;max-width:500px;margin:auto;padding:24px;border:1px solid #e5e5e5;border-radius:8px">
      <h2 style="color:#0e5a46;margin-top:0">Your food donation was claimed!</h2>
      <p>Hello <strong>{donor_name}</strong>,</p>
      <p><strong>{ngo_name}</strong> has just claimed <strong>{listing_title}</strong>.</p>
      <p>They will start the pickup journey and you will see their live arrival tracking on your dashboard.</p>
    </div>
    """
    send_email(to_donor_email, subject, html, text)
