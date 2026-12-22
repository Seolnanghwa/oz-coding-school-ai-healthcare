// 서버 주소는 공개값(EXPO_PUBLIC_*)만 앱에 넣는다. 비밀키는 절대 앱에 넣지 않는다(NFR-08).
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

export type Health = {
  app: string;
  server: string;
  db: string;
  time: string;
};

export async function getHealth(signal?: AbortSignal): Promise<Health> {
  const res = await fetch(`${API_URL}/api/v1/health`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  return body.data as Health;
}
