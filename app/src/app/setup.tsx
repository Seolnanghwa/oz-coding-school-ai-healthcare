import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Btn, Chip, ErrorText, H1, Label, Screen, Steps, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { STAGE_LABEL } from '../lib/labels';
import { C, F } from '../lib/theme';

const KINDS = [{ code: 'CIGARETTE', label: '일반 담배' }, { code: 'E_CIG', label: '전자담배' }, { code: 'BOTH', label: '둘 다' }];
const TIMES = [
  { code: 'MORNING', label: '아침' }, { code: 'AFTER_MEAL', label: '식사 뒤' }, { code: 'BREAK', label: '쉬는 시간' },
  { code: 'DRINKING', label: '술자리' }, { code: 'DRIVING', label: '운전 중' }, { code: 'BEFORE_SLEEP', label: '잠들기 전' },
];
const INTENTS = [{ code: 'KNOW', label: '알아만 보고 싶어요' }, { code: 'REDUCE', label: '줄이고 싶어요' }, { code: 'QUIT', label: '끊고 싶어요' }];
const MODES = [{ code: 'BREATHING', label: '호흡 명상' }, { code: 'COUNTING', label: '호흡세기 명상' }, { code: 'FREQUENCY', label: '주파수 명상' }];
const MINS = [1, 3, 5, 7, 10, 15];
const LEADS = [10, 15, 20, 30];

