import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View, type TextStyle } from 'react-native';

import { C } from '../lib/theme';

/**
 * 시작 화면 제목 "깊은 심호흡 / 세 번 하겠습니다."
 * '세 번'은 보라색으로 크게, 화면을 열면 앞으로 크게 튀어나왔다가 제자리로 돌아온다.
 */
export function ThreeTimes({ style, size }: { style: TextStyle; size: number }) {
  const scale = useState(() => new Animated.Value(0.5))[0];
  const op = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.sequence([
      Animated.delay(350),
      Animated.parallel([
        Animated.timing(op, { toValue: 1, duration: 260, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1.7, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }),
    ]).start();
  }, []);
  const big = Math.round(size * 1.45);
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="깊은 심호흡 세 번 하겠습니다.">
      <Text style={style}>깊은 심호흡</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <Animated.Text style={[style, { fontSize: big, lineHeight: big * 1.15, color: C.acc, opacity: op, transform: [{ scale }] }]}>세 번</Animated.Text>
        <Text style={[style, { marginBottom: Math.round((big - size) * 0.12) }]}> 하겠습니다.</Text>
      </View>
    </View>
  );
}
