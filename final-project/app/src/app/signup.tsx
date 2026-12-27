import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Btn, ErrorText, H1, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { setToken } from '../lib/session';
import { C, F } from '../lib/theme';
import { st } from './login';

const ITEMS = [
  { type: 'AGE_19', label: '만 19세 이상이에요', req: true },
  { type: 'TERMS', label: '서비스 이용약관', req: true },
  { type: 'PRIVACY', label: '개인정보 수집·이용', req: true },
  { type: 'MEDIA_STORAGE', label: '사진·영상 저장', req: true },
  { type: 'NOTIFICATION', label: '알림 받기 (선택)', req: false },
];

export default function Signup() {
  const [f, setF] = useState({ email: '', password: '', nickname: '', birth_year: '' });
  const [agree, setAgree] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reqOk = ITEMS.filter((i) => i.req).every((i) => agree[i.type]);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await api('/auth/signup', { body: { ...f, birth_year: Number(f.birth_year) }, auth: false });
      await setToken(r.access_token);
      await api('/me/consents', { body: { items: ITEMS.map((i) => ({ type: i.type, agreed: !!agree[i.type] })) } });
      router.replace('/setup');
    } catch (x: any) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <H1>가입하기</H1>
      <P muted>이메일로 가입해요. 만 19세 이상만 쓸 수 있어요.</P>
      <View style={{ gap: 10 }}>
        <TextInput style={st.input} placeholder="이메일" autoCapitalize="none" value={f.email} onChangeText={(v) => setF({ ...f, email: v })} placeholderTextColor={C.muted} />
        <TextInput style={st.input} placeholder="비밀번호 (8자 이상)" secureTextEntry value={f.password} onChangeText={(v) => setF({ ...f, password: v })} placeholderTextColor={C.muted} />
        <TextInput style={st.input} placeholder="닉네임" value={f.nickname} onChangeText={(v) => setF({ ...f, nickname: v })} placeholderTextColor={C.muted} />
        <TextInput style={st.input} placeholder="태어난 해 (예: 1985)" keyboardType="number-pad" value={f.birth_year} onChangeText={(v) => setF({ ...f, birth_year: v })} placeholderTextColor={C.muted} />
      </View>
      <View style={{ gap: 8, marginTop: 6 }}>
        <Pressable onPress={() => setAgree(Object.fromEntries(ITEMS.map((i) => [i.type, !reqOk])))}>
          <Text style={{ fontFamily: F.body, fontSize: 16, fontWeight: '600', color: C.ink }}>{reqOk ? '☑' : '☐'} 전체 동의</Text>
        </Pressable>
        {ITEMS.map((i) => (
          <View key={i.type} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable style={{ flex: 1 }} onPress={() => setAgree({ ...agree, [i.type]: !agree[i.type] })}>
              <Text style={{ fontFamily: F.body, fontSize: 15, color: C.ink }}>{agree[i.type] ? '☑' : '☐'} {i.label}{i.req ? ' (필수)' : ''}</Text>
            </Pressable>
            <Pressable accessibilityRole="link" accessibilityLabel={`${i.label} 보기`} hitSlop={8} onPress={() => router.push(`/terms?type=${i.type}`)}>
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.strong, textDecorationLine: 'underline' }}>보기</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <ErrorText msg={err} />
      <Btn title={busy ? '가입 중…' : '가입하고 첫 설정으로'} onPress={submit} disabled={busy || !reqOk || !f.email || f.password.length < 8 || !f.nickname || !f.birth_year} />
    </Screen>
  );
}
