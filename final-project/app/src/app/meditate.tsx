import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Orb, T33, type Pattern } from '../components/Orb';
import { Btn, Chip, H1, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { AFTER_MOOD, MODE_LABEL } from '../lib/labels';
import { C, F } from '../lib/theme';

/** 명상 재생(명상 탭에서 시작). 흡연 흐름 안의 명상은 flow 화면이 같은 Orb 를 쓴다. */
export default function Meditate() {
  const q = useLocalSearchParams<{ mode?: string; sec?: string; code?: string }>();
  const mode = q.mode ?? 'BREATHING';
  const total = Number(q.sec ?? 300);
  const [pat, setPat] = useState<Pattern>(T33);
  const [sid, setSid] = useState<number | null>(null);
  const [left, setLeft] = useState(total);
  const [breaths, setBreaths] = useState(0);
  const [done, setDone] = useState(false);
  const started = useRef(Date.now());

  useEffect(() => {
    api('/breathing-patterns').then((r) => {
      const p = r.items.find((x: any) => x.code === (mode === 'DEEP_BREATH' ? 'DEEP' : q.code ?? 'T33'));
      if (p) setPat(p);
    }).catch(() => {});
    api('/meditation-sessions', { body: { trigger_type: 'MANUAL', mode, pattern_code: q.code ?? 'T33', planned_sec: total } })
      .then((r) => setSid(r.session_id)).catch(() => {});
    const t = setInterval(() => setLeft((v) => (v <= 1 ? 0 : v - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { if (left === 0) setDone(true); }, [left]);

  const finish = async (mood?: string) => {
    if (sid) await api(`/meditation-sessions/${sid}`, { method: 'PATCH', body: { actual_sec: Math.round((Date.now() - started.current) / 1000), is_completed: true, breath_count: breaths, counting_rounds: Math.floor(breaths / 10), after_mood: mood } }).catch(() => {});
    router.back();
  };

  if (done)
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: 16 }}>
          <H1>명상을 마쳤어요</H1>
          <P muted>{MODE_LABEL[mode]} · 숨 {breaths}번</P>
          <Text style={{ fontFamily: F.body, color: C.muted }}>지금 마음은 어떤가요?</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {AFTER_MOOD.map((m) => <Chip key={m.code} label={m.label} onPress={() => finish(m.code)} />)}
          </View>
        </View>
      </Screen>
    );

  return (
    <Screen scroll={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: F.body, color: C.strong, fontWeight: '600' }}>{MODE_LABEL[mode]}</Text>
        <Text style={{ fontFamily: F.body, color: C.ink }}>남은 {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Orb pattern={pat} onBreath={setBreaths} center={mode === 'COUNTING' ? String(((breaths) % 10) + 1) : undefined} />
      </View>
      {mode === 'FREQUENCY' ? <P muted style={{ textAlign: 'center' }}>주파수 소리는 다음 업데이트에서 들려 드려요</P> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn title="마치기" kind="soft" style={{ flex: 1 }} onPress={() => setDone(true)} />
      </View>
    </Screen>
  );
}
