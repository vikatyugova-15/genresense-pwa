"""add password to users

Revision ID: d3e10807b821
Revises: 2b2357ffdb42
Create Date: 2026-10-01 13:25:28.734047

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa



revision: str = 'd3e10807b821'
down_revision: Union[str, Sequence[str], None] = '2b2357ffdb42'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('users', sa.Column('role', sa.String(length=20), nullable=True))

    op.execute("UPDATE users SET role = 'user' WHERE role IS NULL")

    op.alter_column('users', 'role', nullable=False)


def downgrade() -> None:
    op.drop_constraint("uq_likes_user_genre", "likes", type_="unique")