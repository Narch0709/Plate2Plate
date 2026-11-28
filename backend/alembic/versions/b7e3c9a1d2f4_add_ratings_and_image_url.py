"""add ratings table and food listing image_url

Revision ID: b7e3c9a1d2f4
Revises: 801381393cfb
Create Date: 2026-11-28 23:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b7e3c9a1d2f4'
down_revision: Union[str, Sequence[str], None] = '801381393cfb'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema.

    These two changes existed in models.py but never got a migration, so a fresh
    database (like the one on Neon) was missing them. The checks make this safe to
    run on a database that already has them.
    """
    inspector = sa.inspect(op.get_bind())

    listing_columns = [c["name"] for c in inspector.get_columns("food_listings")]
    if "image_url" not in listing_columns:
        op.add_column("food_listings", sa.Column("image_url", sa.Text(), nullable=True))

    if "ratings" not in inspector.get_table_names():
        op.create_table(
            "ratings",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("from_user_id", sa.Integer(), nullable=False),
            sa.Column("to_user_id", sa.Integer(), nullable=False),
            sa.Column("claim_id", sa.Integer(), nullable=True),
            sa.Column("stars", sa.Integer(), nullable=False),
            sa.Column("feedback", sa.String(length=300), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
            sa.ForeignKeyConstraint(["claim_id"], ["claims.id"]),
            sa.ForeignKeyConstraint(["from_user_id"], ["users.id"]),
            sa.ForeignKeyConstraint(["to_user_id"], ["users.id"]),
            sa.PrimaryKeyConstraint("id"),
        )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("ratings")
    op.drop_column("food_listings", "image_url")
