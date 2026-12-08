from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "MEDIVO AI"
    environment: str = "development"
    secret_key: str = "unsafe-development-secret-change-me"
    database_url: str = "sqlite:///./medivo.db"
    upload_dir: str = "./uploads"
    max_upload_mb: int = 10
    access_token_minutes: int = 60
    cors_origins: str = "http://localhost:5173"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
