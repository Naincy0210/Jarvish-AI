"""
Legacy configuration compatibility module.
DEPRECATED: Use app.core.config instead.
"""
from app.core.config import Settings, get_settings

settings = get_settings()


