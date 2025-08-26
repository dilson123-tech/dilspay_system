from fastapi import APIRouter, Request

router = APIRouter()

@router.post("/login/dev")
async def login_dev(req: Request):
    # aceita qualquer payload e devolve um token fake
    return {"access_token": "dev-token-123", "token_type": "bearer"}
