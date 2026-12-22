from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """환경 변수에서 읽는 설정. 비밀값은 .env(저장소에 올리지 않음) 또는 배포 서비스의 환경 변수에만 둔다."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "숨 한모금 API"
    database_url: str = "sqlite:///./local.db"
    # 쉼표로 구분한 허용 주소. 예: https://sum-hanmogeum.vercel.app,http://localhost:8081
    cors_origins: str = "http://localhost:8081,http://localhost:19006"

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def sqlalchemy_url(self) -> str:
        # Neon 등이 주는 postgres:// 또는 postgresql:// 주소를 psycopg 3 드라이버 주소로 바꾼다
        url = self.database_url
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://"):]
        return url


settings = Settings()
