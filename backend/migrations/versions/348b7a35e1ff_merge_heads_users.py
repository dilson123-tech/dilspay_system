"""merge heads (users)

Revision ID: 348b7a35e1ff
Revises: 03aa78d4e6ba, fdc7c29ca608
Create Date: 2025-08-26 22:28:43.974711

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '348b7a35e1ff'
down_revision: Union[str, Sequence[str], None] = ('03aa78d4e6ba', 'fdc7c29ca608')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
