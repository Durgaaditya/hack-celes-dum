from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from pydantic_settings import BaseSettings
import os

class Settings(BaseSettings):
    # Required settings
    DATABASE_URL: str
    API_BASE_URL: str
    ADMIN_TOKEN: str
    GROQ_API_KEY: str  # ✅ Add this to avoid Pydantic extra error
    GROQ_MODEL: str = "llama-3.3-70b-versatile"

    # Optional settings with defaults
    STATIC_DIR: str = "static"
    UPLOAD_DIR: str = "static/uploads"
    CORS_ORIGINS: str = "*"

    class Config:
        # Load from .env file in project root
        env_file = os.path.join(os.path.dirname(__file__), "..", ".env")
        env_file_encoding = "utf-8"
        case_sensitive = True  # Good practice for environment variables

# Load settings
settings = Settings()

# SQLAlchemy engine & session
engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Dependency for FastAPI routes
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Debug: confirm loaded DB URL
print("Loaded DATABASE_URL:", settings.DATABASE_URL)
