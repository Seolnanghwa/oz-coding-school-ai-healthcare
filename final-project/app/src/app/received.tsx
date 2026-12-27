import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Btn, Chip, ErrorText, H1, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { C, F } from '../lib/theme';
import { st } from './login';

const MOODS = [{ code: 'RELAXED', label: '편안함' }, { code: 'AWKWARD', label: '어색함' }, { code: 'ANXIOUS', label: '불안함' }, { code: 'TIRED', label: '피곤함' }, { code: 'EXCITED', label: '들뜸' }, { code: 'OTHER', label: '기타' }];
const PURPOSE = [{ code: 'OFFERED', label: '권해서' }, { code: 'RETURN_FAVOR', label: '답례로' }, { code: 'BREAK_TOGETHER', label: '같이 쉬려고' }, { code: 'OTHER', label: '기타' }];

export default function ReceivedScreen() {
  const [comps, setComps] = useState<any[]>([]);
  const [giver, setGiver] = useState<any>(null);
  const [place, setPlace] = useState('');
  const [mood, setMood] = useState<string | null>(null);
  const [moodOther, setMoodOther] = useState('');
  const [purpose, setPurpose] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<any>(null);
  useEffect(() => { api('/companions').then((r) => setComps(r.items)).catch((e) => setErr(e.message)); }, []);
  const save = async () => {
    try {
      setRes(await api('/received', { body: { giver_companion_id: giver?.id, giver_name: giver?.nickname, place, mood, mood_other: mood === 'OTHER' ? moodOther : null, purpose } }));
    } catch (e: any) { setErr(e.message); }
  };
  if (res) return <Screen><H1>기록했어요</H1><P muted>{giver?.nickname ?? '이분'}에게 받은 건 모두 {res.giver_total}번이에요.</P><Btn title="홈으로" onPress={() => router.back()} /></Screen>;
  return (
    <Screen>
      <H1>담배 건네받았어요</H1>
      <Text style={{ fontFamily: F.body, color: C.muted }}>누구에게</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {comps.map((c) => <Chip key={c.id} label={`${c.nickname} · ${c.received_total}번`} on={giver?.id === c.id} onPress={() => setGiver(c)} />)}
      </View>
      <TextInput style={st.input} value={place} onChangeText={setPlace} placeholder="장소 (예: 회사 옥상)" placeholderTextColor={C.muted} />
      <Text style={{ fontFamily: F.body, color: C.muted }}>분위기</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{MOODS.map((m) => <Chip key={m.code} label={m.label} on={mood === m.code} onPress={() => setMood(m.code)} />)}</View>
      {mood === 'OTHER' && <TextInput style={st.input} value={moodOther} onChangeText={setMoodOther} placeholder="직접 입력" />}
      <Text style={{ fontFamily: F.body, color: C.muted }}>목적</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{PURPOSE.map((m) => <Chip key={m.code} label={m.label} on={purpose === m.code} onPress={() => setPurpose(m.code)} />)}</View>
      <ErrorText msg={err} />
      <Btn title="기록하기" onPress={save} />
    </Screen>
  );
}
