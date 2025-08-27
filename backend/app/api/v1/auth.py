from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, field_validator
from sqlalchemy.orm import Session
import sqlalchemy as sa
from datetime import datetime, timezone

from app.core.security import hash_password
from app.db.session import get_db  # ajuste se seu path for diferente

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

# ---- Schemas ----
class RegisterIn(BaseModel):
    email: EmailStr
    full_name: str | None = None
    password: str

    @field_validator("password")
    @classmethod
    def strong(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Senha deve ter ao menos 6 caracteres.")
        return v

class RegisterOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str | None = None
    is_active: bool
    is_superuser: bool
    created_at: datetime
    updated_at: datetime
# ---- Helpers de tabela refletida ----
def users_table(bind) -> sa.Table:
    meta = sa.MetaData()
    return sa.Table("users", meta, autoload_with=bind)
# ---- Endpoint ----
@router.post("/register", response_model=RegisterOut, status_code=status.HTTP_201_CREATED)
def register_user(payload: RegisterIn, db: Session = Depends(get_db)):
    bind = db.get_bind()
    t_users = users_table(bind)

    # 1) e-mail já existe?
    q = sa.select(t_users.c.id).where(sa.func.lower(t_users.c.email) == payload.email.lower())
    if db.execute(q).first():
        raise HTTPException(status_code=409, detail="E-mail já cadastrado.")

    now = datetime.now(timezone.utc)
    ins = (
        t_users.insert()
        .values(
            email=payload.email,
            full_name=payload.full_name,
            password_hash=hash_password(payload.password),
            is_active=True,
            is_superuser=False,
            created_at=now,
            updated_at=now,
        )
        .returning(
            t_users.c.id,
            t_users.c.email,
            t_users.c.full_name,
            t_users.c.is_active,
            t_users.c.is_superuser,
            t_users.c.created_at,
            t_users.c.updated_at,
        )
    )
    row = db.execute(ins).one()
    db.commit()

    return RegisterOut(
        id=row.id,
        email=row.email,
        full_name=row.full_name,
        is_active=row.is_active,
        is_superuser=row.is_superuser,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )

# ---- Login Schemas ----
class LoginIn(BaseModel):
    email: EmailStr
    password: str

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
from app.core.security import verify_password, create_access_token
import os

def _get_user_row_by_email(db: Session, email: str):
    bind = db.get_bind()
    t_users = users_table(bind)
    q = (
        sa.select(
            t_users.c.id,
            t_users.c.email,
            t_users.c.full_name,
            t_users.c.password_hash,
            t_users.c.is_active,
            t_users.c.is_superuser,
            t_users.c.created_at,
            t_users.c.updated_at,
        ).where(sa.func.lower(t_users.c.email) == email.lower())
    )
    return db.execute(q).first()
@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    row = _get_user_row_by_email(db, payload.email)
    if not row or not verify_password(payload.password, row.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciais inválidas.")
    expires = int(os.getenv("JWT_EXPIRES_MINUTES", "60"))
    token = create_access_token(subject=row.id, extra={"email": row.email})
    return TokenOut(access_token=token, expires_in=expires)

from app.api.v1.deps_auth import get_current_user_claims

@router.get("/me")
def me(claims: dict = Depends(get_current_user_claims)):
    return {"sub": claims.get("sub"), "email": claims.get("email")}
