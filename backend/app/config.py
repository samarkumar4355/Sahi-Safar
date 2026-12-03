import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

# Locate backend/.env
ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    GOOGLE_API_KEY: str = ""
    LLM_PROVIDER: str = "google"  # "google" or "openai_compatible"
    GEMMA_MODEL: str = "gemma-4-31b-it"
    GEMMA_FALLBACK_MODEL: str = "gemma-4-26b-a4b-it"

    # DigitalOcean Gradient / OpenAI Compatible
    OPENAI_BASE_URL: str = "https://inference.do.gradient.ai/v1"
    OPENAI_API_KEY: str = ""

    # Application settings
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    ENVIRONMENT: str = "development"
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def cors_list(self) -> List[str]:
        return [orig.strip() for orig in self.CORS_ORIGINS.split(",") if orig.strip()]

    @property
    def has_valid_api_key(self) -> bool:
        k = self.GOOGLE_API_KEY.strip()
        return bool(k and k != "your_google_api_key_here" and len(k) > 10)


settings = Settings()
