import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Brand } from '../components/Brand';
import { Btn, ErrorText, H1, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { setToken } from '../lib/session';
import { C, F } from '../lib/theme';

// 소셜 로그인은 각 회사에 앱 등록이 끝나면 연결한다(지금은 '곧 열려요')
const SOCIAL = [
  { key: 'kakao', label: '카카오로 시작하기', bg: '#FEE500', fg: '#191600', line: '#FEE500' },
  { key: 'naver', label: '네이버로 시작하기', bg: '#03C75A', fg: '#FFFFFF', line: '#03C75A' },
  { key: 'apple', label: 'Apple로 계속하기', bg: '#000000', fg: '#FFFFFF', line: '#000000' },
  { key: 'google', label: 'Google로 계속하기', bg: '#FFFFFF', fg: '#1F1F1F', line: '#DADCE0' },
];

/** A-01 로그인 (UX 캔버스 Login) */
export default function Login() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = async (e = email, p = pw) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await api('/auth/login', { body: { email: e, password: p }, auth: false });
      await setToken(r.access_token);
      router.replace('/');
    } catch (x: any) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Brand mark />
      <View style={{ marginTop: 28, gap: 8 }}>
        <H1>{'로그인하고\n기록을 이어가요'}</H1>
        <P muted>만 19세 이상만 이용할 수 있어요</P>
        <P muted>피우기 전 한 번 멈추는 연습부터 함께하겠습니다.</P>
      </View>
      <View style={{ flex: 1, minHeight: 24 }} />
      <View style={{ gap: 10 }}>
        {SOCIAL.map((b) => (
          <Pressable key={b.key} accessibilityRole="button" onPress={() => setNote(`${b.label.replace(/로 .*/, '')} 로그인은 곧 열려요. 지금은 이메일로 이용해 주세요.`)}
            style={[st.social, { backgroundColor: b.bg, borderColor: b.line }]}>
            <Text style={[st.socialT, { color: b.fg }]}>{b.label}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} style={[st.social, { backgroundColor: C.soft, borderColor: C.soft }]}>
          <Text style={[st.socialT, { color: C.ink }]}>이메일로 로그인</Text>
        </Pressable>
        {note ? <Text style={st.note}>{note}</Text> : null}
        {open ? (
          <View style={{ gap: 10 }}>
            <TextInput style={st.input} placeholder="이메일" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} placeholderTextColor={C.muted} />
            <TextInput style={st.input} placeholder="비밀번호" secureTextEntry value={pw} onChangeText={setPw} placeholderTextColor={C.muted} onSubmitEditing={() => go()} />
            <ErrorText msg={err} />
            <Btn title={busy ? '확인 중…' : '로그인'} onPress={() => go()} disabled={busy || !email || !pw} />
          </View>
        ) : null}
        <Pressable accessibilityRole="link" onPress={() => router.push('/signup')} style={{ alignItems: 'center', paddingVertical: 10 }}>
          <Text style={st.link}>처음이에요 · 직접 회원가입</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => go('demo@example.com', 'sum1234!')} style={{ alignItems: 'center', paddingBottom: 6 }}>
          <Text style={[st.note, { color: C.strong }]}>{busy ? '들어가는 중…' : '시연 계정으로 둘러보기'}</Text>
        </Pressable>
        {!open ? <ErrorText msg={err} /> : null}
      </View>
    </Screen>
  );
}

export const st = StyleSheet.create({
  social: { minHeight: 52, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  socialT: { fontFamily: F.body, fontSize: 15.5, fontWeight: '600' },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 16, fontFamily: F.body, fontSize: 16, color: C.ink },
  link: { fontFamily: F.body, fontSize: 14, color: C.muted, textDecorationLine: 'underline' },
  note: { fontFamily: F.body, fontSize: 13, color: C.muted, textAlign: 'center' },
});
