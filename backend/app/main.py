from collections.abc import Generator
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.entities import Item, User
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.item import ItemCreate, ItemPatch, ItemRead
from app.schemas.user import UserCreate, UserRead
from app.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

app = FastAPI(title="Inv-Manager API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://inv-manager-augustine.netlify.app",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["*"],
)


def get_db_session() -> Generator[Session]:
    with SessionLocal() as session:
        yield session


# Items ================================
@app.get("/api/items", response_model=list[ItemRead])
def fetch_all_items(
    session: Annotated[Session, Depends(get_db_session)],
) -> list[Item]:
    statement = select(Item).order_by(Item.id)
    return list(session.scalars(statement).all())



# Users ================================
@app.post(
    "/api/users",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
)
def create_user(
    user_data: UserCreate,
    session: Annotated[Session, Depends(get_db_session)],
) -> User:
    email = str(user_data.email).strip().lower()

    existing_user_id = session.scalar(
        select(User.id).where(User.email == email)
    )
    if existing_user_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        name=user_data.name,
        email=email,
        password_hash=hash_password(user_data.password),
    )
    session.add(user)

    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    session.refresh(user)
    return user


@app.post("/api/auth/token", response_model=TokenResponse)
def login(
    credentials: LoginRequest,
    session: Annotated[Session, Depends(get_db_session)],
) -> TokenResponse:
    email = str(credentials.email).strip().lower()
    user = session.scalar(select(User).where(User.email == email))

    if user is None or not verify_password(
        credentials.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(str(user.id))
    
    return TokenResponse(
        access_token=token,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


bearer_scheme = HTTPBearer(auto_error=False)



def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
    session: Annotated[Session, Depends(get_db_session)],
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired bearer token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        raise unauthorized

    try:
        payload = decode_access_token(credentials.credentials)
    except InvalidTokenError as exc:
        raise unauthorized from exc

    subject = payload.get("sub")
    if not isinstance(subject, str):
        raise unauthorized

    try:
        user_id = int(subject)
    except ValueError as exc:
        raise unauthorized from exc

    user = session.get(User, user_id)
    if user is None:
        raise unauthorized

    return user


@app.get("/api/users/me/items", response_model=list[ItemRead])
def fetch_my_items(
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db_session)],
) -> list[Item]:
    statement = (
        select(Item)
        .where(Item.user_id == current_user.id)
        .order_by(Item.id)
    )
    return list(session.scalars(statement).all())


@app.post(
    "/api/items",
    response_model=ItemRead,
    status_code=status.HTTP_201_CREATED,
)
def create_item(
    item_data: ItemCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db_session)],
) -> Item:
    item = Item(
        user_id=current_user.id,
        name=item_data.name,
        description=item_data.description,
        quantity=item_data.quantity,
    )
    session.add(item)
    session.commit()
    session.refresh(item)
    return item


@app.patch("/api/items/{item_id}", response_model=ItemRead)
def patch_item(
    item_id: int,
    item_data: ItemPatch,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db_session)],
) -> Item:
    item = session.scalar(
        select(Item).where(
            Item.id == item_id,
            Item.user_id == current_user.id,
        )
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found.",
        )


    for field, value in item_data.model_dump(exclude_unset=True).items():
        setattr(item, field, value)

    session.commit()
    session.refresh(item)
    return item



@app.delete(
    "/api/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_item(
    item_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_db_session)],
) -> None:
    item = session.scalar(
        select(Item).where(
            Item.id == item_id,
            Item.user_id == current_user.id,
        )
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found.",
        )

    session.delete(item)
    session.commit()