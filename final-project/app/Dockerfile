# 앱 웹 화면 빌드 → Nginx 로 내보내기 (같은 주소의 /api 로 서버 호출)
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# 서버 주소를 비우면 같은 도메인의 /api/v1 로 호출한다
ENV EXPO_PUBLIC_API_URL=""
RUN npx expo export --platform web

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY deploy-nginx.conf /etc/nginx/conf.d/default.conf
