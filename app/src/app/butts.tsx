import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ErrorText, H1, Loading, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { C, F } from '../lib/theme';

// 남은 길이(막대 비율)와 글: 다 피움 → 거의 없음, 2/3 피움 → 1/3 남음, 1/3 피움 → 2/3 남음
const LEFT: Record<string, { w: number; label: string }> = {
  FULL: { w: 0.06, label: '남은 길이 거의 없음' },
  TWO_THIRDS: { w: 0.33, label: '남은 길이 1/3' },
  ONE_THIRD: { w: 0.66, label: '남은 길이 2/3' },
};

/** L-05 꽁초 모아 보기 (UX 캔버스 Log_Butts) */
export default function Butts() {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api('/records/butts').then(setData).catch((e) => setErr(e.message)); }, []);

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/records'))}>
        <Text style={st.back}>‹ 흡연 기록</Text>
      </Pressable>
      <H1>꽁초 모아 보기</H1>
      <P muted>날마다 남긴 길이를 나란히 봅니다</P>
      <ErrorText msg={err} />
      {!data ? <Loading /> : data.items.length === 0 ? <P>아직 꽁초 기록이 없어요</P> : (
        <View>
          {data.items.slice(0, 30).map((b: any) => {
            const l = LEFT[b.smoked_ratio] ?? LEFT.FULL;
            return (
              <Pressable key={b.event_id} style={st.row} onPress={() => router.push(`/record/${b.event_id}`)}>
                <View style={{ width: 58 }}>
                  <Text style={st.date}>{b.date.slice(5).replace('-', '/')}</Text>
                  <Text style={st.date}>{b.time}</Text>
                </View>
                <View style={st.thumb} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={st.bar}><View style={[st.fill, { width: `${l.w * 100}%` }]} /></View>
                  <Text style={st.date}>{l.label}{b.finish_type === 'STUBBED' ? ' · 중간에 껐어요' : ''}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  back: { fontFamily: F.body, fontSize: 14, color: C.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, borderTopWidth: 1, borderTopColor: C.line },
  date: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  thumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: '#E2D8F8' },
  bar: { height: 8, borderRadius: 8, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.strong },
});
