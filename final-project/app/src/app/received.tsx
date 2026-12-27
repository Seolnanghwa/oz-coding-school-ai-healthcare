import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Btn, Chip, ErrorText, H1, Label, Screen, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { C, F } from '../lib/theme';
import { st } from './purchase';

const MOODS = [{ code: 'RELAXED', label: '편안함' }, { code: 'AWKWARD', label: '어색함' }, { code: 'ANXIOUS', label: '불안함' }, { code: 'TIRED', label: '피곤함' }, { code: 'EXCITED', label: '들뜸' }, { code: 'OTHER', label: '기타' }];
const PURPOSE = [{ code: 'OFFERED', label: '권해서' }, { code: 'RETURN_FAVOR', label: '답례로' }, { code: 'BREAK_TOGETHER', label: '같이 쉬려고' }, { code: 'OTHER', label: '기타' }];

const nowLabel = () => {
  const d = new Date();
  const h = d.getHours();
  return `${h < 12 ? '오전' : '오후'} ${((h + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** F-06 담배를 받았어요 (UX 캔버스 Flow06). 기록하면 홈으로 */
export default function ReceivedScreen() {
  const [comps, setComps] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [place, setPlace] = useState('');
  const [mood, setMood] = useState<string | null>(null);
  const [moodOther, setMoodOther] = useState('');
  const [purpose, setPurpose] = useState<string | null>(null);
  const [purposeOther, setPurposeOther] = useState('');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api('/companions').then((r) => setComps(r.items)).catch((e) => setErr(e.message)); }, []);

  const giver = comps.find((c) => c.nickname === name.trim());
  const save = async () => {
    try {
      await api('/received', { body: { giver_companion_id: giver?.id, giver_name: name.trim() || null, place: place || null, mood, mood_other: mood === 'OTHER' ? moodOther : null, purpose, purpose_other: purpose === 'OTHER' ? purposeOther : null } });
      router.replace('/(tabs)');
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} right="기록" />
      <H1>담배 건네받았어요</H1>
      <Label>누구에게 받았나요?</Label>
      <TextInput style={st.input} value={name} onChangeText={setName} placeholder="김 과장" placeholderTextColor="#A79FBA" />
      {comps.length ? <View style={st.chips}>{comps.slice(0, 6).map((c) => <Chip key={c.id} label={c.nickname} on={giver?.id === c.id} onPress={() => setName(c.nickname)} />)}</View> : null}
      {giver ? <Text style={{ fontFamily: F.body, fontSize: 13, color: C.strong }}>이번이 {giver.received_total + 1}번째</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Label>장소</Label>
          <TextInput style={st.input} value={place} onChangeText={setPlace} placeholder="회사 옥상" placeholderTextColor="#A79FBA" />
        </View>
        <View style={{ flex: 1 }}>
          <Label>시간</Label>
          <View style={[st.input, { justifyContent: 'center' }]}><Text style={{ fontFamily: F.body, fontSize: 15.5, color: C.ink }}>{nowLabel()}</Text></View>
        </View>
      </View>
      <Label>분위기</Label>
      <View style={st.chips}>{MOODS.map((m) => <Chip key={m.code} label={m.label} on={mood === m.code} onPress={() => setMood(m.code)} />)}</View>
      {mood === 'OTHER' && <TextInput style={st.input} value={moodOther} onChangeText={setMoodOther} placeholder="기타 · 직접 입력" placeholderTextColor="#A79FBA" />}
      <Label>목적</Label>
      <View style={st.chips}>{PURPOSE.map((m) => <Chip key={m.code} label={m.label} on={purpose === m.code} onPress={() => setPurpose(m.code)} />)}</View>
      {purpose === 'OTHER' && <TextInput style={st.input} value={purposeOther} onChangeText={setPurposeOther} placeholder="기타 · 직접 입력" placeholderTextColor="#A79FBA" />}
      <ErrorText msg={err} />
      <View style={{ flex: 1, minHeight: 10 }} />
      <Btn title="기록하고 이어가기" onPress={save} />
    </Screen>
  );
}
