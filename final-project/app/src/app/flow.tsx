import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { DEEP, Orb, T33, type Pattern } from '../components/Orb';
import { Stamp } from '../components/Stamp';
import { Btn, Card, Chip, ErrorText, H1, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { AFTER_MOOD, MODE_LABEL } from '../lib/labels';
import { getFlag, setFlag } from '../lib/flags';
import { scanPhoto, takePhoto } from '../lib/photo';
import * as ImagePicker from 'expo-image-picker';
import { C, F } from '../lib/theme';

type Step = 'TAKE_PACK' | 'SHOOT_PACK' | 'SHOOT_ONE' | 'ASK_WANT' | 'DEEP' | 'ASK_EXTEND' | 'MED' | 'MOOD' | 'SMOKE_OK' | 'CHOOSE' |
  'SMOKING' | 'BUTT' | 'HELD' | 'ONE_MORE' | 'WELL';

const MED_SEC = 180; // 기본 설정을 못 불러왔을 때만 쓴다

const minLabel = (sec: number) => (sec % 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec / 60}분`);

/** 흡연 흐름 F-02 ~ F-15 (화면 번호는 04 와이어프레임). 촬영 칸은 카메라 연결 전까지 눌러서 넘어간다. */
export default function Flow() {
  const { entry = 'CENTER_BUTTON' } = useLocalSearchParams<{ entry?: string }>();
  const [step, setStep] = useState<Step>(entry === 'NOT_YET' ? 'TAKE_PACK' : entry === 'TAKEN_OUT' ? 'SHOOT_PACK' : 'ASK_WANT');
  const [eid, setEid] = useState<number | null>(null);
  const [comps, setComps] = useState<any[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [sid, setSid] = useState<number | null>(null);
  const [left, setLeft] = useState(MED_SEC);
  // 내 기본 명상(명상 탭에서 정한 종류 · 시간 · 호흡 길이)을 흐름 안 명상에도 그대로 쓴다
  const [med, setMed] = useState<{ mode: string; sec: number; code: string; pat: Pattern }>({ mode: 'BREATHING', sec: MED_SEC, code: 'T33', pat: T33 });
  const [breaths, setBreaths] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [ratio, setRatio] = useState<string | null>(null);
  const [packMsg, setPackMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const medStart = useRef(0);
  const wanted = useRef<boolean | null>(null);
  // A-07 권한 안내: 처음 촬영할 때 한 번
  const [permAsk, setPermAsk] = useState(false);
  useEffect(() => { getFlag('perm_camera_seen').then((seen) => setPermAsk(!seen)); }, []);

  useEffect(() => {
    api('/smoking-events', { body: { entry_type: entry, client_id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` } })
      .then((r) => setEid(r.event_id)).catch((e) => setErr(e.message));
    api('/companions').then((r) => setComps(r.items)).catch(() => {});
    Promise.all([api('/meditation/home'), api('/breathing-patterns')]).then(([h, p]) => {
      const d = h.default;
      const code = d.mode === 'DEEP_BREATH' ? 'DEEP' : d.pattern_code;
      const pat = p.items.find((x: any) => x.code === code) ?? T33;
      setMed({ mode: d.mode, sec: d.duration_sec || MED_SEC, code: d.pattern_code, pat });
    }).catch(() => {});
  }, []);

  // 명상 남은 시간 · 흡연 중 지난 시간
  useEffect(() => {
    if (step !== 'MED' && step !== 'SMOKING') return;
    const t = setInterval(() => {
      if (step === 'MED') setLeft((v) => (v <= 1 ? 0 : v - 1));
      else setElapsed((v) => v + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [step]);
  useEffect(() => { if (step === 'MED' && left === 0) endMed(); }, [left, step]);

  const call = async (path: string, method: string, body?: any) => {
    try {
      return await api(path, { method, body });
    } catch (e: any) {
      setErr(e.message);
      return null;
    }
  };

  const saveCompanions = () => eid && call(`/smoking-events/${eid}/companions`, 'PATCH', {
    companion_context: picked.length ? 'WITH_OTHERS' : 'ALONE', companion_ids: picked,
  });
  const startMed = async (trigger = 'CRAVING_FLOW') => {
    const r = await call('/meditation-sessions', 'POST', { trigger_type: trigger, mode: med.mode, pattern_code: med.code, smoking_event_id: eid, planned_sec: med.sec });
    setSid(r?.session_id ?? null);
    setLeft(med.sec);
    setBreaths(0);
    medStart.current = Date.now();
    setStep('MED');
  };
  const endMed = () => setStep('MOOD');
  const saveMood = async (mood: string) => {
    if (sid) await call(`/meditation-sessions/${sid}`, 'PATCH', { actual_sec: Math.round((Date.now() - medStart.current) / 1000), is_completed: true, breath_count: breaths, counting_rounds: med.mode === 'COUNTING' ? Math.floor(breaths / 10) : undefined, after_mood: mood });
    setStep('SMOKE_OK');
  };
  const keep = async () => {
    await call(`/smoking-events/${eid}/outcome`, 'PATCH', { outcome: 'NOT_SMOKED' });
    setStep('HELD');
  };
  const smoke = async () => {
    await call(`/smoking-events/${eid}/lit`, 'PATCH');
    setElapsed(0);
    setStep('SMOKING');
  };
  const butt = async (finish: string) => {
    const r = await call(`/smoking-events/${eid}/butt`, 'POST', { finish_type: finish });
    setRatio(r?.label ?? null);
    setStep('WELL');
  };

  const top = (
    <View style={st.top}>
      <Pressable onPress={() => router.back()}><Text style={st.close}>✕ 멈추기</Text></Pressable>
      <Text style={st.close}>{err ? '' : eid ? '기록 중' : '시작하는 중'}</Text>
    </View>
  );

  // 촬영: 카메라로 찍고 다음으로. 담뱃갑은 글자를 읽어 제품을 기록한다
  const Finder = ({ label, onShot, scan }: { label: string; onShot: () => void; scan?: 'PACK' }) => (
    <>
      <View style={st.finder}><Text style={st.finderText}>{busy ? '사진을 읽는 중…' : label}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="촬영" disabled={busy} style={st.shutter}
        onPress={async () => {
          const shot = await takePhoto().catch(() => null);
          if (shot && scan) {
            setBusy(true);
            try {
              const r = await scanPhoto(shot, scan, eid);
              setPackMsg(r.matched ? `${r.message}로 기록했어요` : r.message);
            } catch (e: any) {
              setPackMsg(e.message);
            } finally {
              setBusy(false);
            }
          }
          if (shot) onShot();
        }}><View style={st.shutterIn} /></Pressable>
      <Pressable onPress={onShot}><Text style={[st.close, { textAlign: 'center' }]}>사진 없이 넘어가기</Text></Pressable>
    </>
  );

  let body: React.ReactElement;
  switch (step) {
    case 'TAKE_PACK':
      body = (<><H1>담뱃갑 꺼내세요.</H1><View style={{ flex: 1 }} /><Btn title="꺼냈어요" onPress={() => setStep('SHOOT_PACK')} /></>);
      break;
    case 'SHOOT_PACK':
      body = (<><H1>담뱃갑 촬영합니다.</H1><Finder label="담뱃갑을 네모 안에" scan="PACK" onShot={() => setStep('SHOOT_ONE')} /></>);
      break;
    case 'SHOOT_ONE':
      body = (
        <>
          <H1>{'담배 한 개비 꺼냅니다.\n한 개비 촬영하세요.'}</H1>
          {packMsg ? <Text style={st.label}>{packMsg}</Text> : null}
          <Finder label="한 개비를 세로로" onShot={async () => { await saveCompanions(); setStep('ASK_WANT'); }} />
          <Text style={st.label}>누구와</Text>
          <View style={st.chips}>
            <Chip label="혼자" on={!picked.length} onPress={() => setPicked([])} />
            {comps.map((c) => <Chip key={c.id} label={c.nickname} on={picked.includes(c.id)} onPress={() => setPicked(picked.includes(c.id) ? picked.filter((x) => x !== c.id) : [...picked, c.id])} />)}
          </View>
          <Btn title="담배를 넣었습니다. 나중에 피겠습니다." kind="ghost" onPress={async () => { await saveCompanions(); keep(); }} />
        </>
      );
      break;
    case 'ASK_WANT':
      body = (
        <>
          <H1>{'담배\n피우고 싶으신가요?'}</H1>
          <View style={{ flex: 1 }} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn title="아니요" kind="soft" style={{ flex: 1 }} onPress={() => { wanted.current = false; setStep('DEEP'); }} />
            <Btn title="네" style={{ flex: 1 }} onPress={() => { wanted.current = true; setStep('DEEP'); }} />
          </View>
        </>
      );
      break;
    case 'DEEP':
      body = (
        <>
          <Text style={st.label}>심호흡 {Math.min(breaths + 1, 3)} / 3 · 들숨 3초 · 날숨 7초</Text>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Orb pattern={DEEP} breaths={3} onBreath={setBreaths} cueIn="가슴 깊이, 크게 들이마십니다" cueOut="천천히 길게 내쉽니다"
              onDone={async () => { await call(`/smoking-events/${eid}/craving`, 'PATCH', { wants_to_smoke: wanted.current, deep_breath_done: true }); setStep('ASK_EXTEND'); }} />
          </View>
          <P style={{ textAlign: 'center' }}>{'피우고 싶다면 잠시 멈추고,\n심호흡 3번 하고 피우겠습니다.'}</P>
        </>
      );
      break;
    case 'ASK_EXTEND':
      body = (
        <>
          <H1>{`이어서 ${minLabel(med.sec)}\n더 지속할까요?`}</H1>
          <View style={{ flex: 1 }} />
          <Btn title="네, 이어가기" onPress={async () => { await call(`/smoking-events/${eid}/extend`, 'PATCH', { extended: true }); startMed(); }} />
          <Btn title="아니오, 여기서 멈추기" kind="ghost" onPress={async () => { await call(`/smoking-events/${eid}/extend`, 'PATCH', { extended: false }); setStep('CHOOSE'); }} />
        </>
      );
      break;
    case 'MED':
      body = (
        <>
          <Text style={st.label}>{MODE_LABEL[med.mode] ?? '호흡 명상'} · {med.pat.label ? `${med.pat.label} · ` : ''}남은 {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text>
          <View style={{ flex: 1, justifyContent: 'center' }}><Orb pattern={med.pat} onBreath={setBreaths} center={med.mode === 'COUNTING' ? String((breaths % 10) + 1) : undefined} /></View>
          <Btn title="여기서 마치기" kind="soft" onPress={endMed} />
        </>
      );
      break;
    case 'MOOD':
      body = (
        <>
          <H1>명상을 마쳤어요</H1>
          <P muted>숨 {breaths}번 · 지금 마음은 어떤가요?</P>
          <View style={st.chips}>{AFTER_MOOD.map((m) => <Chip key={m.code} label={m.label} onPress={() => saveMood(m.code)} />)}</View>
        </>
      );
      break;
    case 'SMOKE_OK':
      body = (
        <>
          <H1>{'이제 담배\n피워도 좋습니다.'}</H1>
          <View style={{ flex: 1 }} />
          <Btn title="피우기" onPress={smoke} />
          <Btn title="명상 한 번 더 하고 정할게요" kind="soft" onPress={() => startMed()} />
          <Btn title="넣어 두기" kind="ghost" onPress={keep} />
        </>
      );
      break;
    case 'CHOOSE':
      body = (
        <>
          <H1>어떻게 할까요?</H1>
          <View style={{ flex: 1 }} />
          <Btn title="지금 피우기" onPress={smoke} />
          <Btn title={`조금 기다리기 (${minLabel(med.sec)} 명상)`} kind="soft" onPress={() => startMed()} />
          <Btn title="넣어 두기" kind="ghost" onPress={keep} />
        </>
      );
      break;
    case 'SMOKING':
      body = (
        <>
          <H1>담뱃불 붙이세요.</H1>
          <Text style={st.timer}>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</Text>
          <P muted style={{ textAlign: 'center' }}>{elapsed >= 50 ? '특별한 맛 없다면\n담뱃불 꺼도 좋습니다.' : elapsed >= 5 ? '배경음악이 흐르고 있어요' : '불 붙인 뒤 지난 시간'}</P>
          <View style={{ flex: 1 }} />
          <Btn title="다 피웠어요 · 꽁초 촬영" onPress={() => setStep('BUTT')} />
        </>
      );
      break;
    case 'BUTT':
      body = (
        <>
          <H1>{'다 피웠다면\n꽁초 촬영합니다.'}</H1>
          <Finder label="꽁초를 네모 안에" onShot={() => butt('DONE')} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn title="다 피웠어요" kind="soft" style={{ flex: 1 }} onPress={() => butt('DONE')} />
            <Btn title="중간에 껐어요" kind="soft" style={{ flex: 1 }} onPress={() => butt('STUBBED')} />
          </View>
        </>
      );
      break;
    case 'HELD':
      body = (
        <>
          <View style={{ flex: 1, justifyContent: 'center', gap: 22 }}>
            <Stamp big="참 잘" small="참았습니다" />
            <H1 style={{ textAlign: 'center' }}>참 잘 참았습니다.</H1>
          </View>
          <Card style={{ gap: 14 }}>
            <Text style={st.label}>이어지는 질문</Text>
            <Text style={st.q}>{'숨 한모금\n한 번 더 할까요?'}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn title="아니오" kind="soft" style={{ flex: 1 }} onPress={async () => { await call(`/smoking-events/${eid}/one-more`, 'PATCH', { one_more: false }); setStep('WELL'); }} />
              <Btn title="네" style={{ flex: 1 }} onPress={async () => { const r = await call(`/smoking-events/${eid}/one-more`, 'PATCH', { one_more: true, duration_sec: med.sec }); setSid(r?.session_id ?? null); setStep('ONE_MORE'); }} />
            </View>
            <P muted style={{ fontSize: 12.5 }}>{`네를 고르면 심호흡 3번을 하고 마쳐요`}</P>
          </Card>
        </>
      );
      break;
    case 'ONE_MORE':
      body = (
        <>
          <Text style={st.label}>숨 한모금 한 번 더 · 심호흡 3번</Text>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Orb pattern={DEEP} breaths={3} cueIn="가슴 깊이, 크게 들이마십니다" cueOut="천천히 길게 내쉽니다"
              onDone={async () => { if (sid) await call(`/meditation-sessions/${sid}`, 'PATCH', { actual_sec: 30, is_completed: true, breath_count: 3, after_mood: 'CALM' }); setStep('WELL'); }} />
          </View>
        </>
      );
      break;
    case 'WELL':
    default:
      body = (
        <>
          <View style={{ flex: 1, justifyContent: 'center', gap: 22 }}>
            <Stamp big="참 잘" small="하셨습니다" />
            <H1 style={{ textAlign: 'center' }}>참 잘 하셨습니다.</H1>
            <P muted style={{ textAlign: 'center' }}>{ratio ? `오늘 기록에 남겼어요 · 꽁초 ${ratio}` : '오늘 기록에 남겼어요'}</P>
          </View>
          <Btn title="오늘 집계 보기" onPress={() => router.replace('/(tabs)/records')} />
          <Btn title="홈으로" kind="ghost" onPress={() => router.replace('/(tabs)')} />
        </>
      );
  }

  const shooting = step === 'SHOOT_PACK' || step === 'SHOOT_ONE' || step === 'BUTT';
  const closePerm = async (allow: boolean) => {
    if (allow && Platform.OS !== 'web') await ImagePicker.requestCameraPermissionsAsync().catch(() => null);
    await setFlag('perm_camera_seen');
    setPermAsk(false);
  };
  return (
    <View style={{ flex: 1 }}>
    <Screen scroll={false} bg={step === 'HELD' || step === 'WELL' ? '#F4EFFF' : undefined}>
      {top}
      <ErrorText msg={err} />
      {body}
    </Screen>
      {shooting && permAsk ? (
        <View style={st.dim}>
          <View style={st.sheet}>
            <View style={st.sheetIcon}><Text style={{ fontSize: 22 }}>📷</Text></View>
            <Text style={st.sheetT}>{'담배와 꽁초를 찍으려면\n카메라가 필요해요'}</Text>
            <P muted>찍은 사진은 이 기기와 내 계정에만 저장되고, 다른 사람에게 보이지 않아요.</P>
            <Btn title="허용하기" onPress={() => closePerm(true)} />
            <Btn title="나중에" kind="ghost" onPress={() => closePerm(false)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  close: { fontFamily: F.body, color: C.muted, fontSize: 14 },
  label: { fontFamily: F.body, color: C.strong, fontWeight: '600', fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  finder: { flex: 1, minHeight: 220, borderRadius: 20, backgroundColor: '#2A2238', alignItems: 'center', justifyContent: 'center', padding: 24 },
  finderText: { color: '#CFC2F7', fontFamily: F.body, textAlign: 'center', lineHeight: 22 },
  shutter: { width: 74, height: 74, borderRadius: 37, borderWidth: 4, borderColor: C.acc, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  shutterIn: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.acc },
  dim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(42,34,56,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 28, gap: 12, width: '100%', maxWidth: 480, alignSelf: 'center' },
  sheetIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  sheetT: { fontFamily: F.title, fontSize: 22, fontWeight: '700', lineHeight: 30, color: C.ink },
  q: { fontFamily: F.title, fontSize: 24, fontWeight: '700', lineHeight: 32, color: C.ink },
  timer: { fontFamily: F.title, fontSize: 56, color: C.ink, textAlign: 'center', marginTop: 30 },
});
