import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Chip, ErrorText, H1, Loading, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { PERIODS } from '../../lib/labels';
import { C, F } from '../../lib/theme';

const ALBUM = [
  { code: 'ALL', label: '전체' }, { code: 'PACK', label: '담뱃갑' }, { code: 'SINGLE', label: '한 개비' }, { code: 'BUTT', label: '꽁초' },
  { code: 'PURCHASE', label: '산 담배' }, { code: 'VIDEO', label: '영상' },
];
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
  const [tab, setTab] = useState<'sum' | 'list' | 'album'>('sum');
  const [akind, setAkind] = useState('ALL');
  const [album, setAlbum] = useState<any>(null);
  const [period, setPeriod] = useState('WEEK');
  const [type, setType] = useState('ALL');
  const [sum, setSum] = useState<any>(null);
  const [list, setList] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    setErr(null);
    if (tab === 'sum') api(`/records/summary?period=${period}`).then(setSum).catch((e) => setErr(e.message));
    else if (tab === 'list') api(`/records?type=${type}&days=14`).then(setList).catch((e) => setErr(e.message));
    else { setAlbum(null); api(`/records/album?kind=${akind}&days=7`).then(setAlbum).catch((e) => setErr(e.message)); }
  }, [tab, period, type, akind]));

  const max = Math.max(1, ...(sum?.daily ?? []).map((x: any) => x.smoked + x.kept));
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <H1>흡연 기록</H1>
        <Pressable accessibilityRole="link" onPress={() => router.push('/butts')}><Text style={st.link}>꽁초 모아 보기 ›</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="요약" on={tab === 'sum'} onPress={() => setTab('sum')} />
        <Chip label="기록" on={tab === 'list'} onPress={() => setTab('list')} />
        <Chip label="앨범" on={tab === 'album'} onPress={() => setTab('album')} />
      </View>
      <ErrorText msg={err} />
      {tab === 'sum' ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {PERIODS.map((p) => <Chip key={p.code} label={p.label} on={period === p.code} onPress={() => setPeriod(p.code)} />)}
          </View>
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
              <Pressable accessibilityRole="button" onPress={() => router.push('/weekly')} style={st.item}>
                <View style={{ flex: 1 }}>
                  <Text style={st.row}>1주 돌아보기</Text>
                  <Text style={st.small}>지난주와 비교해 피움 · 넣어 둠 · 꽁초 · 3분 더</Text>
                </View>
                <Text style={st.link}>›</Text>
              </Pressable>
            </>
          )}
        </>
      ) : tab === 'album' ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {ALBUM.map((p) => <Chip key={p.code} label={p.label} on={akind === p.code} onPress={() => setAkind(p.code)} />)}
          </View>
          {!album ? <Loading /> : album.days.length === 0 ? (
            <Card style={{ gap: 6 }}><Text style={st.row}>아직 사진이 없어요</Text><Text style={st.small}>담배를 꺼낼 때 사진을 찍으면 여기에 모여요</Text></Card>
          ) : album.days.map((d: any) => (
            <View key={d.date} style={{ gap: 8 }}>
              <Text style={st.day}>{d.date}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {d.items.map((m: any) => (
                  <View key={m.media_id} style={st.tile} accessible accessibilityLabel={`${m.label} 사진 ${m.time}`}>
                    <Text style={st.tileTime}>{m.time}</Text>
                    <Text style={st.pill}>{m.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
          <Text style={st.small}>사진은 본인만 볼 수 있어요 · 최근 7일</Text>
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
  link: { fontFamily: F.body, fontSize: 14, fontWeight: '600', color: C.strong },
  day: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong, marginTop: 6 },
  tile: { width: '32%', height: 104, borderRadius: 12, backgroundColor: '#E2D8F8', padding: 6, justifyContent: 'space-between' },
  tileTime: { alignSelf: 'flex-end', fontFamily: F.body, fontSize: 11, color: '#8D80AA' },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.85)', fontFamily: F.body, fontSize: 11, color: C.ink, overflow: 'hidden' },
});
