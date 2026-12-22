import { StyleSheet, Text, View } from 'react-native';

import { C, F } from '../lib/theme';

// 앱 이름 '숨 한모금'('숨'만 굵게) + 바로 아래 작은 제목 '금연 명상 뇌과학'
export function Brand({ size = 21 }: { size?: number }) {
  return (
    <View accessibilityRole="header" accessibilityLabel="숨 한모금, 금연 명상 뇌과학">
      <Text style={[styles.name, { fontSize: size }]}>
        <Text style={styles.bold}>숨</Text> 한모금.
      </Text>
      <Text style={[styles.sub, { fontSize: size >= 24 ? 12 : 11 }]}>금연 명상 뇌과학</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: F.title, color: C.ink, fontWeight: '400' },
  bold: { fontWeight: '700' },
  sub: { fontFamily: F.body, color: C.muted, fontWeight: '500', letterSpacing: 1.5, marginTop: 3 },
});
