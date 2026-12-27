import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { C, F } from '../lib/theme';
import { Btn } from './ui';

/** P-06 연결 끊김 (UX 캔버스 Offline) */
export function Offline({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={st.wrap}>
      <Text style={{ fontSize: 34 }}>📡</Text>
      <Text style={st.h}>인터넷 연결이 끊겼어요</Text>
      <Text style={st.b}>기록은 안전하게 이 기기에 먼저 남겼어요{'\n'}연결되면 내 계정으로 저절로 올려요.</Text>
      <Btn title="다시 연결해 보기" onPress={onRetry} style={{ alignSelf: 'stretch' }} />
      <Btn title="홈으로" kind="ghost" onPress={() => router.replace('/(tabs)')} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 40 },
  h: { fontFamily: F.title, fontSize: 24, fontWeight: '700', color: C.ink },
  b: { fontFamily: F.body, fontSize: 15, lineHeight: 23, color: C.muted, textAlign: 'center' },
});
