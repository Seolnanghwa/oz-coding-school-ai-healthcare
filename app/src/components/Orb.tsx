import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { C, F } from '../lib/theme';
import { BACK, FRONT, SPARK } from './planetSvg';
import { sayCount, sayText, sayTextAfter, stopVoice } from '../lib/voice';

export type Pattern = { inhale_ms: number; hold_top_ms: number; exhale_ms: number; hold_bottom_ms: number; label?: string };
export const DEEP: Pattern = { inhale_ms: 2500, hold_top_ms: 1000, exhale_ms: 5000, hold_bottom_ms: 1500 };
export const T33: Pattern = { inhale_ms: 2500, hold_top_ms: 500, exhale_ms: 2500, hold_bottom_ms: 500 };

/** 호흡 명상 · 호흡세기 명상의 첫 숨 말: 시작할 때 한 번만 */
export const MED_CUE_FIRST: [string, string] = ['들이마시고', '내어쉽니다'];
/** 둘째 숨부터 네 숨마다 되풀이하는 들숨·날숨 말 */
export const MED_CUES: [string, string][] = [['들이쉽니다', '내쉽니다'], ['들이쉬고', '내쉽니다'], ['들이쉬고', '내쉬고'], ['들이쉽니다', '내쉬고']];

/** 호흡세기 숫자: 1~10, 다음 1~9 뒤 20, 1~9 뒤 30 … (10의 배수만 그대로, 나머지는 끝자리). 숫자는 내쉴 때 올라간다 */
export const countLabel = (n: number) => String(n % 10 === 0 ? n : n % 10);

const GLOW = '<svg viewBox="0 0 340 300"><defs><radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgb(165,140,245)" stop-opacity=".35"/><stop offset=".68" stop-color="rgb(165,140,245)" stop-opacity="0"/></radialGradient></defs><circle cx="170" cy="150" r="130" fill="url(#g)"/></svg>';
const SPHERE = '<svg viewBox="0 0 150 150"><defs><radialGradient id="s" cx="42%" cy="38%" r="62%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".24" stop-color="#ECE3FF"/><stop offset=".6" stop-color="#A88BF0"/><stop offset="1" stop-color="#6A4AD4"/></radialGradient><radialGradient id="h" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFFFF5" stop-opacity=".9"/><stop offset=".7" stop-color="#FFFFF5" stop-opacity="0"/></radialGradient></defs><circle cx="75" cy="75" r="75" fill="url(#s)"/><circle cx="75" cy="75" r="30" fill="url(#h)"/></svg>';

/** UX 캔버스의 '고리 달린 숨 원' (뒤 고리 · 빛나는 구 · 돌아가는 반짝이 · 앞 고리). size = 구의 지름 */
export function Planet({ size = 150, scale }: { size?: number; scale: Animated.Value }) {
  const spin = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 40000, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, []);
  const k = size / 150;
  const W = 340 * k;
  const H = 300 * k;
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ width: W, height: H, transform: [{ scale }] }}>
      <SvgXml xml={GLOW} width={W} height={H} style={StyleSheet.absoluteFill} />
      <SvgXml xml={BACK} width={W} height={H} style={StyleSheet.absoluteFill} />
      <View style={[st.sphere, { left: 95 * k, top: 75 * k, width: size, height: size, borderRadius: size / 2 }]}>
        <SvgXml xml={SPHERE} width={size} height={size} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: rot }] }]}>
          <SvgXml xml={SPARK} width={size} height={size} />
        </Animated.View>
      </View>
      <SvgXml xml={FRONT} width={W} height={H} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/**
 * 호흡 원: 들숨에 커지고, 멈춤에는 크기 그대로, 날숨에 작아진다. breaths 번 하면 onDone.
 * cues가 있으면 숨마다 차례로 바꿔 보여 준다(세 숨마다 되풀이).
 */
export function Orb({ pattern, breaths, onBreath, onDone, size = 160, cueIn = '들이쉬세요', cueOut = '내쉬세요', cues, cueFirst, center, count: counting, cueSize = 24, startAt = 0, onPhase, voice = false }: {
  pattern: Pattern; breaths?: number; onBreath?: (n: number) => void; onDone?: () => void; size?: number;
  cueIn?: string; cueOut?: string; cues?: [string, string][]; cueFirst?: [string, string]; center?: string; count?: boolean; cueSize?: number; startAt?: number; onPhase?: (p: 'in' | 'out') => void; voice?: boolean;
}) {
  const scale = useState(() => new Animated.Value(0.6))[0];
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const [n, setN] = useState(startAt);
  const count = useRef(startAt); // 잠시 멈췄다 이어 할 때 센 숨을 이어 간다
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
          Animated.timing(scale, { toValue: 0.6, duration: pattern.exhale_ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.delay(pattern.hold_bottom_ms),
        ]).start(({ finished: f2 }) => {
          if (!f2 || !alive.current) return;
          count.current += 1;
          setN(count.current);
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

  useEffect(() => { onPhase?.(phase); }, [phase]);
  const pair = cueFirst && n === 0 ? cueFirst : cues?.length ? cues[(n - (cueFirst ? 1 : 0)) % cues.length] : [cueIn, cueOut];
  // 호흡세기: 내쉬기 시작할 때 다음 숫자로 올라가고, 들이쉬는 동안은 앞 숫자를 그대로 둔다
  const label = counting ? (phase === 'out' ? countLabel(n + 1) : n > 0 ? countLabel(n) : '') : center;
  // 안내 음성: 들숨·날숨이 바뀔 때 화면 문구를 읽는다. 호흡세기는 날숨에 숫자를 읽는다
  const spokenPhase = useRef<string | null>(null);
  useEffect(() => {
    if (!voice) return;
    // 숨 하나가 끝나 숫자만 바뀌는 순간(마지막 숨 뒤 등)에는 같은 말을 다시 읽지 않는다
    if (spokenPhase.current === phase) return;
    // 구슬이 처음 나타날 때는 앞 화면의 말을 끊고 바로 읽는다.
    // 그다음부터는 앞 안내가 아직 나오고 있으면 끊지 않고 끝난 뒤 이어서 읽는다
    const first = spokenPhase.current === null;
    spokenPhase.current = phase;
    if (counting && phase === 'out') sayCount(n + 1, true);
    else { const t = phase === 'in' ? pair[0] : pair[1]; if (t) (first ? sayText : sayTextAfter)(t); }
  }, [phase, n, voice]);
  useEffect(() => () => stopVoice(), []);
  const k = size / 150;
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <View style={{ width: 340 * k, height: 300 * k, alignItems: 'center', justifyContent: 'center' }}>
        <Planet size={size} scale={scale} />
        {label ? <Text style={[st.center, { fontSize: 64 * k }]}>{label}</Text> : null}
      </View>
      {pair[0] || pair[1] ? <Text style={[st.cue, { fontSize: cueSize, lineHeight: cueSize * 1.35 }]}>{phase === 'in' ? pair[0] : pair[1]}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  sphere: { position: 'absolute', overflow: 'hidden', shadowColor: '#8C6EEB', shadowOpacity: 0.45, shadowRadius: 30, shadowOffset: { width: 0, height: 0 } },
  center: { position: 'absolute', fontFamily: F.title, fontWeight: '700', color: '#2A2238', opacity: 0.7 },
  cue: { fontFamily: F.title, fontWeight: '700', color: C.ink, textAlign: 'center' },
});
