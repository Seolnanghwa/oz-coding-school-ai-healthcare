import { Image, StyleSheet, Text, View } from 'react-native';

import { C, F } from '../lib/theme';

// 앱 이름 '숨 한모금'('숨'만 굵게) + 바로 아래 작은 제목 '금연 명상 뇌과학'
const MARK = require('../../assets/images/logo-mark.png');
const FULL = require('../../assets/images/logo-full.png');

/** 로고 그림. full = 글자(Sum Hanmogeom)까지, 아니면 둥근 표시만 */
export function Logo({ size = 160, full = false }: { size?: number; full?: boolean }) {
  return <Image source={full ? FULL : MARK} style={{ width: size, height: size }} resizeMode="contain" accessibilityLabel="숨 한모금 로고" />;
}

export function Brand({ size = 21, mark = false }: { size?: number; mark?: boolean }) {
  if (mark)
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Logo size={size * 2.1} />
        <Brand size={size} />
      </View>
    );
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
