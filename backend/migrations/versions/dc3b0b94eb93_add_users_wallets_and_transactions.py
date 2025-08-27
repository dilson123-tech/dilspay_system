"""add users, wallets and transactions

Revision ID: dc3b0b94eb93
Revises: 1e7ae6ee355d
Create Date: 2025-08-19 17:47:40.492800
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision: str = 'dc3b0b94eb93'
down_revision: Union[str, Sequence[str], None] = '1e7ae6ee355d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    insp = inspect(bind)
    # USERS: não tocar (já existe por outra revisão)
    # TRANSACTIONS: não tocar (criada em revisão anterior)

    # WALLETS: criar se não existir
    if not insp.has_table('wallets'):
        op.create_table(
            'wallets',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=False),
            sa.Column('saldo_atual', sa.Numeric(precision=12, scale=2), nullable=False),
            sa.Column('criado_em', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_wallets_user_id'), 'wallets', ['user_id'], unique=False)


def downgrade() -> None:
    bind = op.get_bind()
    insp = inspect(bind)
    if insp.has_table('wallets'):
        try:
            op.drop_index(op.f('ix_wallets_user_id'), table_name='wallets')
        except Exception:
            pass
        op.drop_table('wallets')
