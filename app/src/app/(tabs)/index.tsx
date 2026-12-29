import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '../../components/Brand';
import { Offline } from '../../components/Offline';
import { ErrorText, Loading, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { hm } from '../../lib/labels';
import { C, F } from '../../lib/theme';

const CARDS = [
  { key: 'TAKEN_OUT', title: '담배를 꺼냈어요', sub: '사진부터 찍어요', to: '/flow?entry=TAKEN_OUT', main: true },
  { key: 'NOT_YET', title: '아직 안 꺼냈어요', sub: '꺼내면서 기록해요', to: '/flow?entry=NOT_YET' },
  { key: 'BOUGHT', title: '담배를 샀어요', sub: '브랜드·가격 기록', to: '/purchase' },
  { key: 'RECEIVED', title: '담배를 받았어요', sub: '누구에게, 어디서', to: '/received' },
];

const dayLabel = (iso: string) => { const dt = new Date(`${iso}T00:00:00`); return `${dt.getMonth() + 1}월 ${dt.getDate()}일 ${'일월화수목금토'[dt.getDay()]}`; };

export default function Home() {
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const load = useCallback(() => {
    setOffline(false);
    api('/home').then(setD).catch((e) => (e.code === 'NETWORK' ? setOffline(true) : setErr(e.message)));
  }, []);
  useFocusEffect(load);
  if (offline) return <Screen><Offline onRetry={load} /></Screen>;
  const t = hm(d?.minutes_since_last_smoke);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Brand mark />
        <Text style={st.meta}>{d ? `${d.stage_label}` : ''}</Text>
      </View>
      <ErrorText msg={err} />
      {!d ? <Loading /> : (
        <>
          <Text style={st.meta}>{dayLabel(d.today_date)}</Text>
          <Text style={st.meta}>마지막 흡연 후</Text>
          <Text style={st.big}>{t.h}<Text style={st.unit}> 시간 </Text>{t.m}<Text style={st.unit}> 분</Text></Text>
          {d.vs_yesterday_min != null && d.vs_yesterday_min > 0 ? <Text style={[st.meta, { color: C.strong }]}>어제 이 시간보다 {d.vs_yesterday_min}분 더 버티고 있어요</Text> : null}
          <Text style={[st.h, { marginTop: 8 }]}>지금 어떤 상황인가요?</Text>
          <View style={st.grid}>
            {CARDS.map((c) => (
              <Pressable key={c.key} onPress={() => router.push(c.to as any)} style={({ pressed }) => [st.card, c.main && st.cardMain, pressed && { opacity: 0.9 }]}>
                <Text style={[st.cardTitle, c.main && { color: '#fff' }]}>{c.title}</Text>
                <Text style={[st.cardSub, c.main && { color: '#EDE6FF' }]}>{c.sub}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.meta}>오늘</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[['피움', d.today.smoked], ['넣어 둠', d.today.kept], ['중간에 끔', d.today.stubbed], ['명상', d.today.meditation_count]].map(([k, v]) => (
              <View key={k as string} style={st.stat}>
                <Text style={[st.statNum, k === '넣어 둠' && { color: C.acc }]}>{v as number}</Text>
                <Text style={st.statLbl}>{k as string}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  meta: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
  big: { fontFamily: F.title, fontSize: 46, color: C.ink },
  unit: { fontFamily: F.body, fontSize: 18 },
  h: { fontFamily: F.title, fontSize: 21, fontWeight: '700', color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48.5%', minHeight: 112, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 16, justifyContent: 'flex-end' },
  cardMain: { backgroundColor: C.acc, borderColor: C.acc },
  cardTitle: { fontFamily: F.body, fontSize: 17, fontWeight: '700', color: C.ink },
  cardSub: { fontFamily: F.body, fontSize: 12.5, color: C.muted, marginTop: 4 },
  stat: { flex: 1, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 12 },
  statNum: { fontFamily: F.title, fontSize: 24, color: C.ink },
  statLbl: { fontFamily: F.body, fontSize: 12, color: C.muted },
});
