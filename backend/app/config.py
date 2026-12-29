from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """환경 변수에서 읽는 설정. 비밀값은 .env(저장소에 올리지 않음) 또는 배포 서비스의 환경 변수에만 둔다."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "숨 한모금 API"
    database_url: str = "sqlite:///./local.db"
    # 쉼표로 구분한 허용 주소. 예: https://sum-hanmogeum.vercel.app,http://localhost:8081
    cors_origins: str = "http://localhost:8081,http://localhost:19006"
    # 토큰 서명 키 — 배포 서버에서는 반드시 긴 임의 문자열로 바꿈(환경 변수 JWT_SECRET)
    jwt_secret: str = "dev-only-change-me"
    access_token_minutes: int = 60 * 24 * 7
    # 시연 계정 비밀번호(가상 데이터용). 배포 시 환경 변수 DEMO_PASSWORD 로 바꿀 수 있음
    demo_password: str = "sum1234!"
    # 가상 데이터: 서버가 켜질 때 가상 사용자가 없으면 자동으로 만든다(1 = 켬)
    seed_on_start: bool = False
    # 가상 데이터를 다시 만드는 관리자 키(시연 당일 날짜 맞추기용). 비어 있으면 관리자 API 꺼짐
    admin_key: str = ""
    # 사진 기록(OCR → 정리). 운영진이 준 키는 서버 환경 변수에만 둔다
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-haiku-5-5"
    clova_ocr_url: str = ""
    clova_ocr_secret: str = ""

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
