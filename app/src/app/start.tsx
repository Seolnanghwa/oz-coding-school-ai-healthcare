import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand } from '../components/Brand';
import { DEEP, Orb } from '../components/Orb';
import { ThreeTimes } from '../components/ThreeTimes';
import { api } from '../lib/api';
import { C, F } from '../lib/theme';
import { say, setVoiceEnabled } from '../lib/voice';

/**
 * 로그인한 사람이 앱을 열 때마다 먼저 보는 화면: 깊은 심호흡 세 번 → 끝나면 홈('지금 어떤 상황인가요?')으로.
 * 첫 설정을 마친 직후에도 여기로 온다. 건너뛸 수 있다.
 */
export default function Start() {
  const [n, setN] = useState(0);
  const [voice, setVoice] = useState(true);
  const home = () => router.replace('/(tabs)');
  // 안내 음성: '깊은 심호흡 세 번 하겠습니다' 뒤에 구슬이 들숨·날숨을 읽는다
  useEffect(() => {
    api('/me/settings').then((m) => { const on = m?.voice?.on ?? true; setVoice(on); setVoiceEnabled(on); if (on) say('s01'); }).catch(() => say('s01'));
  }, []);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F4EFFF' }}>
      <View style={st.wrap}>
        <View style={st.row}>
          <Brand mark />
          <Text style={st.small}>{Math.min(n + 1, 3)} / 3</Text>
        </View>
        <ThreeTimes style={st.h1} size={34} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Orb voice={voice} pattern={DEEP} size={150} breaths={3} onBreath={setN} onDone={home} cueIn="들이쉬세요" cueOut="내쉬세요" />
          <Text style={st.small}>심호흡 3번 · 들숨 3초 · 날숨 7초</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={home} style={{ alignItems: 'center', paddingVertical: 14 }}>
          <Text style={st.skip}>건너뛰기</Text>
        </Pressable>
        <Text style={[st.small, { textAlign: 'center' }]}>숨 한모금은 호흡과 명상을 돕는 도구이며, 진단이나 치료를 대신하지 않습니다.</Text>
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 28, paddingTop: 20, paddingBottom: 24, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h1: { fontFamily: F.title, fontWeight: '700', fontSize: 34, lineHeight: 42, letterSpacing: -0.5, color: C.ink },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  skip: { fontFamily: F.body, fontSize: 15, color: C.strong, fontWeight: '600' },
});
