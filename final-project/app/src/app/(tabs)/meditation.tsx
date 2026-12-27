import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import { Btn, Card, Chip, ErrorText, H1, H2, P, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { MODE_LABEL } from '../../lib/labels';
import { C, F } from '../../lib/theme';

const DURS = [60, 180, 300, 600];

export default function Meditation() {
  const [home, setHome] = useState<any>(null);
  const [pats, setPats] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [mode, setMode] = useState('BREATHING');
  const [dur, setDur] = useState(300);
  const [code, setCode] = useState('T33');

  useFocusEffect(useCallback(() => {
    Promise.all([api('/meditation/home'), api('/breathing-patterns')]).then(([h, p]) => {
      setHome(h);
      setPats(p.items.filter((x: any) => !x.is_deep_breath));
      setMode(h.default.mode);
      setDur(h.default.duration_sec);
      setCode(h.default.pattern_code);
    }).catch((e) => setErr(e.message));
  }, []));

  const saveDefault = async () => {
    try {
      await api('/me/settings', { method: 'PATCH', body: { meditation_mode: mode, default_duration_sec: dur, pattern_code: code } });
      setErr(null);
      setHome({ ...home, default: { mode, duration_sec: dur, pattern_code: code } });
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <Screen>
      <H1>명상</H1>
      <ErrorText msg={err} />
      {home && (
        <Card style={{ backgroundColor: C.soft, borderColor: C.soft, gap: 10 }}>
          <Text style={{ fontFamily: F.body, color: C.strong, fontWeight: '600' }}>내 기본 명상</Text>
          <H2>{MODE_LABEL[home.default.mode]} · {Math.round(home.default.duration_sec / 60)}분</H2>
          <P muted>호흡 길이 {home.default.pattern_code.replace('T', '').split('').join('·')}</P>
          <Btn title="바로 시작" onPress={() => router.push(`/meditate?mode=${home.default.mode}&sec=${home.default.duration_sec}&code=${home.default.pattern_code}`)} />
        </Card>
      )}
      <H2>네 가지 명상</H2>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {['DEEP_BREATH', 'BREATHING', 'COUNTING', 'FREQUENCY'].map((m) => <Chip key={m} label={MODE_LABEL[m]} on={mode === m} onPress={() => setMode(m)} />)}
      </View>
      <Text style={{ fontFamily: F.body, color: C.muted }}>시간</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {DURS.map((d) => <Chip key={d} label={`${d / 60}분`} on={dur === d} onPress={() => setDur(d)} />)}
      </View>
      <Text style={{ fontFamily: F.body, color: C.muted }}>호흡 길이 (멈춤 포함) · 점선은 단계가 오르면 열려요</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {pats.map((p) => (
          <View key={p.code} style={{ opacity: p.locked ? 0.45 : 1, borderStyle: p.locked ? 'dashed' : 'solid', borderWidth: p.locked ? 1 : 0, borderColor: C.muted, borderRadius: 999 }}>
            <Chip label={p.label + (p.locked ? ' 🔒' : '')} on={code === p.code} onPress={() => !p.locked && setCode(p.code)} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn title="시작" style={{ flex: 1 }} onPress={() => router.push(`/meditate?mode=${mode}&sec=${dur}&code=${code}`)} />
        <Btn title="내 기본 명상으로" kind="soft" style={{ flex: 1 }} onPress={saveDefault} />
      </View>
      {home?.recent?.length ? (
        <>
          <H2>지난 명상</H2>
          {home.recent.map((r: any) => (
            <Text key={r.session_id} style={{ fontFamily: F.body, color: C.ink }}>
              {r.at.slice(5, 10)} · {MODE_LABEL[r.mode]} · {Math.round((r.sec ?? 0) / 60)}분
            </Text>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
