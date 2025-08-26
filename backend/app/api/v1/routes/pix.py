from uuid import uuid4
from typing import Optional
from fastapi import APIRouter, Depends, Body, Query, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.pix_invoice import PixInvoice
from app.models.user import User  # side-effect: registra tabela users no metadata

router = APIRouter()

class PixCreate(BaseModel):
    user_id: int
    valor: float

@router.post("/pix/invoices", status_code=status.HTTP_201_CREATED)
def criar_pix(
    data: Optional[PixCreate] = Body(None),
    user_id: Optional[int] = Query(None),
    valor: Optional[float] = Query(None),
    db: Session = Depends(get_db),
):
    # Prioriza JSON; se vier vazio, usa query string
    if data is None:
        if user_id is None or valor is None:
            raise HTTPException(status_code=422, detail="Informe user_id e valor (JSON ou query).")
        data = PixCreate(user_id=user_id, valor=valor)

    inv = PixInvoice(
        user_id=data.user_id,
        valor=float(data.valor),
        txid=uuid4().hex[:26],
        status="PENDING",
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)

    return {
        "id": inv.id,
        "txid": inv.txid,
        "status": inv.status,
        "valor": inv.valor,
        "user_id": inv.user_id,
        "criado_em": getattr(inv, "criado_em", None),
    }

# Endpoint extra: retorna payload copia-e-cola fake
@router.get("/pix/invoices/{invoice_id}/payload")
def get_pix_payload(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.get(PixInvoice, invoice_id)
    if not inv:
        raise HTTPException(status_code=404, detail="PIX não encontrado")
    # payload fake (usar txid só pra diferenciar)
    payload = f"00020126580014BR.GOV.BCB.PIX0136fake-pix-{inv.txid}520400005303986540{inv.valor:.2f}5802BR5909DilsPay6009Itapoá62070503***6304ABCD"
    return {"txid": inv.txid, "payload": payload}
