from alembic import op
import sqlalchemy as sa

revision = "d728fa903401"
down_revision = "c831ae509f12"


def upgrade():
    for key in ("session_version", "disabled"):
        op.add_column("users", sa.Column(key, sa.Integer(), nullable=False, server_default="0"))
    op.create_table("applications",
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), primary_key=True),
        sa.Column("state", sa.String(30), nullable=False),
        sa.Column("details", sa.Text(), nullable=False),
        sa.Column("reason", sa.String(300)),
        sa.Column("submitted", sa.DateTime(timezone=True), nullable=False),
        sa.Column("identity", sa.LargeBinary()),
        sa.Column("certificate", sa.LargeBinary()))
    op.execute("UPDATE users SET is_verified=false WHERE role='donor'")


def downgrade():
    op.drop_table("applications")
    for key in ("disabled", "session_version"):
        op.drop_column("users", key)
