import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Chip, ErrorText, H1, Loading, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { PERIODS } from '../../lib/labels';
import { C, F } from '../../lib/theme';

const TYPES = [
  { code: 'ALL', label: '전체' }, { code: 'SMOKED', label: '피움' }, { code: 'KEPT', label: '넣어 둠' },
  { code: 'PURCHASED', label: '샀음' }, { code: 'RECEIVED', label: '받음' },
];

function Delta({ v, good }: { v: number; good: 'up' | 'down' }) {
  if (!v) return <Text style={st.delta}> –</Text>;
  const isGood = (v > 0 && good === 'up') || (v < 0 && good === 'down');
  return <Text style={[st.delta, { color: isGood ? C.ok : C.bad }]}> {v > 0 ? '▲' : '▼'}{Math.abs(v)}</Text>;
}

export default function Records() {
  const [tab, setTab] = useState<'sum' | 'list'>('sum');
  const [period, setPeriod] = useState('WEEK');
  const [type, setType] = useState('ALL');
  const [sum, setSum] = useState<any>(null);
  const [list, setList] = useState<any>(null);
  const [ai, setAi] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    setErr(null);
    if (tab === 'sum') {
      api(`/records/summary?period=${period}`).then(setSum).catch((e) => setErr(e.message));
      if (!ai) api('/records/ai-review').then(setAi).catch(() => {});
    }
    else api(`/records?type=${type}&days=14`).then(setList).catch((e) => setErr(e.message));
  }, [tab, period, type]));

  const max = Math.max(1, ...(sum?.daily ?? []).map((x: any) => x.smoked + x.kept));
  return (
    <Screen>
      <H1>흡연 기록</H1>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="요약" on={tab === 'sum'} onPress={() => setTab('sum')} />
        <Chip label="기록" on={tab === 'list'} onPress={() => setTab('list')} />
        <Chip label="앨범" onPress={() => setErr('앨범은 촬영 연결 뒤에 열려요')} />
      </View>
      <ErrorText msg={err} />
      {tab === 'sum' ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {PERIODS.map((p) => <Chip key={p.code} label={p.label} on={period === p.code} onPress={() => setPeriod(p.code)} />)}
          </View>
          {ai ? (
            <Card style={{ backgroundColor: C.soft, borderColor: C.soft, gap: 6 }}>
              <Text style={[st.k, { color: C.strong }]}>{ai.source === 'ai' ? 'AI 1주 돌아보기 · Claude' : '1주 돌아보기'}</Text>
              <Text style={st.row}>{ai.comment}</Text>
              <Text style={[st.row, { color: C.strong }]}>이번 주에 해 볼 것 · {ai.suggestion}</Text>
              <Text style={st.small}>{ai.source === 'ai' ? '기록 숫자만 보고 AI가 쓴 한마디예요 · 하루 1번 새로 써요' : '기록 숫자로 만든 한마디예요'}</Text>
            </Card>
          ) : null}
          {!sum ? <Loading /> : (
            <>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Card style={{ flex: 1, gap: 6 }}>
                  <Text style={st.k}>담배</Text>
                  <Text style={st.row}>꺼냄 {sum.cigarettes.taken_out}<Delta v={sum.compare.taken_out} good="down" /></Text>
                  <Text style={st.row}>피움 {sum.cigarettes.smoked}<Delta v={sum.compare.smoked} good="down" /></Text>
                  <Text style={[st.row, { color: C.strong }]}>넣어 둠 {sum.cigarettes.kept}<Delta v={sum.compare.kept} good="up" /></Text>
                </Card>
                <Card style={{ flex: 1, gap: 6 }}>
                  <Text style={st.k}>실천</Text>
                  <Text style={st.row}>중간에 끔 {sum.practice.stubbed}<Delta v={sum.compare.stubbed} good="up" /></Text>
                  <Text style={st.row}>심호흡 {sum.practice.deep_breath}</Text>
                  <Text style={st.row}>명상 {sum.practice.meditation_count}회 · {sum.practice.meditation_min}분</Text>
                </Card>
              </View>
              <Card style={{ gap: 8 }}>
                <Text style={st.k}>날마다 · 피움(진한 보라) / 넣어 둠(연한 보라)</Text>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 3 }}>
                  {sum.daily.slice(-14).map((x: any) => (
                    <View key={x.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                      <View style={{ width: '80%', height: `${(x.kept / max) * 100}%`, backgroundColor: '#CFC2F7', borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
                      <View style={{ width: '80%', height: `${(x.smoked / max) * 100}%`, backgroundColor: C.acc }} />
                    </View>
                  ))}
                </View>
                <Text style={st.small}>{sum.from} ~ {sum.to} · ▲▼ 바로 앞 같은 기간과 비교</Text>
              </Card>
              <Card style={{ gap: 6 }}>
                <Text style={st.k}>자주 피운 때</Text>
                <Text style={st.row}>시간 {sum.top_hours.map((h: number) => `${h}시`).join(' · ') || '-'}</Text>
                <Text style={st.row}>장소 {sum.top_places.join(' · ') || '-'}</Text>
                <Text style={st.row}>함께 {sum.top_companions.join(' · ') || '-'}</Text>
              </Card>
            </>
          )}
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {TYPES.map((p) => <Chip key={p.code} label={p.label} on={type === p.code} onPress={() => setType(p.code)} />)}
          </View>
          {!list ? <Loading /> : list.days.map((d: any) => (
            <View key={d.date} style={{ gap: 6 }}>
              <Text style={st.k}>{d.date}</Text>
              {d.items.map((r: any, i: number) => (
                <Pressable key={i} onPress={() => r.event_id && router.push(`/record/${r.event_id}`)} style={st.item}>
                  <Text style={st.time}>{r.time}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={st.row}>{r.result}</Text>
                    <Text style={st.small}>{[r.place, r.with, ...(r.practice ?? [])].filter(Boolean).join(' · ')}</Text>
                  </View>
                  {r.event_id ? <Text style={st.small}>›</Text> : null}
                </Pressable>
              ))}
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  k: { fontFamily: F.body, fontSize: 13, color: C.muted, fontWeight: '600' },
  row: { fontFamily: F.body, fontSize: 15, color: C.ink },
  delta: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  small: { fontFamily: F.body, fontSize: 12, color: C.muted },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 12 },
  time: { fontFamily: F.title, fontSize: 16, color: C.strong, width: 48 },
});
