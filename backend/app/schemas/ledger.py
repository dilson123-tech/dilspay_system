from decimal import Decimal

from pydantic import BaseModel, Field


class PostLedgerEntry(BaseModel):
    tipo: str = Field(pattern="^(CREDITO|DEBITO)$")
    valor: Decimal
    referencia: str = ""
