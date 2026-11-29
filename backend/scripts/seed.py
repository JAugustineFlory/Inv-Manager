import os

from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.db.session import SessionLocal
from app.models.entities import Item, User

DEMO_ACCOUNTS = (
    ("Demo User", "demo@example.test", 5),
    ("Alex Chen", "alex.chen@example.test", 8),
    ("Priya Patel", "priya.patel@example.test", 12),
    ("Jordan Brooks", "jordan.brooks@example.test", 16),
    ("Sam Rivera", "sam.rivera@example.test", 20),
)

SAMPLE_ITEMS = (
    ("Apples", "Granny Smith", 10),
    ("Milk", "Whole milk", 3),
    ("Bread", "Whole wheat loaf", 2),
    ("Eggs", "Large, one dozen", 12),
    ("Rice", "Long-grain white rice", 5),
    ("Pasta", "Penne", 4),
    ("Olive oil", "Extra virgin", 1),
    ("Coffee", "Medium roast beans", 2),
    ("Tea", "Black tea bags", 20),
    ("Flour", "All-purpose", 3),
    ("Sugar", "Granulated", 2),
    ("Tomatoes", "Roma tomatoes", 8),
    ("Onions", "Yellow onions", 6),
    ("Potatoes", "Russet potatoes", 7),
    ("Cheese", "Cheddar", 2),
    ("Yogurt", "Plain Greek yogurt", 4),
    ("Butter", "Unsalted", 1),
    ("Cereal", "Oat cereal", 3),
    ("Beans", "Black beans", 6),
    ("Carrots", "Fresh carrots", 9),
)


def seed(session_factory: sessionmaker[Session] = SessionLocal) -> None:
    password = os.environ["SEED_DEMO_PASSWORD"]
    password_hasher = PasswordHash.recommended()

    with session_factory.begin() as session:
        for name, email, item_count in DEMO_ACCOUNTS:
            user = session.scalar(select(User).where(User.email == email))

            if user is None:
                user = User(
                    name=name,
                    email=email,
                    password_hash=password_hasher.hash(password),
                )
                session.add(user)
                existing_item_names: set[str] = set()
            else:
                existing_item_names = set(
                    session.scalars(
                        select(Item.name).where(Item.user_id == user.id)
                    )
                )

            added_items = 0
            for item_name, description, quantity in SAMPLE_ITEMS[:item_count]:
                if item_name not in existing_item_names:
                    user.items.append(
                        Item(
                            name=item_name,
                            description=description,
                            quantity=quantity,
                        )
                    )
                    added_items += 1

            if added_items:
                print(f"{email}: added {added_items} sample items.")
            else:
                print(f"{email}: demo data already exists; skipping.")


if __name__ == "__main__":
    seed()
