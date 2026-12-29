import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Btn, ErrorText, H1, Loading, P, Screen, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { C, F } from '../lib/theme';

const md = (iso: string) => { const [, m, d] = iso.split('-'); return `${Number(m)}월 ${Number(d)}일`; };

/** P-04 금연 도전 (UX 캔버스 Challenge) */
export default function Challenge() {
  const [ch, setCh] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(() => { api('/challenge').then(setCh).catch((e) => setErr(e.message)); }, []);
  useFocusEffect(load);

  const act = async (path: string) => {
    try {
      const r = await api(path, { method: 'POST' });
      if (r?.stamp) setMsg(`${r.stamp.day}일째 도장을 받았어요`);
      load();
    } catch (e: any) { setErr(e.message); }
  };

  if (!ch) return <Screen><Loading /><ErrorText msg={err} /></Screen>;
  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/me'))} right="Ⅳ 금연 도전" />
      <H1>금연 도전</H1>
      {ch.started ? (
        <View style={st.hero}>
          <Text style={st.small}>{md(ch.started_on)}부터</Text>
          <Text style={st.days}>{ch.current_days}<Text style={st.unit}>일째</Text></Text>
          <Text style={st.next}>{ch.next_stamp_day}일 도장까지 {ch.days_left}일</Text>
          <View style={st.pill}><Text style={st.small}>○ 모은 도장 <Text style={{ fontWeight: '700', color: C.ink }}>{ch.stamps_total}</Text>개</Text></View>
        </View>
      ) : (
        <View style={st.hero}>
          <P style={{ textAlign: 'center' }}>준비되면 금연 도전을 시작해요.{'\n'}고비가 되는 날마다 도장을 받아요.</P>
          <Btn title="금연 도전 시작" onPress={() => act('/challenge/start')} />
        </View>
      )}
      <Text style={st.small}>도장 받는 날</Text>
      <View style={st.grid}>
        {ch.stamp_days.map((d: number) => {
          const got = ch.started && d <= ch.current_days;
          const nxt = ch.started && d === ch.next_stamp_day;
          return (
            <View key={d} style={[st.day, got && st.dayGot, nxt && st.dayNext]}>
              <Text style={[st.dayT, got && { color: '#fff' }]}>{d}일</Text>
            </View>
          );
        })}
      </View>
      <Text style={st.small}>210일 뒤에도 30일마다 이어져요</Text>
      {msg ? <P style={{ color: C.strong }}>{msg}</P> : null}
      <ErrorText msg={err} />
      <View style={{ flex: 1, minHeight: 10 }} />
      {ch.started ? <Btn title={ch.checked_today ? '오늘은 체크했어요' : '오늘도 피우지 않았어요'} disabled={ch.checked_today} onPress={() => act('/challenge/check-in')} /> : null}
      <Pressable onPress={() => router.push('/flow?entry=CENTER_BUTTON')} style={{ alignItems: 'center', paddingVertical: 8 }}>
        <Text style={st.link}>피우고 싶을 때 숨 한모금</Text>
      </Pressable>
      {ch.started ? <Text style={[st.small, { textAlign: 'center' }]}>다시 피워도 모은 도장은 그대로예요</Text> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  hero: { borderRadius: 20, backgroundColor: '#EFE9FB', padding: 20, alignItems: 'center', gap: 6 },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  days: { fontFamily: F.title, fontSize: 56, fontWeight: '700', color: C.ink },
  unit: { fontFamily: F.title, fontSize: 22 },
  next: { fontFamily: F.body, fontSize: 13.5, fontWeight: '600', color: C.strong },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: C.card, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  day: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  dayGot: { backgroundColor: C.strong, borderColor: C.strong },
  dayNext: { borderWidth: 2, borderColor: C.strong },
  dayT: { fontFamily: F.body, fontSize: 12, color: C.ink },
  link: { fontFamily: F.body, fontSize: 14, color: C.strong, textDecorationLine: 'underline' },
});
