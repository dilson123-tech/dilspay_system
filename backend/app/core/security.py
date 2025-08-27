from datetime import datetime, timedelta, timezone
import os
from typing import Any, Optional

from jose import jwt, JWTError
from passlib.context import CryptContext

# ---- Config ----
_pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

def _getenv(name: str, default: Optional[str] = None) -> str:
    v = os.getenv(name, default)
    if v is None:
        raise RuntimeError(f"Missing required env var: {name}")
    return v

def _jwt_conf() -> tuple[str, str, int]:
    secret = _getenv("JWT_SECRET_KEY")
    alg = _getenv("JWT_ALGORITHM", "HS256")
    expires = int(_getenv("JWT_EXPIRES_MINUTES", "60"))
    return secret, alg, expires

# ---- Password Hashing ----
def hash_password(plain: str) -> str:
    return _pwd_ctx.hash(plain)

def verify_password(plain: str, hashed: str) -> bool:
    return _pwd_ctx.verify(plain, hashed)

# ---- JWT ----
def create_access_token(subject: str | int, extra: Optional[dict[str, Any]] = None) -> str:
    secret, alg, expires = _jwt_conf()
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=expires)).timestamp()),
        "nbf": int(now.timestamp()),
        **(extra or {}),
    }
    return jwt.encode(payload, secret, algorithm=alg)

def decode_token(token: str) -> dict[str, Any]:
    secret, alg, _ = _jwt_conf()
    try:
        return jwt.decode(token, secret, algorithms=[alg])
    except JWTError as e:
        raise ValueError(f"Invalid token: {e}") from e
