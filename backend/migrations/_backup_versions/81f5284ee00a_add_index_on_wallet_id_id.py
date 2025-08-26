"""add index on (wallet_id, id)

Revision ID: 81f5284ee00a
Revises: 8578480c8e4d
Create Date: 2025-08-19 16:09:32.450638

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '81f5284ee00a'
down_revision: Union[str, Sequence[str], None] = '8578480c8e4d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
