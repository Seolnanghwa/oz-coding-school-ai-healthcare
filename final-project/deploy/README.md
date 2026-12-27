# EC2 배포 (가이드 6장과 같은 구성)

구성: Nginx(화면 + /api 전달) → FastAPI → PostgreSQL. Docker Compose 한 번으로 셋 다 뜬다.

```bash
# EC2 (Ubuntu, Docker 설치 후 — 가이드 3장)
git clone -b final-project https://github.com/Seolnanghwa/oz-coding-school-ai-healthcare.git
cd oz-coding-school-ai-healthcare/final-project/deploy
cp .prod.env.example .prod.env && nano .prod.env      # 값 채우기
docker compose --env-file .prod.env -f docker-compose.prod.yml up -d --build
docker compose --env-file .prod.env -f docker-compose.prod.yml ps
# 확인: http://EC2_공인_IP  ·  http://EC2_공인_IP/docs
```

- EC2 보안 그룹에서 80번 포트(HTTP)를 열어야 한다.
- 처음 켜질 때 가상 데이터(47명 + 시연 계정)를 넣느라 1~2분 걸린다.
- Redis · AI 일꾼(Worker)은 무거운 AI 작업용 구성이라 이번 MVP에는 넣지 않았다(AI 돌아보기는 짧은 호출 + 하루 1번 저장).