/** A-04 ~ A-06 첫 설정 1/3 · 2/3 · 3/3 (UX 캔버스 Setup_Habit · Setup_Med · Setup_Notify) */
export default function Setup() {
  const [step, setStep] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // ① 흡연 습관
  const [avg, setAvg] = useState(12);
  const [kind, setKind] = useState('CIGARETTE');
  const [times, setTimes] = useState<string[]>(['AFTER_MEAL']);
  const [intent, setIntent] = useState('REDUCE');
  // ② 기본 명상
  const [mode, setMode] = useState('COUNTING');
  const [min, setMin] = useState<number | 'custom'>(5);
  const [custom, setCustom] = useState('');
  const [pats, setPats] = useState<any[]>([]);
  const [code, setCode] = useState('T33');
  const [bgms, setBgms] = useState<any[]>([]);
  const [bgm, setBgm] = useState<number | null>(null);
  const [bgmOpen, setBgmOpen] = useState(false);
  // ③ 알림과 권한
  const [cam, setCam] = useState(true);
  const [mic, setMic] = useState(false);
  const [noti, setNoti] = useState(true);
  const [lead, setLead] = useState(10);

  useEffect(() => {
    api('/breathing-patterns').then((r) => setPats(r.items.filter((p: any) => !p.is_deep_breath))).catch(() => {});
    api('/bgm-tracks').then((r) => {
      setBgms(r.items);
      const piano = r.items.find((b: any) => b.genre === 'PIANO');
      if (piano) setBgm(piano.id);
    }).catch(() => {});
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr(null);
    try { await fn(); } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  const back = () => (step > 1 ? setStep(step - 1) : router.canGoBack() ? router.back() : null);
  const sec = min === 'custom' ? Math.max(1, Number(custom) || 0) * 60 : min * 60;

  const saveHabit = () => run(async () => {
    await api('/me/habit', { method: 'PUT', body: { daily_avg: avg, product_type: kind, usual_times: times, intent } });
    setStep(2);
  });
  const saveMed = () => run(async () => {
    await api('/me/settings', { method: 'PATCH', body: { meditation_mode: mode, default_duration_sec: sec, pattern_code: code, bgm_track_id: bgm ?? 0 } });
    setStep(3);
  });
  const finish = () => run(async () => {
    if (cam && Platform.OS !== 'web') await ImagePicker.requestCameraPermissionsAsync().catch(() => null);
    await api('/me/consents', { body: { items: [{ type: 'NOTIFICATION', agreed: noti }] } }).catch(() => null);
    if (noti) await api('/me/settings', { method: 'PATCH', body: { pre_alert_lead_min: lead } });
    router.replace('/start');
  });

  const bgmTitle = bgms.find((b) => b.id === bgm)?.title ?? '없음';

  return (
    <Screen>
      <TopBar onBack={step > 1 ? back : undefined} right={`첫 설정 ${step} / 3`} />
      <Steps n={step} of={3} />
      {step === 1 ? (
        <>
          <H1>{'평소 흡연 습관을\n알려 주세요'}</H1>
          <View style={st.rowBetween}>
            <Text style={st.t}>하루 평균</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Pressable accessibilityLabel="한 개비 줄이기" style={st.step} onPress={() => setAvg(Math.max(0, avg - 1))}><Text style={st.stepT}>−</Text></Pressable>
              <Text style={st.big}>{avg}개비</Text>
              <Pressable accessibilityLabel="한 개비 늘리기" style={st.step} onPress={() => setAvg(Math.min(80, avg + 1))}><Text style={st.stepT}>+</Text></Pressable>
            </View>
          </View>
          <Label>담배 종류</Label>
          <View style={st.chips}>{KINDS.map((k) => <Chip key={k.code} label={k.label} on={kind === k.code} onPress={() => setKind(k.code)} />)}</View>
          <Label>주로 피우는 때</Label>
          <View style={st.chips}>
            {TIMES.map((t) => <Chip key={t.code} label={t.label} on={times.includes(t.code)} onPress={() => setTimes(times.includes(t.code) ? times.filter((x) => x !== t.code) : [...times, t.code])} />)}
          </View>
          <Label>지금 마음</Label>
          <View style={st.chips}>{INTENTS.map((t) => <Chip key={t.code} label={t.label} on={intent === t.code} onPress={() => setIntent(t.code)} />)}</View>
        </>
      ) : step === 2 ? (
        <>
          <H1>{'기본 명상을\n정해 주세요'}</H1>
          <Label>명상 종류</Label>
          <View style={st.chips}>{MODES.map((m) => <Chip key={m.code} label={m.label} on={mode === m.code} onPress={() => setMode(m.code)} />)}</View>
          <Label>시간</Label>
          <View style={st.chips}>
            {MINS.map((m) => <Chip key={m} label={`${m}분`} on={min === m} onPress={() => setMin(m)} />)}
            <Chip label="직접" on={min === 'custom'} onPress={() => setMin('custom')} />
          </View>
          {min === 'custom' ? (
            <TextInput style={st.input} placeholder="분 (예: 20)" keyboardType="number-pad" value={custom} onChangeText={setCustom} placeholderTextColor="#A79FBA" />
          ) : null}
          <Label>호흡 길이 (초)</Label>
          <View style={st.grid}>
            {pats.map((p) => {
              const [a, b] = (p.label as string).split('·');
              const on = code === p.code;
              return (
                <Pressable key={p.code} disabled={p.locked} onPress={() => setCode(p.code)} accessibilityState={{ disabled: p.locked, selected: on }}
                  style={[st.cell, p.locked && st.cellLock, on && st.cellOn]}>
                  <Text style={[st.cellT, p.locked && { color: '#A79FBA' }, on && { fontWeight: '700' }]}>{a} · {b}</Text>
                  <Text style={st.cellS}>{p.locked ? `🔒 ${(STAGE_LABEL[p.unlock_stage] ?? '').split(' ')[0]}단계` : '들숨 · 날숨'}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={st.hint}>멈춤 포함 · 3·3은 숨 한 번 6초 · 나머지는 단계가 오르면 열려요</Text>
          <Pressable style={st.bgm} onPress={() => setBgmOpen(!bgmOpen)}>
            <View>
              <Text style={st.hint}>배경음악 · 호흡 템포에 맞춤</Text>
              <Text style={st.t}>{bgmTitle}</Text>
            </View>
            <Text style={{ fontSize: 20, color: C.muted }}>{bgmOpen ? '⌄' : '›'}</Text>
          </Pressable>
          {bgmOpen ? (
            <View style={st.chips}>
              <Chip label="없음" on={bgm === null} onPress={() => setBgm(null)} />
              {bgms.map((b) => <Chip key={b.id} label={b.title} on={bgm === b.id} onPress={() => setBgm(b.id)} />)}
            </View>
          ) : null}
        </>
      ) : (
        <>
          <H1>알림과 권한</H1>
          <View>
            {[
              { k: 'cam', icon: '📷', t: '카메라', d: '담뱃갑 · 한 개비 · 꽁초 촬영', v: cam, set: setCam },
              { k: 'mic', icon: '🎙', t: '마이크', d: '영상 기록의 소리', v: mic, set: setMic },
              { k: 'noti', icon: '🔔', t: '알림', d: '자주 피우는 때 미리 숨 고르기', v: noti, set: setNoti },
            ].map((r) => (
              <View key={r.k} style={st.permRow}>
                <View style={st.icon}><Text>{r.icon}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={[st.t, { fontWeight: '600' }]}>{r.t}</Text>
                  <Text style={st.hint}>{r.d}</Text>
                </View>
                <Switch value={r.v} onValueChange={r.set} trackColor={{ true: C.strong, false: C.line }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} accessibilityLabel={r.t} />
              </View>
            ))}
          </View>
          <Label>미리 숨 고르기 알림</Label>
          <View style={st.chips}>{LEADS.map((l) => <Chip key={l} label={`${l}분 전`} on={lead === l} onPress={() => setLead(l)} />)}</View>
          <Text style={st.hint}>자주 피우는 때는 기록을 보고 맞춰 드려요</Text>
        </>
      )}
      <ErrorText msg={err} />
      <View style={{ flex: 1, minHeight: 16 }} />
      <Btn title={busy ? '저장하는 중…' : step === 3 ? '시작하기' : '다음'} disabled={busy || (step === 2 && min === 'custom' && !Number(custom))}
        onPress={step === 1 ? saveHabit : step === 2 ? saveMed : finish} />
    </Screen>
  );
}

const st = StyleSheet.create({
  t: { fontFamily: F.body, fontSize: 15, color: C.ink },
  big: { fontFamily: F.title, fontSize: 24, fontWeight: '700', color: C.ink, minWidth: 84, textAlign: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  step: { width: 40, height: 40, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  stepT: { fontSize: 20, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontFamily: F.body, fontSize: 15, color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '23%', minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  cellLock: { backgroundColor: C.soft, borderStyle: 'dashed', borderColor: '#CFC6E3' },
  cellOn: { borderWidth: 1.5, borderColor: C.strong, backgroundColor: C.soft },
  cellT: { fontFamily: F.body, fontSize: 15, color: C.ink },
  cellS: { fontFamily: F.body, fontSize: 10.5, color: C.muted, marginTop: 2 },
  hint: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  bgm: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, marginTop: 4 },
  permRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, borderTopWidth: 1, borderTopColor: C.line },
  icon: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
});
