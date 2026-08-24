from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', extra='ignore')

    environment: Literal['development', 'test', 'production'] = 'development'
    log_level: str = 'INFO'

    database_url: str = 'postgresql+asyncpg://unsaid:unsaid@localhost:5432/unsaid'
    redis_url: str = 'redis://localhost:6379/0'

    jwt_secret: str = Field(
        default='dev-secret-change-me-in-production-please-32-chars-min',
        min_length=32,
    )
    jwt_algorithm: str = 'HS256'
    access_token_ttl_minutes: int = 15
    refresh_token_ttl_days: int = 30
    magic_link_ttl_minutes: int = 15

    cors_origins: str = 'http://localhost:3000,http://localhost:3001'

    stripe_secret_key: str = ''
    stripe_webhook_secret: str = ''
    openai_api_key: str = ''

    matching_queue_ttl_seconds: int = 120
    ephemeral_conversation_ttl_hours: int = 24

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(',') if o.strip()]

    @property
    def is_test(self) -> bool:
        return self.environment == 'test'


@lru_cache
def get_settings() -> Settings:
    return Settings()
