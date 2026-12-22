from sqlalchemy.orm import Session

from app.core.config import Settings
from app.modules.configuration.models import SiteSetting

AI_INTEGRATION_SETTING = "local_ai_integration_enabled"


def ai_integration_enabled(db: Session, settings: Settings) -> bool:
    setting = db.get(SiteSetting, AI_INTEGRATION_SETTING)
    return setting.value == "true" if setting is not None else settings.local_ai_enabled
