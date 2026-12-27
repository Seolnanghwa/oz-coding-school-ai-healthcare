import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Btn, Chip, ErrorText, H1, H2, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { C, F } from '../lib/theme';

const TIMES = [
  { code: 'MORNING', label: '아침' }, { code: 'AFTER_MEAL', label: '식사 뒤' }, { code: 'BREAK', label: '쉬는 시간' },
  { code: 'DRINKING', label: '술자리' }, { code: 'DRIVING', label: '운전 중' }, { code: 'BEFORE_SLEEP', label: '잠들기 전' },
];
const INTENTS = [{ code: 'KNOW', label: '알아만 보기' }, { code: 'REDUCE', label: '줄이기' }, { code: 'QUIT', label: '끊기' }];

export default function Setup() {
  const [avg, setAvg] = useState(10);
  const [times, setTimes] = useState<string[]>(['AFTER_MEAL', 'BREAK']);
  const [intent, setIntent] = useState('REDUCE');
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    try {
      await api('/me/habit', { method: 'PUT', body: { daily_avg: avg, product_type: 'CIGARETTE', usual_times: times, intent } });
      router.replace('/(tabs)');
    } catch (x: any) {
      setErr(x.message);
    }
  };

  return (
    <Screen>
      <Text style={{ fontFamily: F.body, color: C.muted }}>첫 설정</Text>
      <H1>평소 흡연 습관을{'\n'}알려 주세요</H1>
      <H2>하루 평균</H2>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Btn title="−" kind="soft" onPress={() => setAvg(Math.max(0, avg - 1))} style={{ width: 54 }} />
        <Text style={{ fontFamily: F.title, fontSize: 32, color: C.ink }}>{avg}개비</Text>
        <Btn title="+" kind="soft" onPress={() => setAvg(avg + 1)} style={{ width: 54 }} />
      </View>
      <H2>주로 피우는 때</H2>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TIMES.map((t) => (
          <Chip key={t.code} label={t.label} on={times.includes(t.code)} onPress={() => setTimes(times.includes(t.code) ? times.filter((x) => x !== t.code) : [...times, t.code])} />
        ))}
      </View>
      <H2>지금 마음</H2>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {INTENTS.map((t) => <Chip key={t.code} label={t.label} on={intent === t.code} onPress={() => setIntent(t.code)} />)}
      </View>
      <P muted>기본 명상은 호흡 명상 5분 · 3·3으로 시작해요. 명상 탭에서 바꿀 수 있어요.</P>
      <ErrorText msg={err} />
      <Btn title="시작하기" onPress={save} />
    </Screen>
  );
}
