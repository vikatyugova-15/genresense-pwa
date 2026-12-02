"""add role to users

Revision ID: 41c547971332
Revises: 03e8fb6c6e43
Create Date: 2026-10-15 17:23:05.710112

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '41c547971332'
down_revision: Union[str, Sequence[str], None] = '03e8fb6c6e43'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    # Проверяем, есть ли уже колонка role
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    columns = [col['name'] for col in inspector.get_columns('users')]
    
    if 'role' not in columns:
        op.add_column('users', sa.Column('role', sa.String(length=20), nullable=True))

def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('users', 'role')
    op.drop_constraint('uq_likes_user_genre', 'likes', type_='unique')