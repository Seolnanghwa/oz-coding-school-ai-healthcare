import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import { Stamp } from '../../components/Stamp';
import { Btn, Card, ErrorText, H1, H2, Loading, P, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { STEP_NO } from '../../lib/labels';
import { setToken } from '../../lib/session';
import { C, F } from '../../lib/theme';

export default function Me() {
  const [me, setMe] = useState<any>(null);
  const [stage, setStage] = useState<any>(null);
  const [ch, setCh] = useState<any>(null);
  const [up, setUp] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([api('/me'), api('/me/stage'), api('/challenge')]).then(([a, b, c]) => {
      setMe(a); setStage(b); setCh(c);
    }).catch((e) => setMsg(e.message));
  }, []);
  useFocusEffect(load);

  const act = async (path: string) => {
    try {
      const r = await api(path, { method: 'POST' });
      if (path === '/me/stage/ack') setUp(r);
      else if (r?.stamp) setMsg(`${r.stamp.day}일째 도장을 받았어요`);
      load();
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  // P-03 단계가 올랐어요 (UX 캔버스 Stage_Up 그대로)
  if (up) {
    const [roman, ...name] = up.stage_label.split(' ');
    return (
      <Screen scroll={false} bg="#F4EFFF">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <Stamp big={roman} small={name.join(' ')} />
          <H1 style={{ textAlign: 'center' }}>{`${name.join(' ')} 단계로\n올라왔어요`}</H1>
          {up.reason ? <P muted style={{ textAlign: 'center' }}>{up.reason}</P> : null}
        </View>
        <Card style={{ gap: 10 }}>
          <Text style={{ fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong }}>이제부터 달라지는 것</Text>
          {up.changes.map((c: string) => <Text key={c} style={{ fontFamily: F.body, fontSize: 15, lineHeight: 23, color: C.ink }}>{c}</Text>)}
        </Card>
        <Btn title="확인" onPress={() => setUp(null)} />
      </Screen>
    );
  }

  if (!me || !stage) return <Screen><Loading /></Screen>;
  const pct = Math.round((stage.progress.done / stage.progress.need) * 100);
  return (
    <Screen>
      <H1>나</H1>
      <P muted>{me.nickname} · {me.email}{me.is_demo ? ' · 가상 데이터' : ''}</P>
      <ErrorText msg={msg} />
      <Card style={{ gap: 10 }}>
        <Text style={{ fontFamily: F.body, color: C.muted }}>나의 단계</Text>
        <H2>{stage.stage_label} · {STEP_NO[stage.step]}</H2>
        <P>지금 할 일: {stage.todo}</P>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: C.soft }}>
          <View style={{ width: `${pct}%`, height: 10, borderRadius: 5, backgroundColor: C.acc }} />
        </View>
        <Text style={{ fontFamily: F.body, color: C.muted, fontSize: 13 }}>다음 단계까지 {stage.progress.done} / {stage.progress.need}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          {stage.steps.map((s: any) => (
            <View key={s.no} style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
              backgroundColor: s.current ? C.acc : s.done ? '#CFC2F7' : C.soft }}>
              <Text style={{ color: s.current ? '#fff' : C.strong, fontSize: 13 }}>{s.no}</Text>
            </View>
          ))}
        </View>
        {stage.ready_to_move_up ? <Btn title="다음 단계로 올라가기" onPress={() => act('/me/stage/ack')} /> : null}
      </Card>
      <Card style={{ gap: 10 }}>
        <Text style={{ fontFamily: F.body, color: C.muted }}>금연 도전</Text>
        {ch?.started ? (
          <>
            <Text style={{ fontFamily: F.title, fontSize: 44, color: C.ink }}>{ch.current_days}<Text style={{ fontSize: 18 }}>일째</Text></Text>
            <P>다음 도장까지 {ch.days_left}일 · 모은 도장 {ch.stamps_total}개</P>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {ch.stamp_days.slice(0, 9).map((d: number) => (
                <Text key={d} style={{ fontFamily: F.body, color: d <= ch.current_days ? C.strong : C.muted }}>{d <= ch.current_days ? '●' : '○'}{d}</Text>
              ))}
            </View>
            <Btn title={ch.checked_today ? '오늘은 체크했어요' : '오늘도 피우지 않았어요'} disabled={ch.checked_today} onPress={() => act('/challenge/check-in')} />
            <P muted>다시 피워도 모은 도장은 그대로예요</P>
          </>
        ) : (
          <>
            <P>준비되면 금연 도전을 시작해요. 고비 날마다 도장을 받아요.</P>
            <Btn title="금연 도전 시작" kind="soft" onPress={() => act('/challenge/start')} />
          </>
        )}
      </Card>
      <Card style={{ gap: 4 }}>
        {[['TERMS', '이용약관'], ['PRIVACY', '개인정보 수집·이용'], ['MEDIA_STORAGE', '사진·영상 저장']].map(([t, l]) => (
          <Btn key={t} title={`${l} ›`} kind="ghost" onPress={() => router.push(`/terms?type=${t}`)} />
        ))}
      </Card>
      <Btn title="서버 연결 확인" kind="ghost" onPress={() => router.push('/status')} />
      <Btn title="로그아웃" kind="ghost" onPress={async () => { await setToken(null); router.replace('/login'); }} />
    </Screen>
  );
}
