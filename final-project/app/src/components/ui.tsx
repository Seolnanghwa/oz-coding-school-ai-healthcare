import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, F } from '../lib/theme';

export function Screen({ children, scroll = true, pad = true, bg }: { children: ReactNode; scroll?: boolean; pad?: boolean; bg?: string }) {
  const inner = <View style={[s.inner, pad && { padding: 22 }]}>{children}</View>;
  return (
    <SafeAreaView style={[s.safe, bg ? { backgroundColor: bg } : null]} edges={['top']}>
      {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }}>{inner}</ScrollView> : inner}
    </SafeAreaView>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: any }) {
  return <Text style={[s.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: ReactNode; style?: any }) {
  return <Text style={[s.h2, style]}>{children}</Text>;
}
export function P({ children, style, muted }: { children: ReactNode; style?: any; muted?: boolean }) {
  return <Text style={[s.p, muted && { color: C.muted }, style]}>{children}</Text>;
}

export function Btn({ title, onPress, kind = 'primary', disabled, style }: {
  title: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'soft'; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={({ pressed }) => [s.btn, kind === 'ghost' && s.ghost, kind === 'soft' && s.soft, disabled && { opacity: 0.45 }, pressed && { opacity: 0.85 }, style]}>
      <Text style={[s.btnText, kind !== 'primary' && { color: kind === 'soft' ? C.strong : C.muted }]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.9 }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[s.card, style]}>{children}</View>;
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: C.onAcc }]}>{label}</Text>
    </Pressable>
  );
}

export function Loading() {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={C.acc} />
    </View>
  );
}

export function ErrorText({ msg }: { msg?: string | null }) {
  if (!msg) return null;
  return <Text style={{ color: C.bad, fontFamily: F.body, fontSize: 14 }}>{msg}</Text>;
}

export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  inner: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', gap: 14 },
  h1: { fontFamily: F.title, fontWeight: '700', fontSize: 30, lineHeight: 40, color: C.ink },
  h2: { fontFamily: F.title, fontWeight: '700', fontSize: 20, color: C.ink },
  p: { fontFamily: F.body, fontSize: 15, lineHeight: 23, color: C.ink },
  btn: { minHeight: 54, borderRadius: 16, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  ghost: { backgroundColor: 'transparent' },
  soft: { backgroundColor: C.soft },
  btnText: { fontFamily: F.body, fontSize: 17, fontWeight: '600', color: C.onAcc },
  card: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 18, padding: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: C.soft },
  chipOn: { backgroundColor: C.acc },
  chipText: { fontFamily: F.body, fontSize: 14, color: C.strong, fontWeight: '500' },
});
