"""Optional operational details for existing and new rescues."""
from alembic import op
import sqlalchemy as sa

revision = "c831ae509f12"
down_revision = "b7e3c9a1d2f4"
branch_labels = None
depends_on = None

fields = {
    "users": {"capacity": sa.Integer(), "food_preference": sa.String(50)},
    "food_listings": {"quantity": sa.String(80), "storage": sa.String(200), "safety": sa.String(500)},
    "claims": {"volunteer": sa.String(100)},
}


def upgrade():
    for table, columns in fields.items():
        for name, kind in columns.items():
            op.add_column(table, sa.Column(name, kind, nullable=True))


def downgrade():
    for table, columns in fields.items():
        for name in columns:
            op.drop_column(table, name)
