from fastapi import APIRouter
router = APIRouter()

@router.get("/wallets")
async def list_wallets():
    # stub mínimo pro front
    return [{"id": 1, "name": "Padrão"}]
