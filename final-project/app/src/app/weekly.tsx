import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Btn, ErrorText, H1, Loading, Screen } from '../components/ui';
import { api } from '../lib/api';
import { C, F } from '../lib/theme';

const leftLabel = (v: number | null | undefined) =>
  v == null ? '-' : v >= 0.6 ? '2/3' : v >= 0.4 ? '절반' : v >= 0.2 ? '1/3' : '거의 없음';

function Row({ k, prev, now, good }: { k: string; prev: number; now: number; good: 'up' | 'down' }) {
  const d = now - prev;
  const isGood = (d > 0 && good === 'up') || (d < 0 && good === 'down');
  return (
    <View style={st.row}>
      <Text style={st.k}>{k}</Text>
      <Text style={st.v}>{prev} → <Text style={st.big}>{now}</Text>{'  '}
        <Text style={[st.d, { color: d === 0 ? C.muted : isGood ? C.strong : C.bad }]}>{d === 0 ? '–' : `${d > 0 ? '▲' : '▼'}${Math.abs(d)}`}</Text>
      </Text>
    </View>
  );
}

/** L-06 1주 돌아보기 (UX 캔버스 Feedback_Week). 집계만 보여 준다 */
export default function Weekly() {
  const [w, setW] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api('/records/weekly-review').then(setW).catch((e) => setErr(e.message)); }, []);

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/records'))}>
        <Text style={st.back}>‹ 흡연 기록</Text>
      </Pressable>
      <Text style={st.tag}>1주 돌아보기</Text>
      <H1>{'지난 1주를\n돌아볼게요.'}</H1>
      <ErrorText msg={err} />
      {!w ? <Loading /> : (
        <>
          <View>
            <Row k="피움" prev={w.smoked.prev} now={w.smoked.now} good="down" />
            <Row k="넣어 둠" prev={w.kept.prev} now={w.kept.now} good="up" />
            <Row k="심호흡 뒤 3분 더" prev={w.extend_count.prev} now={w.extend_count.now} good="up" />
            <Row k="명상(분)" prev={w.meditation_min.prev} now={w.meditation_min.now} good="up" />
            <View style={st.row}>
              <Text style={st.k}>꽁초 남긴 길이(평균)</Text>
              <Text style={st.big}>{leftLabel(w.butt_left_avg)}</Text>
            </View>
          </View>
          <View style={st.box}>
            <Text style={st.boxK}>자주 피운 때</Text>
            <Text style={st.v}>{w.top_hours.length ? w.top_hours.map((h: number) => `${h}시`).join(' · ') : '아직 기록이 적어요'}</Text>
            {w.alert_suggested ? <Text style={st.note}>이 시간 10분 전에 미리 숨 고르기를 해 보세요.</Text> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn title="기록 자세히" kind="soft" style={{ flex: 1 }} onPress={() => router.replace('/(tabs)/records')} />
            <Btn title="명상하러 가기" style={{ flex: 1 }} onPress={() => router.replace('/(tabs)/meditation')} />
          </View>
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  back: { fontFamily: F.body, fontSize: 14, color: C.muted },
  tag: { fontFamily: F.body, fontSize: 12.5, fontWeight: '600', color: C.strong },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 46, borderTopWidth: 1, borderTopColor: C.line },
  k: { fontFamily: F.body, fontSize: 15, color: C.ink },
  v: { fontFamily: F.body, fontSize: 14, color: C.muted },
  big: { fontFamily: F.title, fontSize: 20, fontWeight: '700', color: C.ink },
  d: { fontFamily: F.body, fontSize: 12.5, fontWeight: '700' },
  box: { padding: 16, borderRadius: 18, backgroundColor: C.soft, gap: 8 },
  boxK: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong },
  note: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
});
