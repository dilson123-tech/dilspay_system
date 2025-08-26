from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# Caminho do seu banco local (ajuste se usar outro)
SQLALCHEMY_DATABASE_URL = "sqlite:////media/dico/projetos1/dev_projects/dilspay_system/dev.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},  # necessário pro SQLite no single-thread
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Session:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
