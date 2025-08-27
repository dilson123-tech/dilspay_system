from __future__ import annotations
from dotenv import load_dotenv
load_dotenv()

import os
from datetime import datetime, timedelta
from pathlib import Path

from fastapi import FastAPI
from app.api.v1 import auth as auth_router
from app.database.session import engine
from app.database.base_class import Base
from app.models.pix_invoice import PixInvoice
from fastapi.staticfiles import StaticFiles
from app.api.v1.routes.extrato import router as extrato_router
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

# -----------------------------------------------------------------------------
# -----------------------------------------------------------------------------
app = FastAPI(title="DilsPay", version="0.1.0")
app.include_router(auth_router.router)




# Dev bootstrap: cria tabela pix_invoices se não existir
@app.on_event("startup")
def _bootstrap_db_pix():
    try:
        Base.metadata.create_all(bind=engine, tables=[PixInvoice.__table__])
    except Exception as e:
        # só loga; não quebra startup
        print(f"[bootstrap pix] aviso: {e}")
# Extrato
app.include_router(extrato_router, prefix='/api/v1')
# -----------------------------------------------------------------------------
# Frontend static (serve ./frontend pelo próprio backend)
# -----------------------------------------------------------------------------
FRONT_DIR = (Path(__file__).resolve().parents[2] / "frontend")

# -----------------------------------------------------------------------------
# CORS
# -----------------------------------------------------------------------------
ALLOWED = [
    "http://127.0.0.1:5500","http://localhost:5500","http://192.168.1.14:5500",
    "http://127.0.0.1:5501","http://localhost:5501","http://192.168.1.14:5501",
    "http://127.0.0.1:8000","http://localhost:8000",
    "http://127.0.0.1:8080","http://localhost:8080",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "X-Total","X-Total-Count","X-Total-Pages","X-Page","X-Page-Size",
        "X-Total-Credito","X-Total-Debito","X-Total-Saldo",
    ],
)

# -----------------------------------------------------------------------------
# Routers
# -----------------------------------------------------------------------------
# Importa e inclui somente o que existir no projeto.
try:
    from app.api.v1.routes import health as _health
    app.include_router(_health.router, prefix="/api/v1", tags=["health"])
except Exception as e:
    print("⚠️ health router pulado:", e)

try:
    from app.api.v1.routes import ledger as _ledger
    app.include_router(_ledger.router, prefix="/api/v1", tags=["ledger"])
except Exception as e:
    print("⚠️ ledger router pulado:", e)

try:
    from app.api.v1.routes import wallet as _wallet
    app.include_router(_wallet.router, prefix="/api/v1", tags=["wallet"])
except Exception as e:
    print("⚠️ wallet router pulado:", e)

try:
    from app.api.v1.routes import auth as _auth
    app.include_router(_auth.router, prefix="/api/v1", tags=["auth"])
except Exception as e:
    print("⚠️ auth router pulado:", e)

try:
    from app.api.v1.routes import pix as _pix
    app.include_router(_pix.router, prefix="/api/v1", tags=["pix"])
except Exception as e:
    print("⚠️ pix router pulado:", e)

try:
    from app.api.v1.routes import webhooks as _webhooks
    app.include_router(_webhooks.router, prefix="/api/v1", tags=["webhooks"])
except Exception as e:
    print("⚠️ webhooks router pulado:", e)

try:
    from app.api.v1.routes import debug as _debug
    app.include_router(_debug.router, prefix="/api/v1", tags=["debug"])
except Exception as e:
    print("⚠️ debug router pulado:", e)

# -----------------------------------------------------------------------------
# Static fallback: entrega arquivos do frontend (exceto /api/*)
app.mount('/static', StaticFiles(directory=str(FRONT_DIR)), name='static')
# -----------------------------------------------------------------------------
@app.get("/{path:path}", include_in_schema=False)
async def serve_front_file(path: str):
    if path.startswith("api/"):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Not Found")

    f = (FRONT_DIR / path).resolve()
    try:
        if not str(f).startswith(str(FRONT_DIR.resolve())):
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Not Found")

        if f.is_file():
            return FileResponse(str(f))

        if path in ("", "/"):
            return FileResponse(str(FRONT_DIR / "extrato.html"))
    except Exception:
        pass

    from fastapi import HTTPException
    raise HTTPException(status_code=404, detail="Not Found")


@app.middleware("http")
async def _headers_passthrough(request, call_next):
    # não filtra nem reescreve headers; apenas repassa
    response = await call_next(request)
    return response
# --- Static + index route ---

@app.get("/")
def _index():
    index = FRONT_DIR / "extrato.html"
    return FileResponse(index) if index.exists() else FileResponse(FRONT_DIR / "index.html")
