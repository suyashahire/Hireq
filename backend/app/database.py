"""
Database connection and configuration for MongoDB.
"""

from pymongo import AsyncMongoClient
from beanie import init_beanie
from typing import Optional

from app.config import settings
from app.models.user import User
from app.models.resume import Resume
from app.models.job import JobDescription
from app.models.interview import Interview
from app.models.screening import ScreeningResult
from app.models.conversation import Conversation
from app.models.application import Application
from app.models.message import DirectMessage, DirectConversation
from app.models.notification import Notification
from app.models.job_alert import JobAlert


class Database:
    """Database connection manager."""
    
    client: Optional[AsyncMongoClient] = None
    

db = Database()


def get_collection(model_cls):
    """Return the async MongoDB collection across Beanie 1.x and 2.x."""
    getter = getattr(model_cls, "get_pymongo_collection", None) or getattr(
        model_cls, "get_motor_collection", None
    )
    if getter is None:
        raise AttributeError(f"{model_cls.__name__} has no collection accessor")
    return getter()


async def connect_to_mongo():
    """Connect to MongoDB and initialize Beanie ODM."""
    db.client = AsyncMongoClient(
        settings.MONGODB_URI,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=5000,
    )
    
    await init_beanie(
        database=db.client[settings.DATABASE_NAME],
        document_models=[
            User,
            Resume,
            JobDescription,
            Interview,
            ScreeningResult,
            Conversation,
            Application,
            DirectMessage,
            DirectConversation,
            Notification,
            JobAlert,
        ]
    )


async def close_mongo_connection():
    """Close MongoDB connection."""
    if db.client:
        db.client.close()

