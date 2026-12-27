import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { Loading, Screen } from '../components/ui';
import { api } from '../lib/api';
import { getToken, setToken } from '../lib/session';

// 첫 화면: 로그인되어 있으면 홈, 첫 설정 전이면 설정, 아니면 로그인
export default function Index() {
  const [to, setTo] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      if (!(await getToken())) return setTo('/login');
      try {
        const me = await api('/me');
        setTo(me.setup_done ? '/(tabs)' : '/setup');
      } catch {
        await setToken(null);
        setTo('/login');
      }
    })();
  }, []);
  if (!to) return <Screen><Loading /></Screen>;
  return <Redirect href={to as any} />;
}
