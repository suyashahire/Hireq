"""
Configuration settings for the HireQ backend.
"""

from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Server Configuration
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    DEBUG: bool = False  # Disabled for better performance (no hot-reload overhead)
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"
    
    # MongoDB Configuration
    MONGODB_URI: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "hireq"
    
    # JWT Configuration
    JWT_SECRET_KEY: str = "your-super-secret-jwt-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60  # 1 hour (reduced from 24h)
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # AWS S3 Configuration (optional, uses local storage if not configured)
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_S3_BUCKET: str = "hireq-uploads"
    AWS_REGION: str = "us-east-1"
    
    # Frontend URL (for CORS)
    FRONTEND_URL: str = "http://localhost:3000"
    
    # Error Tracking
    SENTRY_DSN: str = ""
    
    # File Upload Configuration
    MAX_FILE_SIZE_MB: int = 10
    ALLOWED_RESUME_EXTENSIONS: str = ".pdf,.docx"
    ALLOWED_AUDIO_EXTENSIONS: str = ".mp3,.wav,.m4a,.mp4"
    
    # ML Model Configuration
    # Using smaller models for better performance
    SPACY_MODEL: str = "en_core_web_sm"  # Changed from en_core_web_lg (~780MB -> ~12MB)
    SENTENCE_TRANSFORMER_MODEL: str = "BAAI/bge-small-en-v1.5"  # Upgraded from all-MiniLM-L6-v2 for higher tech skill precision (~130MB, 384-dim)
    SENTIMENT_MODEL: str = "distilbert-base-uncased-finetuned-sst-2-english"  # Keep for accuracy
    
    # Whisper Model (local, no API key needed via faster-whisper INT8)
    # Lightweight default distil-small.en (~166M INT8, ~160-220MB) keeps footprint small & CPU fast
    WHISPER_MODEL: str = "distil-small.en"
    
    # AI / Gemini Configuration (centralized model fallback chains)
    GEMINI_API_KEY: str = ""  # Get a free API key at: https://aistudio.google.com/apikey
    GEMINI_REASONING_MODELS: List[str] = [
        "gemini-3.5-flash-lite",
        "gemini-3.6-flash",
        "gemini-3.8-flash",
        "gemini-2.5-flash",
    ]
    GEMINI_FAST_MODELS: List[str] = [
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
        "gemini-2.5-flash-lite",
        "gemini-3.8-flash",
    ]
    
    # Email Configuration (Resend)
    RESEND_API_KEY: str = ""  # Get API key at: https://resend.com
    FROM_EMAIL: str = "noreply@hireq.tech"
    
    # Google OAuth (Candidate Portal)
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = "http://localhost:8000/api/auth/google/callback"

    # Upload directory (local fallback)
    UPLOAD_DIR: str = "uploads"
    
    @property
    def allowed_resume_extensions_list(self) -> List[str]:
        return [ext.strip() for ext in self.ALLOWED_RESUME_EXTENSIONS.split(",")]
    
    @property
    def allowed_audio_extensions_list(self) -> List[str]:
        return [ext.strip() for ext in self.ALLOWED_AUDIO_EXTENSIONS.split(",")]
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


# Create settings instance
settings = Settings()

# Validate JWT secret in production
_INSECURE_SECRETS = {
    "your-super-secret-jwt-key-change-in-production",
    "change-this-in-production-minimum-64-characters-long",
    "CHANGE-ME-generate-a-64-char-random-secret",
}
if settings.ENVIRONMENT == "production":
    if settings.JWT_SECRET_KEY in _INSECURE_SECRETS:
        raise ValueError(
            "FATAL: JWT_SECRET_KEY must be changed from its default value in production. "
            "Set a strong, random secret via the JWT_SECRET_KEY environment variable."
        )
    if len(settings.JWT_SECRET_KEY) < 32:
        raise ValueError(
            "FATAL: JWT_SECRET_KEY must be at least 32 characters in production."
        )

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "resumes"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "interviews"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "reports"), exist_ok=True)

