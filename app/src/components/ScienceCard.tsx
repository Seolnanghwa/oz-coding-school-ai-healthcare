import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { pickScience } from '../lib/science';
import { C, F } from '../lib/theme';
import { say } from '../lib/voice';

/** 명상을 마친 뒤: '방금 숨이 한 일' 하나를 보여 주고, 모두 보기로 이어 준다 */
export function ScienceCard({ seed }: { seed: number }) {
  const s = pickScience(seed);
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/science?id=${s.id}`)} style={st.card}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={st.tag}>방금 숨이 한 일</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="소리로 듣기" hitSlop={10} onPress={() => say(s.id.toLowerCase())}><Text style={st.more}>▶ 듣기</Text></Pressable>
      </View>
      <Text style={st.title}>{s.title}</Text>
      <Text style={st.body}>{s.short}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={st.src}>{s.source}</Text>
        <Text style={st.more}>자세히 ›</Text>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.soft, borderRadius: 16, padding: 16, gap: 6 },
  tag: { fontFamily: F.body, fontSize: 12, fontWeight: '700', color: C.acc },
  title: { fontFamily: F.title, fontSize: 18, fontWeight: '700', color: C.ink, lineHeight: 25 },
  body: { fontFamily: F.body, fontSize: 14, color: C.ink, lineHeight: 21 },
  src: { fontFamily: F.body, fontSize: 11, color: C.muted, flex: 1, marginRight: 8 },
  more: { fontFamily: F.body, fontSize: 13, fontWeight: '700', color: C.acc },
});
