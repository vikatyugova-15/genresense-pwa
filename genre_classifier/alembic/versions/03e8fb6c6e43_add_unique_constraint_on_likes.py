"""add unique constraint on likes

Revision ID: 03e8fb6c6e43
Revises: d3e10807b821
Create Date: 2026-10-01 16:43:46.898325

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '03e8fb6c6e43'
down_revision: Union[str, Sequence[str], None] = 'd3e10807b821'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
