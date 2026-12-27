import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Btn, ErrorText, H1, Label, Screen, TopBar } from '../components/ui';
import { getDraft, setDraft } from '../lib/draft';
import { C, F } from '../lib/theme';

const THIS_YEAR = new Date().getFullYear();

/** A-02 이메일 가입 1/2 (UX 캔버스 Signup). '다음'은 A-03 약관 동의로 */
export default function Signup() {
  const d = getDraft();
  const [f, setF] = useState({ email: d?.email ?? '', password: d?.password ?? '', confirm: d?.password ?? '', nickname: d?.nickname ?? '', birth_year: d?.birth_year ?? '' });
  const [err, setErr] = useState<string | null>(null);

  const next = () => {
    const y = Number(f.birth_year);
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('이메일 주소를 확인해 주세요');
    if (f.password.length < 8) return setErr('비밀번호는 8자 이상이에요');
    if (f.password !== f.confirm) return setErr('비밀번호가 서로 달라요');
    if (!f.nickname.trim()) return setErr('닉네임을 적어 주세요');
    if (!y || y < 1900 || THIS_YEAR - y < 19) return setErr('만 19세 이상만 가입할 수 있어요');
    setDraft({ email: f.email.trim(), password: f.password, nickname: f.nickname.trim(), birth_year: f.birth_year });
    router.push('/agree');
  };

  const field = (k: keyof typeof f, label: string, ph: string, extra: object = {}) => (
    <View>
      <Label>{label}</Label>
      <TextInput style={st.input} placeholder={ph} value={f[k]} onChangeText={(v) => { setErr(null); setF({ ...f, [k]: v }); }} placeholderTextColor="#A79FBA" {...extra} />
    </View>
  );

  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))} right="1 / 2" />
      <H1>회원가입</H1>
      <View style={{ gap: 6 }}>
        {field('email', '이메일', 'sum@example.com', { autoCapitalize: 'none', keyboardType: 'email-address' })}
        {field('password', '비밀번호 (8자 이상)', '••••••••', { secureTextEntry: true })}
        {field('confirm', '비밀번호 확인', '••••••••', { secureTextEntry: true })}
        {field('nickname', '닉네임', '숨고르기')}
        {field('birth_year', '출생연도', '1985', { keyboardType: 'number-pad', maxLength: 4 })}
        <Text style={st.hint}>만 19세 이상만 가입할 수 있어요</Text>
      </View>
      <ErrorText msg={err} />
      <View style={{ flex: 1 }} />
      <Btn title="다음" onPress={next} disabled={!f.email || !f.password || !f.confirm || !f.nickname || !f.birth_year} />
    </Screen>
  );
}

const st = StyleSheet.create({
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontFamily: F.body, fontSize: 15.5, color: C.ink, marginTop: 6 },
  hint: { fontFamily: F.body, fontSize: 12.5, color: C.muted, marginTop: 4 },
});
