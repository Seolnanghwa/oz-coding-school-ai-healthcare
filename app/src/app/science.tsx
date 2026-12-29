import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Btn, H1, P, Screen, TopBar } from '../components/ui';
import { SCIENCE, SCIENCE_INTRO } from '../lib/science';
import { C, F } from '../lib/theme';
import { say, stopVoice } from '../lib/voice';

/** 숨이 몸과 뇌에 하는 일 — 호흡 명상의 원리 모아 보기 */
export default function ScienceScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  useEffect(() => () => stopVoice(), []);
  const list = id ? [...SCIENCE.filter((s) => s.id === id), ...SCIENCE.filter((s) => s.id !== id)] : SCIENCE;
  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
      <H1>{'숨이 몸과 뇌에\n하는 일'}</H1>
      <P muted>{SCIENCE_INTRO}</P>
      <Pressable accessibilityRole="button" onPress={() => say('k00')}><Text style={st.play}>▶ 듣기</Text></Pressable>
      {list.map((s, i) => (
        <View key={s.id} style={[st.item, i === 0 && id ? st.first : null]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={st.num}>{String(SCIENCE.indexOf(s) + 1).padStart(2, '0')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="소리로 듣기" hitSlop={10} onPress={() => say(s.id.toLowerCase())}><Text style={st.play}>▶ 듣기</Text></Pressable>
          </View>
          <Text style={st.title}>{s.title}</Text>
          <Text style={st.body}>{s.body}</Text>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(s.url)}><Text style={st.src}>근거 · {s.source} ›</Text></Pressable>
        </View>
      ))}
      <Text style={st.note}>여기 적은 내용은 연구로 알려진 경향이며, 사람마다 느끼는 정도는 다를 수 있습니다.</Text>
      <Btn title="돌아가기" kind="soft" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
    </Screen>
  );
}

const st = StyleSheet.create({
  item: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 16, gap: 6 },
  first: { borderColor: C.acc, borderWidth: 1.5 },
  num: { fontFamily: F.body, fontSize: 12, fontWeight: '700', color: C.acc },
  title: { fontFamily: F.title, fontSize: 18, fontWeight: '700', color: C.ink, lineHeight: 25 },
  body: { fontFamily: F.body, fontSize: 14, color: C.ink, lineHeight: 22 },
  src: { fontFamily: F.body, fontSize: 12, color: C.muted, textDecorationLine: 'underline' },
  play: { fontFamily: F.body, fontSize: 13, fontWeight: '700', color: C.acc },
  note: { fontFamily: F.body, fontSize: 12, color: C.muted, lineHeight: 18 },
});
