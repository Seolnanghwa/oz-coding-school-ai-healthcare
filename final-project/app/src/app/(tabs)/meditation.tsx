import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Btn, ErrorText, H1, Loading, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { MODE_LABEL } from '../../lib/labels';
import { C, F } from '../../lib/theme';

const CARDS = [
  { mode: 'DEEP_BREATH', title: '심호흡', desc: '깊게 들이쉬고 길게 내쉬기' },
  { mode: 'BREATHING', title: '호흡 명상', desc: '숨의 흐름을 따라가기' },
  { mode: 'COUNTING', title: '호흡세기 명상', desc: '숨마다 하나에서 열까지' },
  { mode: 'FREQUENCY', title: '주파수 명상', desc: '소리에 머물기 · 🎧 이어폰 필요' },
];

/** M-01 명상 홈 (UX 캔버스 Med_Home) */
export default function Meditation() {
  const [home, setHome] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useFocusEffect(useCallback(() => {
    api('/meditation/home').then(setHome).catch((e) => setErr(e.message));
  }, []));

  if (!home) return <Screen><Loading /><ErrorText msg={err} /></Screen>;
  const d = home.default;
  return (
    <Screen>
      <View style={st.head}>
        <H1>명상</H1>
        <Text style={st.small}>이번 주 {home.week?.count ?? 0}회 · {home.week?.min ?? 0}분</Text>
      </View>
      <View style={st.main}>
        <Text style={st.tag}>내 기본 명상</Text>
        <Text style={st.mainT}>{MODE_LABEL[d.mode] ?? '호흡 명상'} · {Math.round(d.duration_sec / 60)}분</Text>
        <Text style={st.small}>{d.inhale_sec ? `들숨 ${d.inhale_sec}초 · 날숨 ${d.exhale_sec}초 · ` : ''}{d.bgm_title ?? '배경음악 없음'} · 안내 음성 {d.voice_on === false ? '끔' : '켬'}</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
          <Btn title="바로 시작" style={{ flex: 1 }} onPress={() => router.push(`/meditate?mode=${d.mode}&sec=${d.duration_sec}&code=${d.pattern_code}`)} />
          <Btn title="바꾸기" kind="soft" style={{ flex: 1 }} onPress={() => router.push(`/med-setup?mode=${d.mode}`)} />
        </View>
      </View>
      <View style={st.grid}>
        {CARDS.map((c) => (
          <Pressable key={c.mode} accessibilityRole="button" onPress={() => router.push(`/med-setup?mode=${c.mode}`)} style={({ pressed }) => [st.card, pressed && { opacity: 0.9 }]}>
            <Text style={st.cardT}>{c.title}</Text>
            <Text style={st.small}>{c.desc}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={() => setOpen(!open)} style={st.row}>
        <Text style={st.body}>지난 명상 보기</Text>
        <Text style={st.arrow}>{open ? '⌄' : '›'}</Text>
      </Pressable>
      {open ? (home.recent.length ? home.recent.map((r: any) => (
        <View key={r.session_id} style={st.item}>
          <Text style={st.body}>{MODE_LABEL[r.mode]} · {Math.max(1, Math.round((r.sec ?? 0) / 60))}분</Text>
          <Text style={st.small}>{r.at.slice(5, 10).replace('-', '/')}</Text>
        </View>
      )) : <Text style={st.small}>아직 마친 명상이 없어요</Text>) : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  tag: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong },
  main: { borderRadius: 20, backgroundColor: '#EFE9FB', padding: 18, gap: 6 },
  mainT: { fontFamily: F.title, fontSize: 22, fontWeight: '700', color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48.5%', minHeight: 100, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 16, justifyContent: 'flex-end', gap: 4 },
  cardT: { fontFamily: F.body, fontSize: 16, fontWeight: '700', color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  body: { fontFamily: F.body, fontSize: 15, color: C.ink },
  arrow: { fontSize: 20, color: C.muted },
  item: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
});
