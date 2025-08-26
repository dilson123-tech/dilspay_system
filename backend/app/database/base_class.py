from sqlalchemy.orm import declarative_base, declared_attr

class _BaseMixin:
    """Evita mapeamento chato e define __tablename__ automaticamente."""
    __allow_unmapped__ = True

    @declared_attr
    def __tablename__(cls):
        return cls.__name__.lower()

Base = declarative_base(cls=_BaseMixin)
