import { StyleSheet, Text, View } from 'react-native';

import { F } from '../lib/theme';

const SEAL = '#7A3CB8';

export function Stamp({ text }: { text: string }) {
  const [a, b] = text.split(' ').length > 2 ? [text.split(' ').slice(0, 2).join(' '), text.split(' ').slice(2).join(' ')] : [text, ''];
  return (
    <View style={st.outer}>
      <View style={st.inner}>
        <Text style={st.small}>숨 한모금</Text>
        <Text style={st.big}>{a}</Text>
        {b ? <Text style={st.big}>{b}</Text> : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  outer: { width: 170, height: 170, borderRadius: 85, borderWidth: 5, borderColor: SEAL, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], alignSelf: 'center' },
  inner: { width: 146, height: 146, borderRadius: 73, borderWidth: 1.5, borderColor: SEAL, alignItems: 'center', justifyContent: 'center' },
  small: { fontFamily: F.body, fontSize: 12, color: SEAL, marginBottom: 4 },
  big: { fontFamily: F.title, fontSize: 24, fontWeight: '700', color: SEAL, lineHeight: 30 },
});
