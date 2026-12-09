from app.database.session import Base, engine
import app.models  # noqa: F401 - register all SQLAlchemy models


def init_database() -> None:
    """Create all database tables defined in SQLAlchemy metadata."""
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_database()
    print("Database tables initialized successfully.")
