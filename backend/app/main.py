from collections.abc import Generator
from typing import Annotated

from fastapi import Depends, FastAPI
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.entities import Item
from app.schemas.item import ItemRead



app = FastAPI(title="Inv-Manager API")
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


def get_db_session() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session


@app.get("/api/items", response_model=list[ItemRead])
def fetch_all_items(
    session: Annotated[Session, Depends(get_db_session)],
) -> list[Item]:
    statement = select(Item).order_by(Item.id)
    return list(session.scalars(statement).all())