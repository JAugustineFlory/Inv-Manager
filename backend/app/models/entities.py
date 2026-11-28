from __future__ import annotations

from sqlalchemy import CheckConstraint, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class User(Base):
  __tablename__ = "users"

  id: Mapped[int] = mapped_column(primary_key=True)
  name: Mapped[str] = mapped_column(String(100), nullable=False)
  email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
  password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

  items: Mapped[list["Item"]] = relationship(back_populates="owner")


class Item(Base):
  __tablename__ = "items"
  __table_args__ = (
    CheckConstraint(
      "quantity >= 0",
      name="ck_items_quantity_nonnegative",
    ),
  )

  id: Mapped[int] = mapped_column(primary_key=True)
  user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False,
  )
  name: Mapped[str] = mapped_column(String(200), nullable=False)
  description: Mapped[str | None] = mapped_column(Text, nullable=True)
  quantity: Mapped[int] = mapped_column(nullable=False)

  owner: Mapped["User"] = relationship(back_populates="items")

