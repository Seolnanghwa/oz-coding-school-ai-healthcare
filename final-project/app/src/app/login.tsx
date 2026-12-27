import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Brand, Logo } from '../components/Brand';
import { Btn, ErrorText, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { setToken } from '../lib/session';
import { C, F } from '../lib/theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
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
      <View style={{ alignItems: 'center', gap: 6, marginTop: 8 }}>
        <Logo full size={190} />
        <Brand size={22} />
      </View>
      <P muted style={{ textAlign: 'center' }}>피우지 말라고 하지 않아요. 피우기 전에 한 번 멈추는 연습부터 함께해요.</P>
      <View style={{ gap: 10, marginTop: 10 }}>
        <TextInput style={st.input} placeholder="이메일" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} placeholderTextColor={C.muted} />
        <TextInput style={st.input} placeholder="비밀번호" secureTextEntry value={pw} onChangeText={setPw} placeholderTextColor={C.muted} onSubmitEditing={() => go()} />
        <ErrorText msg={err} />
        <Btn title={busy ? '확인 중…' : '로그인'} onPress={() => go()} disabled={busy || !email || !pw} />
        <Btn title="시연 계정으로 둘러보기" kind="soft" onPress={() => go('demo@example.com', 'sum1234!')} disabled={busy} />
        <Btn title="이메일로 가입하기" kind="ghost" onPress={() => router.push('/signup')} />
      </View>
      <Text style={st.note}>카카오 · Google 로그인은 다음 단계에서 연결돼요</Text>
    </Screen>
  );
}

export const st = StyleSheet.create({
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 16, fontFamily: F.body, fontSize: 16, color: C.ink },
  note: { fontFamily: F.body, fontSize: 12.5, color: C.muted, textAlign: 'center', marginTop: 'auto', paddingTop: 20 },
});
