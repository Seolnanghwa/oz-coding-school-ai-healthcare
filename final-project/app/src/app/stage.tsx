import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Stamp } from '../components/Stamp';
import { Btn, Card, ErrorText, H1, Loading, P, Screen, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { STEP_NO } from '../lib/labels';
import { C, F } from '../lib/theme';

const STAGES = [
  { code: 'RECORD', roman: 'Ⅰ', name: '기록', range: '①–④', desc: '꺼내고 찍으며 알아차리기' },
  { code: 'DELAY', roman: 'Ⅱ', name: '지연', range: '⑤–⑨', desc: '피우기 전 심호흡하고 기다리기' },
  { code: 'MEDITATE', roman: 'Ⅲ', name: '명상 대체', range: '⑩–⑭', desc: '담배 대신 명상으로' },
  { code: 'QUIT', roman: 'Ⅳ', name: '금연 도전', range: '⑮–⑱', desc: '피우지 않는 날을 이어가기' },
];

/** P-02 나의 단계 (UX 캔버스 Stage_Map) + P-03 단계가 올랐어요 (Stage_Up) */
export default function StageMap() {
  const [s, setS] = useState<any>(null);
  const [up, setUp] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => { api('/me/stage').then(setS).catch((e) => setErr(e.message)); }, []);
  useFocusEffect(load);

  // 이전 단계로 돌아가기: 한 번 누르면 확인 문구, 한 번 더 누르면 돌아간다
  const ORDER = ['RECORD', 'DELAY', 'MEDITATE', 'QUIT'];
  const NAME: Record<string, string> = { RECORD: 'Ⅰ 기록', DELAY: 'Ⅱ 지연', MEDITATE: 'Ⅲ 명상 대체' };
  const [askBack, setAskBack] = useState(false);
  const back = async () => {
    const prev = ORDER[ORDER.indexOf(s.stage) - 1];
    if (!askBack) { setAskBack(true); return; }
    try { await api('/me/stage/back', { method: 'POST', body: { stage: prev } }); setAskBack(false); load(); } catch (e: any) { setErr(e.message); }
  };
  const ack = async () => {
    try { setUp(await api('/me/stage/ack', { method: 'POST' })); load(); } catch (e: any) { setErr(e.message); }
  };

  if (up) {
    const [roman, ...name] = up.stage_label.split(' ');
    return (
      <Screen scroll={false} bg="#F4EFFF">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <Stamp big={roman} small={name.join(' ')} />
          <H1 style={{ textAlign: 'center' }}>{`${name.join(' ')} 단계로\n올라왔어요`}</H1>
          {up.reason ? <P muted style={{ textAlign: 'center' }}>{up.reason}</P> : null}
        </View>
        <Card style={{ gap: 10 }}>
          <Text style={st.tag}>이제부터 달라지는 것</Text>
          {up.changes.map((c: string) => <Text key={c} style={st.body}>{c}</Text>)}
        </Card>
        <Btn title="확인" onPress={() => setUp(null)} />
      </Screen>
    );
  }

  if (!s) return <Screen><Loading /><ErrorText msg={err} /></Screen>;
  const cur = STAGES.findIndex((x) => x.code === s.stage);
  const pct = Math.min(100, Math.round((s.progress.done / Math.max(1, s.progress.need)) * 100));
  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/me'))} />
      <H1>나의 단계</H1>
      <P muted>다음 단계는 기록을 보고 자동으로 정해져요.</P>
      <View>
        {STAGES.map((x, i) => {
          const done = i < cur;
          const now = i === cur;
          return (
            <View key={x.code} style={st.stage}>
              <View style={{ alignItems: 'center' }}>
                <View style={[st.dot, done && st.dotDone, now && st.dotNow]}>
                  <Text style={[st.dotT, (done || now) && { color: '#fff' }]}>{done ? '✓' : x.roman}</Text>
                </View>
                {i < STAGES.length - 1 ? <View style={st.line} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 18 }}>
                <Text style={[st.name, !done && !now && { color: C.muted }]}>
                  {x.roman} {x.name}{now ? <Text style={st.now}>  지금 {STEP_NO[s.step] ?? ''}</Text> : null}
                </Text>
                <Text style={st.desc}>{x.range} · {x.desc}</Text>
              </View>
            </View>
          );
        })}
      </View>
      <Card style={{ gap: 10 }}>
        <Text style={st.tag}>{STEP_NO[s.step] ?? ''} 지금 할 일</Text>
        <Text style={st.body}>{s.todo}</Text>
        {s.stage !== 'QUIT' ? (
          <>
            <View style={st.bar}><View style={[st.fill, { width: `${pct}%` }]} /></View>
            <Text style={st.desc}>다음 단계까지 {s.progress.done}번 / {s.progress.need}번</Text>
          </>
        ) : null}
      </Card>
      {s.ready_to_move_up ? <Btn title="다음 단계로 올라가기" onPress={ack} /> : null}
      {s.stage === 'QUIT' ? <Btn title="금연 도전 보기" kind="soft" onPress={() => router.push('/challenge')} /> : null}
      {s.stage !== 'RECORD' ? (
        <Btn
          title={askBack ? `한 번 더 누르면 ${NAME[ORDER[ORDER.indexOf(s.stage) - 1]]}(으)로 돌아가요` : '이전 단계로 돌아가기'}
          kind="soft"
          onPress={back}
        />
      ) : null}
      <ErrorText msg={err} />
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={st.desc}>돌아보기 주기</Text>
        <Text style={st.desc}>매일 → 3~4일 → 1주 → 2주 → 1달</Text>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  stage: { flexDirection: 'row', gap: 14 },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: '#CFC6E3', backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: C.strong, borderColor: C.strong },
  dotNow: { backgroundColor: C.acc, borderColor: C.acc },
  dotT: { fontFamily: F.title, fontSize: 14, color: C.muted, fontWeight: '700' },
  line: { width: 2, flex: 1, minHeight: 16, backgroundColor: C.line, marginVertical: 2 },
  name: { fontFamily: F.title, fontSize: 18, fontWeight: '700', color: C.ink },
  now: { fontFamily: F.body, fontSize: 12.5, color: C.strong, fontWeight: '600' },
  desc: { fontFamily: F.body, fontSize: 12.5, color: C.muted, marginTop: 2 },
  tag: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 23, color: C.ink },
  bar: { height: 8, borderRadius: 8, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.strong },
});
