import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand } from '../components/Brand';
import { API_URL, getHealth, type Health } from '../lib/api';
import { C, F } from '../lib/theme';

type State = { kind: 'loading' } | { kind: 'ok'; data: Health } | { kind: 'error'; message: string };

// 뼈대 배포 ①: 앱 → 서버 → DB 연결 확인 화면. 이후 시작 화면(SampleL_Start)으로 바뀐다.
export default function Index() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const check = useCallback(() => {
    const ctrl = new AbortController();
    setState({ kind: 'loading' });
    getHealth(ctrl.signal)
      .then((data) => setState({ kind: 'ok', data }))
      .catch((e: unknown) => setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) }));
    return () => ctrl.abort();
  }, []);

  useEffect(() => check(), [check]);

  const serverOk = state.kind === 'ok' && state.data.server === 'ok';
  const dbOk = state.kind === 'ok' && state.data.db === 'ok';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.wrap}>
        <Brand />
        <Text style={styles.h1}>{'깊은 심호흡\n세 번 하겠습니다.'}</Text>
        <Text style={styles.lead}>지금은 배포 확인 단계예요. 아래 세 칸이 모두 초록이면 앱 · 서버 · DB가 이어진 거예요.</Text>

        <View style={styles.card}>
          <Row label="앱 화면" ok />
          <Row label="서버 (FastAPI)" ok={serverOk} pending={state.kind === 'loading'} />
          <Row label="DB (PostgreSQL)" ok={dbOk} pending={state.kind === 'loading'} />
          <Text style={styles.meta}>서버 주소: {API_URL}</Text>
          {state.kind === 'error' && <Text style={[styles.meta, { color: C.bad }]}>연결 오류: {state.message}</Text>}
          {state.kind === 'ok' && <Text style={styles.meta}>서버 시각: {state.data.time}</Text>}
        </View>

        <Pressable accessibilityRole="button" onPress={check} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.85 }]}>
          <Text style={styles.btnText}>다시 확인</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, ok, pending }: { label: string; ok: boolean; pending?: boolean }) {
  const color = pending ? C.muted : ok ? C.ok : C.bad;
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowState, { color }]}>{pending ? '확인 중' : ok ? '연결됨' : '연결 안 됨'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  wrap: { padding: 28, paddingTop: 48, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' },
  h1: { fontFamily: F.title, fontWeight: '700', fontSize: 32, lineHeight: 42, color: C.ink, marginTop: 10 },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 23, color: C.muted },
  card: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 18, padding: 18, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowLabel: { fontFamily: F.body, fontSize: 16, color: C.ink, flex: 1 },
  rowState: { fontFamily: F.body, fontSize: 14, fontWeight: '600' },
  meta: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  btn: { height: 54, borderRadius: 16, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: F.body, fontSize: 17, fontWeight: '600', color: C.onAcc },
});
