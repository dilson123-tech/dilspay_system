from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.exc import IntegrityError
from app.models.user import User
from app.models.wallet import Wallet
from app.models.transaction import Transaction

engine = create_engine("sqlite:////media/dico/projetos1/dev_projects/dilspay_system/dev.db")
SessionLocal = sessionmaker(bind=engine)

def get_or_create(session, model, **kwargs):
    obj = session.query(model).filter_by(**kwargs).first()
    if obj:
        return obj, False
    obj = model(**kwargs)
    session.add(obj)
    session.commit()
    session.refresh(obj)
    return obj, True

def run_seed():
    session = SessionLocal()
    try:
        user, u_new = get_or_create(
            session, User,
            nome="Dilson Teste", email="dilson@example.com", cpf="123.456.789-00", senha_hash="hash_teste"
        )
        wallet, w_new = get_or_create(
            session, Wallet,
            user_id=user.id, saldo_atual=1000.0
        )
        trans, t_new = get_or_create(
            session, Transaction,
            wallet_id=wallet.id, tipo="credito", valor=200.0, referencia="Depósito inicial"
        )
        print(f"✅ OK | user_id={user.id} ({'novo' if u_new else 'existente'}), wallet_id={wallet.id} ({'nova' if w_new else 'existente'}), trans_id={trans.id} ({'nova' if t_new else 'existente'})")
    except IntegrityError as e:
        session.rollback()
        print("❌ IntegrityError:", e)
    finally:
        session.close()

if __name__ == "__main__":
    run_seed()
