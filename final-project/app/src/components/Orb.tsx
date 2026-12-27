import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { C, F } from '../lib/theme';

export type Pattern = { inhale_ms: number; hold_top_ms: number; exhale_ms: number; hold_bottom_ms: number; label?: string };
export const DEEP: Pattern = { inhale_ms: 2500, hold_top_ms: 1000, exhale_ms: 5000, hold_bottom_ms: 1500 };
export const T33: Pattern = { inhale_ms: 2500, hold_top_ms: 500, exhale_ms: 2500, hold_bottom_ms: 500 };

/** 호흡 원: 들숨에 커지고, 멈춤에는 크기 그대로, 날숨에 작아진다. breaths 번 하면 onDone. */
export function Orb({ pattern, breaths, onBreath, onDone, size = 240, cueIn = '들이마십니다', cueOut = '내쉽니다', center }: {
  pattern: Pattern; breaths?: number; onBreath?: (n: number) => void; onDone?: () => void; size?: number;
  cueIn?: string; cueOut?: string; center?: string;
}) {
  const scale = useRef(new Animated.Value(0.5)).current;
  const [phase, setPhase] = useState<'in' | 'top' | 'out' | 'bottom'>('in');
  const count = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const run = () => {
      if (!alive.current) return;
      setPhase('in');
      Animated.sequence([
        Animated.timing(scale, { toValue: 1, duration: pattern.inhale_ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.delay(pattern.hold_top_ms),
      ]).start(({ finished }) => {
        if (!finished || !alive.current) return;
        setPhase('out');
        Animated.sequence([
          Animated.timing(scale, { toValue: 0.5, duration: pattern.exhale_ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.delay(pattern.hold_bottom_ms),
        ]).start(({ finished: f2 }) => {
          if (!f2 || !alive.current) return;
          count.current += 1;
          onBreath?.(count.current);
          if (breaths && count.current >= breaths) onDone?.();
          else run();
        });
      });
    };
    run();
    return () => {
      alive.current = false;
      scale.stopAnimation();
    };
  }, [pattern]);

  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View style={[st.ring, { width: size, height: size, borderRadius: size / 2 }]} />
        <Animated.View style={[st.orb, { width: size, height: size, borderRadius: size / 2, transform: [{ scale }] }]} />
        {center ? <Text style={st.center}>{center}</Text> : null}
      </View>
      <Text style={st.cue}>{phase === 'in' ? cueIn : cueOut}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1, borderColor: C.line },
  orb: { position: 'absolute', backgroundColor: '#A48BF0', opacity: 0.9, shadowColor: C.acc, shadowOpacity: 0.35, shadowRadius: 30 },
  center: { fontFamily: F.title, fontSize: 64, color: '#2A2238', opacity: 0.75 },
  cue: { fontFamily: F.title, fontSize: 24, fontWeight: '700', color: C.ink },
});
