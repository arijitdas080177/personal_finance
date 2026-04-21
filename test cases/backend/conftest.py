import os
import sys

# Make the backend package importable from any working directory
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../../backend"))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app


@pytest.fixture
def client():
    """Each test gets a fresh in-memory SQLite database.

    StaticPool ensures all sessions share the same connection so
    create_all() and subsequent inserts are visible to each other.
    """
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def seeded_client(client):
    """Client pre-loaded with two income entries across different months and categories."""
    client.post("/income", json={"amount": 5000, "source": "Salary", "category": "Personal", "date": "2026-01-15"})
    client.post("/income", json={"amount": 1200, "source": "Freelance", "category": "travel", "date": "2026-03-20"})
    return client
