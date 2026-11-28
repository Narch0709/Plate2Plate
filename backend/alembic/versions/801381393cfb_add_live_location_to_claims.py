"""add live location to claims

Revision ID: 801381393cfb
Revises: 6930b3af21e5
Create Date: 2026-11-05 22:22:28.288674

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '801381393cfb'
down_revision: Union[str, Sequence[str], None] = '6930b3af21e5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('claims', sa.Column('last_latitude', sa.Float(), nullable=True))
    op.add_column('claims', sa.Column('last_longitude', sa.Float(), nullable=True))
    op.add_column('claims', sa.Column('last_location_at', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('claims', 'last_location_at')
    op.drop_column('claims', 'last_longitude')
    op.drop_column('claims', 'last_latitude')
