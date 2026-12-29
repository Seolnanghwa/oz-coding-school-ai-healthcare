// 서버 주소는 공개값(EXPO_PUBLIC_*)만 앱에 넣는다. 비밀키는 절대 앱에 넣지 않는다(NFR-08).
import { router } from 'expo-router';

import { getToken, setToken } from './session';

// 비워 두면('') 같은 도메인의 /api/v1 로 호출한다(EC2 Nginx 구성)
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.auth !== false) {
    const t = await getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      method: opts.method ?? (opts.body ? 'POST' : 'GET'),
      headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', '서버에 연결할 수 없어요. 잠시 뒤 다시 해 주세요');
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  // 로그인이 풀렸거나 계정이 없어졌으면(시연 데이터를 새로 만든 경우 등) 로그인 화면으로 보낸다
  if (res.status === 401 && opts.auth !== false) {
    await setToken(null);
    router.replace('/login');
  }
  if (!res.ok || body.success === false) {
    throw new ApiError(res.status, body?.error?.code ?? 'ERROR', body?.error?.message ?? `오류 ${res.status}`);
  }
  return body.data as T;
}

export type Health = { app: string; server: string; db: string; time: string };
export const getHealth = () => api<Health>('/health', { auth: false });
