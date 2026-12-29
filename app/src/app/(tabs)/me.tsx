import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Logo } from '../../components/Brand';
import { ErrorText, Loading, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { MODE_LABEL, STEP_NO } from '../../lib/labels';
import { setToken } from '../../lib/session';
import { C, F } from '../../lib/theme';
import { say, setVoiceEnabled, setVoiceGender, voiceGender, type Gender } from '../../lib/voice';

const short = (s: string) => s.replace(' 명상', '');

/** P-01 내 설정 (UX 캔버스 Me): 나의 단계·금연 도전·설정 목록 */
export default function Me() {
  const [me, setMe] = useState<any>(null);
  const [stage, setStage] = useState<any>(null);
  const [ch, setCh] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [gender, setGender] = useState<Gender>(voiceGender());

  useFocusEffect(useCallback(() => {
    Promise.all([api('/me'), api('/me/stage'), api('/challenge')]).then(([a, b, c]) => {
      setMe(a); setStage(b); setCh(c);
    }).catch((e) => setMsg(e.message));
  }, []));

  const toggleVoice = async () => {
    try { setMe(await api('/me/settings', { method: 'PATCH', body: { voice_on: !me.voice.on } })); } catch (e: any) { setMsg(e.message); }
  };
  // 목소리(남 · 여)는 이 기기에 기억한다. 바꾸면 한 문장 들려준다
  const toggleGender = () => {
    const g: Gender = gender === 'm' ? 'f' : 'm';
    setVoiceGender(g); setGender(g); setVoiceEnabled(true); say('s01');
  };
  const logout = async () => { await setToken(null); router.replace('/welcome'); };
  const withdraw = async () => {
    try { await api('/me', { method: 'DELETE' }); await logout(); } catch (e: any) { setMsg(e.message); setConfirm(false); }
  };

  if (!me || !stage) return <Screen><Loading /><ErrorText msg={msg} /></Screen>;
  const roman = stage.stage_label.split(' ')[0];
  const dm = me.default_meditation;
  const rows: { k: string; v?: string; go?: () => void }[] = [
    { k: '나의 단계', v: `${roman} ${STEP_NO[stage.step] ?? ''}`, go: () => router.push('/stage') },
    { k: '금연 도전', v: ch?.started ? `${ch.current_days}일째 · 도장 ${ch.stamps_total}개` : '시작 전', go: () => router.push('/challenge') },
    { k: '기본 명상', v: `${short(MODE_LABEL[dm.mode] ?? '호흡 명상')} · ${Math.round(dm.duration_sec / 60)}분`, go: () => router.push('/med-setup') },
    { k: '배경음악', v: me.bgm_title ?? '없음', go: () => router.push('/music') },
    { k: '안내 음성', v: me.voice.on ? '켬' : '끔', go: toggleVoice },
    { k: '안내 목소리', v: gender === 'm' ? '남성 (낮고 차분한)' : '여성 (부드러운)', go: toggleGender },
    { k: '알림', v: me.notification ? `미리 숨 고르기 ${me.pre_alert_lead_min ?? 10}분 전` : '끔' },
    { k: '사진·영상 저장 공간', v: '본인만 보기', go: () => router.push('/(tabs)/records') },
    { k: '로그인 연결', v: '이메일' },
    { k: '이용 안내 · 안전 수칙', go: () => router.push('/terms?type=SAFETY') },
    { k: '개인정보 처리방침', go: () => router.push('/terms?type=PRIVACY') },
    { k: '서비스 이용약관', go: () => router.push('/terms?type=TERMS') },
  ];

  return (
    <Screen>
      <View style={st.head}>
        <View style={st.avatar}><Logo size={40} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.name}>{me.nickname} 님</Text>
          <Text style={st.sub}>{me.email}{me.is_demo ? ' · 가상 데이터' : ''} · {stage.stage_label} 단계 {STEP_NO[stage.step] ?? ''}</Text>
        </View>
      </View>
      {stage.ready_to_move_up ? (
        <Pressable style={st.banner} onPress={() => router.push('/stage')}>
          <Text style={st.bannerT}>다음 단계로 올라갈 준비가 됐어요 ›</Text>
        </Pressable>
      ) : null}
      <ErrorText msg={msg} />
      <View>
        {rows.map((r) => (
          <Pressable key={r.k} accessibilityRole={r.go ? 'button' : undefined} disabled={!r.go} onPress={r.go} style={st.row}>
            <Text style={st.k}>{r.k}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {r.v ? <Text style={st.v}>{r.v}</Text> : null}
              {r.go ? <Text style={st.arrow}>›</Text> : null}
            </View>
          </Pressable>
        ))}
      </View>
      {confirm ? (
        <View style={st.confirm}>
          <Text style={st.k}>탈퇴하면 기록과 사진이 모두 지워지고 되돌릴 수 없어요.</Text>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
            <Pressable onPress={withdraw}><Text style={[st.link, { color: C.bad }]}>탈퇴하기</Text></Pressable>
            <Pressable onPress={() => setConfirm(false)}><Text style={st.link}>취소</Text></Pressable>
          </View>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Pressable onPress={logout}><Text style={st.link}>로그아웃</Text></Pressable>
        <Pressable onPress={() => setConfirm(true)}><Text style={[st.link, { color: C.muted }]}>탈퇴하기</Text></Pressable>
      </View>
      {Platform.OS === 'web' ? <Pressable onPress={() => router.push('/status')}><Text style={[st.sub, { textAlign: 'center', marginTop: 12 }]}>서버 연결 확인</Text></Pressable> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: F.title, fontSize: 20, fontWeight: '700', color: C.ink },
  sub: { fontFamily: F.body, fontSize: 12.5, color: C.muted, marginTop: 2 },
  banner: { padding: 14, borderRadius: 14, backgroundColor: C.acc },
  bannerT: { fontFamily: F.body, fontSize: 15, fontWeight: '600', color: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50, borderBottomWidth: 1, borderBottomColor: C.line },
  k: { fontFamily: F.body, fontSize: 15, color: C.ink },
  v: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
  arrow: { fontSize: 20, color: C.muted },
  link: { fontFamily: F.body, fontSize: 14, color: C.strong, textDecorationLine: 'underline' },
  confirm: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
});
