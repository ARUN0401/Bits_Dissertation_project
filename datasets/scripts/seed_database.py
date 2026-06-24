"""
Seed the PostgreSQL database with generated products and demo users.
Run after generate_data.py and after database is running.
"""

import json
import sys
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent.parent / "backend"))

from core.database import SessionLocal, engine, Base
from core.security import hash_password
from models.user import User
from models.product import Product
from loguru import logger

DATA_DIR = Path(__file__).parent.parent / "data"


def seed_users(db):
    logger.info("Seeding demo users...")
    demo_users = [
        {"email": "demo_customer@shopai.com", "username": "demo_customer",
         "full_name": "Demo Customer", "password": "demo123", "role": "customer"},
        {"email": "demo_admin@shopai.com", "username": "demo_admin",
         "full_name": "Admin User", "password": "admin123", "role": "admin"},
        {"email": "arun@shopai.com", "username": "arun_kumar",
         "full_name": "Arun Kumar", "password": "arun123", "role": "customer"},
    ]
    # Add 20 random customers
    import random
    from faker import Faker
    fake = Faker("en_IN")
    for i in range(20):
        name = fake.name()
        username = name.lower().replace(" ", "_") + str(i)
        demo_users.append({
            "email": f"user{i}@shopai.com",
            "username": username[:50],
            "full_name": name,
            "password": "user123",
            "role": "customer",
        })

    created = 0
    for u in demo_users:
        existing = db.query(User).filter(User.email == u["email"]).first()
        if not existing:
            user = User(
                email=u["email"],
                username=u["username"],
                full_name=u["full_name"],
                hashed_password=hash_password(u["password"]),
                role=u.get("role", "customer"),
            )
            db.add(user)
            created += 1
    db.commit()
    logger.info(f"Created {created} users")
    return db.query(User).all()


def seed_products(db):
    products_file = DATA_DIR / "products.json"
    if not products_file.exists():
        logger.error(f"Products file not found: {products_file}")
        logger.info("Run generate_data.py first!")
        return []

    with open(products_file, "r", encoding="utf-8") as f:
        products_data = json.load(f)

    logger.info(f"Seeding {len(products_data)} products...")
    existing_count = db.query(Product).count()
    if existing_count > 0:
        logger.info(f"Database already has {existing_count} products. Skipping.")
        return db.query(Product).all()

    batch_size = 500
    for i in range(0, len(products_data), batch_size):
        batch = products_data[i:i + batch_size]
        for p_data in batch:
            product = Product(**{k: v for k, v in p_data.items()})
            db.add(product)
        db.commit()
        logger.info(f"  Inserted batch {i//batch_size + 1}: {min(i+batch_size, len(products_data))} products")

    total = db.query(Product).count()
    logger.info(f"Total products in database: {total}")
    return db.query(Product).all()


def seed_behaviors(db, users, products):
    from models.analytics import UserBehavior
    import random
    from datetime import datetime, timedelta

    existing = db.query(UserBehavior).count()
    if existing > 1000:
        logger.info(f"Behavior data exists ({existing} records). Skipping.")
        return

    logger.info("Seeding user behavior data...")
    actions = ["view", "view", "view", "click", "add_to_cart", "purchase", "wishlist"]
    product_ids = [p.id for p in products[:500]]
    user_ids = [u.id for u in users]

    behaviors = []
    for _ in range(15000):
        behaviors.append(UserBehavior(
            user_id=random.choice(user_ids),
            product_id=random.choice(product_ids),
            action=random.choice(actions),
            timestamp=datetime.utcnow() - timedelta(
                days=random.randint(0, 90),
                hours=random.randint(0, 23),
            ),
        ))

    for i in range(0, len(behaviors), 1000):
        db.bulk_save_objects(behaviors[i:i+1000])
        db.commit()
    logger.info(f"Seeded {len(behaviors)} behavior records")


if __name__ == "__main__":
    logger.info("Starting database seeding...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        users = seed_users(db)
        products = seed_products(db)
        if users and products:
            seed_behaviors(db, users, products)
        logger.info("Database seeding complete!")
        logger.info(f"  Users: {db.query(User).count()}")
        logger.info(f"  Products: {db.query(Product).count()}")
        from models.analytics import UserBehavior
        logger.info(f"  Behaviors: {db.query(UserBehavior).count()}")
    finally:
        db.close()
