"""create users table

Revision ID: 03aa78d4e6ba
Revises: 1b49f0046020
Create Date: 2025-08-26 22:10:02.479419

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '03aa78d4e6ba'
down_revision: Union[str, Sequence[str], None] = '1b49f0046020'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
