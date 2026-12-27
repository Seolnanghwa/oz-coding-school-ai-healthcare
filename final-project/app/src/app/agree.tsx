import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Btn, ErrorText, H1, Screen, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { getDraft, setDraft } from '../lib/draft';
import { setToken } from '../lib/session';
import { C, F } from '../lib/theme';

const ITEMS = [
  { type: 'AGE_19', label: '만 19세 이상입니다', req: true, doc: false },
  { type: 'TERMS', label: '서비스 이용약관', req: true, doc: true },
  { type: 'PRIVACY', label: '개인정보 수집·이용', req: true, doc: true },
  { type: 'MEDIA_STORAGE', label: '사진·영상 저장 (내 계정에만)', req: true, doc: true },
  { type: 'NOTIFICATION', label: '알림 받기', req: false, doc: true },
];

function Box({ on }: { on: boolean }) {
  return <View style={[st.box, on && st.boxOn]}>{on ? <Text style={st.tick}>✓</Text> : null}</View>;
}

/** A-03 약관 동의 2/2 (UX 캔버스 Terms). '동의하고 시작'에서 가입을 마친다 */
export default function Agree() {
  const [agree, setAgree] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const all = ITEMS.every((i) => agree[i.type]);
  const reqOk = ITEMS.filter((i) => i.req).every((i) => agree[i.type]);

  const submit = async () => {
    const d = getDraft();
    if (!d) return router.replace('/signup');
    setBusy(true);
    setErr(null);
    try {
      const r = await api('/auth/signup', { body: { email: d.email, password: d.password, nickname: d.nickname, birth_year: Number(d.birth_year) }, auth: false });
      await setToken(r.access_token);
      await api('/me/consents', { body: { items: ITEMS.map((i) => ({ type: i.type, agreed: !!agree[i.type] })) } });
      setDraft(null);
      router.replace('/setup');
    } catch (x: any) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/signup'))} right="2 / 2" />
      <H1>시작하기 전에</H1>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: all }} style={st.allRow}
        onPress={() => setAgree(Object.fromEntries(ITEMS.map((i) => [i.type, !all])))}>
        <Box on={all} />
        <Text style={[st.t, { fontWeight: '700' }]}>전체 동의</Text>
      </Pressable>
      <View>
        {ITEMS.map((i) => (
          <View key={i.type} style={st.row}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!agree[i.type] }} style={st.left}
              onPress={() => setAgree({ ...agree, [i.type]: !agree[i.type] })}>
              <Box on={!!agree[i.type]} />
              <Text style={st.t}><Text style={{ color: i.req ? C.strong : C.muted }}>[{i.req ? '필수' : '선택'}]</Text> {i.label}</Text>
            </Pressable>
            {i.doc ? (
              <Pressable accessibilityRole="link" accessibilityLabel={`${i.label} 보기`} hitSlop={10} onPress={() => router.push(`/terms?type=${i.type}`)}>
                <Text style={st.arrow}>›</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
      <View style={st.notice}>
        <Text style={st.noticeT}>숨 한모금은 호흡과 명상을 돕는 도구이며, 질병의 진단이나 치료를 대신하지 않아요. 명상 중 어지러우면 바로 멈추고 평소처럼 숨 쉬세요.</Text>
      </View>
      <ErrorText msg={err} />
      <View style={{ flex: 1 }} />
      <Btn title={busy ? '가입하는 중…' : '동의하고 시작'} onPress={submit} disabled={busy || !reqOk} />
    </Screen>
  );
}

const st = StyleSheet.create({
  allRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, backgroundColor: C.soft },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 50, borderBottomWidth: 1, borderBottomColor: C.line },
  left: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  t: { fontFamily: F.body, fontSize: 15, color: C.ink },
  arrow: { fontSize: 22, color: C.muted, paddingHorizontal: 6 },
  box: { width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: '#B9AFD2', backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.strong, borderColor: C.strong },
  tick: { color: '#fff', fontSize: 14, fontWeight: '700', lineHeight: 16 },
  notice: { padding: 14, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  noticeT: { fontFamily: F.body, fontSize: 13, lineHeight: 20, color: C.muted },
});
