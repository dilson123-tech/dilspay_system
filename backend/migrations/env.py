import sys, os
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parents[1]))
from logging.config import fileConfig
import os, sys
from sqlalchemy import engine_from_config, pool
from alembic import context
from app.db.base import Base

# --- Ajuste de path: adiciona a pasta 'backend' (um nível acima de migrations) no sys.path ---
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

# Agora os imports dos modelos funcionam como 'from app....'
from app.db.base import Base  # <- seu DeclarativeBase
from app.models.transaction import Transaction  # registra o modelo no metadata
from app.models.wallet import Wallet  # registra o modelo Wallet
from app.models.user import User  # registra o modelo User

# Alembic Config (lê valores do alembic.ini)
config = context.config

# Logging (tolerante se faltarem seções no ini)
if config.config_file_name:
    try:
        fileConfig(config.config_file_name, disable_existing_loggers=False)
    except Exception:
        pass

# Metadados dos modelos para autogenerate
target_metadata = Base.metadata

def run_migrations_offline() -> None:
    """Executa migrações no modo offline."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online() -> None:
    """Executa migrações no modo online."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()