from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional


class Settings(BaseSettings):
    """
    Global application settings.
    Loaded from environment variables and .env file.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # -------------------------------------------------
    # App
    # -------------------------------------------------
    app_env: str = "local"
    app_secret: str = "dev_secret_change_me"
    cors_origins: str = "http://localhost:3000"

    # -------------------------------------------------
    # JWT Authentication
    # -------------------------------------------------
    jwt_secret: str = "athena-poc-secret-key-change-in-production"

    # -------------------------------------------------
    # Digital Samba
    # -------------------------------------------------
    samba_team_id: Optional[str] = None
    samba_developer_key: Optional[str] = None
    samba_api_base: str = "https://api.digitalsamba.com/api/v1"

    # -------------------------------------------------
    # Google Gemini AI
    # -------------------------------------------------
    google_api_key: Optional[str] = None

    # -------------------------------------------------
    # Helpers
    # -------------------------------------------------
    def cors_list(self) -> List[str]:
        return [x.strip() for x in self.cors_origins.split(",") if x.strip()]

    def samba_auth_headers(self) -> dict:
        """
        Standard Authorization header for Digital Samba API
        """
        if not self.samba_developer_key:
            raise RuntimeError("SAMBA_DEVELOPER_KEY is not set")

        return {
            "Authorization": f"Bearer {self.samba_developer_key}",
            "Content-Type": "application/json",
        }


# Singleton
settings = Settings()
