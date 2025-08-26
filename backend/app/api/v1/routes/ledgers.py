from fastapi import APIRouter, Response, Query
from datetime import datetime
from typing import List, Optional

router = APIRouter()

def _rows_stub(ledger_id: int, n: int = 10):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    out = []
    for i in range(n):
        out.append({
            "id": f"{ledger_id}-{i+1}",
            "data": now,
            "tipo": "CREDITO" if i % 2 == 0 else "DEBITO",
            "descricao": f"Item {i+1}",
            "valor": 100.00 if i % 2 == 0 else -50.00,
        })
    return out

@router.get("/ledger/{ledger_id}")
async def get_ledger(
    ledger_id: int,
    page: int = 1,
    page_size: int = 10,
    order_by: str = "data",
    order_dir: str = "desc",
    start: Optional[str] = None,
    end: Optional[str] = None,
    tipo: Optional[str] = None,
    response: Response = None,
):
    rows = _rows_stub(ledger_id, n=page_size)
    # headers que o front usa
    response.headers["X-Total"] = str(100)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)
    response.headers["X-Total-Pages"] = str(10)
    return rows

def _csv(rows: List[dict]) -> str:
    lines = ['"data";"tipo";"descricao";"valor"']
    for r in rows:
        desc = (r.get("descricao") or "").replace('"','""').replace("\n"," ")
        lines.append(f'"{r.get("data","")}";"{r.get("tipo","")}";"{desc}";"{r.get("valor","")}"')
    return "\n".join(lines)

# o front tenta ambos, então exponho os dois:
@router.get("/ledger/{ledger_id}/export.csv")
async def export_csv_1(ledger_id: int, page: int = 1, page_size: int = 10, **_):
    rows = _rows_stub(ledger_id, n=page_size)
    csv = _csv(rows)
    return Response(content=csv, media_type="text/csv")

@router.get("/ledger/{ledger_id}/csv")
async def export_csv_2(ledger_id: int, page: int = 1, page_size: int = 10, **_):
    rows = _rows_stub(ledger_id, n=page_size)
    csv = _csv(rows)
    return Response(content=csv, media_type="text/csv")
