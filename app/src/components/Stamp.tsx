import { Image, StyleSheet, Text, View } from 'react-native';

import { F } from '../lib/theme';

const SEAL = '#7A3CB8';
const KIDS = require('../../assets/images/stamp-kids.png');

/**
 * 보라색 도장 (UX 캔버스 Flow14 · Flow15 · Stage_Up 그대로).
 * 바깥 굵은 원 + 안쪽 가는 원, 위에 '숨 한모금', 가운데 큰 글씨 두 줄, 아이 그림을 연하게 깐다.
 */
export function Stamp({ big, small }: { big: string; small: string }) {
  return (
    <View style={st.outer} accessible accessibilityLabel={`숨 한모금 도장, ${big} ${small}`}>
      <View style={st.inner}>
        <Image source={KIDS} style={st.kids} resizeMode="contain" />
        <Text style={st.brand}>숨 한모금</Text>
        <Text style={st.big}>{big}</Text>
        <Text style={st.small}>{small}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  outer: {
    width: 168, height: 168, borderRadius: 84, borderWidth: 5, borderColor: SEAL, alignItems: 'center', justifyContent: 'center',
    transform: [{ rotate: '-10deg' }], opacity: 0.92, alignSelf: 'center',
  },
  inner: {
    width: 140, height: 140, borderRadius: 70, borderWidth: 1.5, borderColor: SEAL, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  kids: { position: 'absolute', left: 10, top: 42, width: 120, height: 65, opacity: 0.2 },
  brand: { fontFamily: F.title, fontWeight: '700', fontSize: 13, letterSpacing: 1, color: SEAL },
  big: { fontFamily: F.title, fontWeight: '700', fontSize: 30, lineHeight: 34, color: SEAL, marginTop: 4 },
  small: { fontFamily: F.title, fontWeight: '700', fontSize: 22, lineHeight: 26, color: SEAL },
});
