"""add smart indexes on transactions (wallet+date, wallet+tipo)"""

from alembic import op
import sqlalchemy as sa

# --- Metadados da migration ---
revision = "8578480c8e4d"   # mantém este ID (nome do arquivo)
down_revision = None        # é a PRIMEIRA migration do projeto
branch_labels = None
depends_on = None


def _pick_first_present(candidates, present):
    for c in candidates:
        if c in present:
            return c
    return None


def upgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    table = "transactions"
    if table not in insp.get_table_names():
        return

    cols = {c["name"] for c in insp.get_columns(table)}
    existing = {ix["name"] for ix in insp.get_indexes(table)}

    wallet_col = _pick_first_present(["wallet_id", "ledger_id", "conta_id"], cols)
    date_col   = _pick_first_present(["criado_em", "data", "created_at", "id"], cols)
    tipo_col   = _pick_first_present(["tipo", "natureza"], cols)

    # Índice 1: (wallet, date)
    if wallet_col and date_col:
        ix1 = f"ix_{table}_{wallet_col}_{date_col}"
        if ix1 not in existing:
            op.create_index(ix1, table, [wallet_col, date_col], unique=False)

    # Índice 2: (wallet, tipo)
    if wallet_col and tipo_col:
        ix2 = f"ix_{table}_{wallet_col}_{tipo_col}"
        if ix2 not in existing:
            op.create_index(ix2, table, [wallet_col, tipo_col], unique=False)


def downgrade():
    bind = op.get_bind()
    insp = sa.inspect(bind)
    table = "transactions"
    if table not in insp.get_table_names():
        return

    cols = {c["name"] for c in insp.get_columns(table)}
    existing = {ix["name"] for ix in insp.get_indexes(table)}

    wallet_col = _pick_first_present(["wallet_id", "ledger_id", "conta_id"], cols)
    date_col   = _pick_first_present(["criado_em", "data", "created_at", "id"], cols)
    tipo_col   = _pick_first_present(["tipo", "natureza"], cols)

    ix1 = f"ix_{table}_{wallet_col}_{date_col}" if wallet_col and date_col else None
    ix2 = f"ix_{table}_{wallet_col}_{tipo_col}" if wallet_col and tipo_col else None

    if ix1 and ix1 in existing:
        op.drop_index(ix1, table_name=table)
    if ix2 and ix2 in existing:
        op.drop_index(ix2, table_name=table)
