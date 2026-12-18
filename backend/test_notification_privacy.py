from contextlib import redirect_stdout
from io import StringIO
from unittest import TestCase
from unittest.mock import patch

import notifications


class NotificationPrivacy(TestCase):
    def test_code_only_in_recipient_message(self):
        for host in ("", "smtp.invalid"):
            history = []
            output = StringIO()
            with patch.multiple(notifications, SMTP_HOST=host, SMTP_USER="test",
                                SMTP_PASS="test", notification_log=history), \
                    patch("notifications.smtplib.SMTP") as smtp, redirect_stdout(output):
                notifications.send_otp_notification("test@example.org", "Test", "384726", "Lunch")
                self.assertEqual(len(history), 1)
                self.assertNotIn("384726", repr(history) + output.getvalue())
                if host:
                    msg = smtp.return_value.__enter__.return_value.send_message.call_args.args[0]
                    self.assertIn(b"384726", msg.get_payload(0).get_payload(decode=True))
                else:
                    smtp.assert_not_called()
