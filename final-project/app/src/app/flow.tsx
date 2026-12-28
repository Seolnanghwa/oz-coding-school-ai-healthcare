import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { DEEP, MED_CUE_FIRST, MED_CUES, Orb, T33, type Pattern } from '../components/Orb';
import { ScienceCard } from '../components/ScienceCard';
import { Stamp } from '../components/Stamp';
import { Btn, Card, Chip, ErrorText, H1, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { useBgm } from '../lib/bgm';
import { AFTER_MOOD, MODE_LABEL } from '../lib/labels';
import { getFlag, setFlag } from '../lib/flags';
import { scanPhoto, takePhoto } from '../lib/photo';
import * as ImagePicker from 'expo-image-picker';
import { C, F } from '../lib/theme';
import { say, setVoiceEnabled } from '../lib/voice';

type Step = 'TAKE_PACK' | 'SHOOT_PACK' | 'SHOOT_ONE' | 'ASK_WANT' | 'DEEP' | 'ASK_EXTEND' | 'MED' | 'MOOD' | 'SMOKE_OK' | 'CHOOSE' |
  'SMOKING' | 'BUTT' | 'HELD' | 'ONE_MORE' | 'WELL';

const MED_SEC = 180; // 기본 설정을 못 불러왔을 때만 쓴다

const minLabel = (sec: number) => (sec % 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec / 60}분`);

const TOP_LABEL: Partial<Record<Step, string>> = {
  TAKE_PACK: '기록 · 1 / 3', SHOOT_PACK: '기록 · 2 / 3', SHOOT_ONE: '기록 · 3 / 3', DEEP: '', ASK_EXTEND: '3 / 3',
  SMOKING: '흡연 중', BUTT: '마무리',
};

function Cue({ label = '안내 멘트' }: { label?: string }) {
  return <Text style={st.cue}>🔈 {label}</Text>;
}
function Media({ label }: { label: string }) {
  return <View style={st.mediaBox}><Text style={[st.finderText, { color: C.muted }]}>{label}</Text></View>;
}
function Stat({ v, k }: { v: string; k: string }) {
  return (
    <View style={st.stat}>
      <Text style={st.statV}>{v}</Text>
      <Text style={st.close}>{k}</Text>
    </View>
  );
}
function Option({ title, sub, onPress, main }: { title: string; sub: string; onPress: () => void; main?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [st.opt, main && st.optMain, pressed && { opacity: 0.9 }]}>
      <Text style={[st.optT, main && { color: '#fff' }]}>{title}</Text>
      <Text style={[st.close, main && { color: '#EDE6FF' }]}>{sub}</Text>
    </Pressable>
  );
}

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
  const [med, setMed] = useState<{ mode: string; sec: number; code: string; pat: Pattern; bgm?: string | null; sync?: boolean }>({ mode: 'BREATHING', sec: MED_SEC, code: 'T33', pat: T33 });
  const [medPhase, setMedPhase] = useState<'in' | 'out'>('in');
  const [breaths, setBreaths] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [ratio, setRatio] = useState<string | null>(null);
  const [packMsg, setPackMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const medStart = useRef(0);
  const wanted = useRef<boolean | null>(null);
  const [typing, setTyping] = useState(false);
  const [newName, setNewName] = useState('');
  const [voiceOn, setVoiceOn] = useState(true);
  const [mood, setMood] = useState<string | null>(null);
  const [finish, setFinish] = useState<'DONE' | 'STUBBED'>('DONE');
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
      setMed({ mode: d.mode, sec: d.duration_sec || MED_SEC, code: d.pattern_code, pat, bgm: d.bgm_url, sync: d.bgm_breath_sync ?? true });
      if (typeof d.voice_on === 'boolean') setVoiceOn(d.voice_on);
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
  // 흐름 안 명상에도 내 배경음악을 반복 재생한다
  useBgm(med.mode === 'FREQUENCY' ? null : med.bgm, step === 'MED', med.sync ? (medPhase === 'in' ? 0.42 : 0.26) : 0.34);
  // 안내 음성: 화면마다 그 화면의 안내 문구를 읽는다
  useEffect(() => { setVoiceEnabled(voiceOn); }, [voiceOn]);
  useEffect(() => {
    const min = Math.round(med.sec / 60);
    const ext = [1, 3, 5, 7, 10, 15].includes(min) && med.sec % 60 === 0 ? `f09_${min}` : null;
    const V: Partial<Record<Step, (string | null)[]>> = {
      TAKE_PACK: ['f02'], SHOOT_PACK: ['f03'], SHOOT_ONE: ['f04', 'f04b'], ASK_WANT: ['f07a', 'f07b'],
      ASK_EXTEND: [ext, 'f09b'], MOOD: ['c04', 'c05'], SMOKE_OK: ['f10'], CHOOSE: ['f11'], SMOKING: ['f12a'],
      BUTT: ['f13'], HELD: ['f14a', 'f14b'], WELL: ['f15'],
    };
    const ids = V[step];
    if (ids) say(...ids);
  }, [step]);
  useEffect(() => { if (step === 'SMOKING' && elapsed === 50) say('f12b'); }, [step, elapsed]);
  // F-10: 3초 뒤 다음 안내(F-11)로
  useEffect(() => {
    if (step !== 'SMOKE_OK') return;
    const t = setTimeout(() => setStep('CHOOSE'), 3000);
    return () => clearTimeout(t);
  }, [step]);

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
  const saveMood = async (m: string, next = true) => {
    if (sid) await call(`/meditation-sessions/${sid}`, 'PATCH', { actual_sec: Math.round((Date.now() - medStart.current) / 1000), is_completed: true, breath_count: breaths, counting_rounds: med.mode === 'COUNTING' ? Math.floor(breaths / 10) : undefined, after_mood: m });
    if (next) setStep('SMOKE_OK');
  };
  // 누구와: 혼자 · 동료 · 친구 · 가족 · 저장해 둔 사람 · 직접 입력
  const BASIC = [['동료', 'COWORKER'], ['친구', 'FRIEND'], ['가족', 'FAMILY']];
  const withChips = [
    ...BASIC.map(([l]) => ({ key: l, label: l, id: comps.find((c) => c.nickname === l)?.id ?? null })),
    ...comps.filter((c) => !BASIC.some(([l]) => l === c.nickname)).map((c) => ({ key: `c${c.id}`, label: c.nickname, id: c.id })),
  ];
  const pickWith = async (label: string, id: number | null) => {
    let cid = id;
    if (cid == null) {
      const r = await call('/companions', 'POST', { nickname: label, relation: BASIC.find(([l]) => l === label)?.[1] ?? 'OTHER' });
      if (!r) return;
      cid = r.id as number;
      setComps((cs) => [...cs, { id: cid, nickname: label }]);
    }
    setPicked((p) => (p.includes(cid!) ? p.filter((x) => x !== cid) : [...p, cid!]));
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
      <Text style={st.close}>{TOP_LABEL[step] ?? (err ? '' : eid ? '기록 중' : '시작하는 중')}{step === 'DEEP' ? ` ${Math.min(breaths + 1, 3)} / 3` : ''}</Text>
    </View>
  );

  // 촬영: 카메라로 찍고 다음으로. 담뱃갑은 글자를 읽어 제품을 기록한다
  const Finder = ({ label, onShot, scan, slim }: { label: string; onShot: () => void; scan?: 'PACK'; slim?: boolean }) => (
    <>
      <View style={st.finder}>
        {slim ? <View style={st.slim} /> : <View style={st.box} />}
        <Text style={st.finderText}>{busy ? '사진을 읽는 중…' : label}</Text>
      </View>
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
      body = (
        <>
          <Cue />
          <H1>담뱃갑 꺼내세요.</H1>
          <Media label="모션그래픽 · 영상 자리 (담뱃갑을 꺼내는 손)" />
          <Btn title="꺼냈어요" onPress={() => setStep('SHOOT_PACK')} />
        </>
      );
      break;
    case 'SHOOT_PACK':
      body = (
        <>
          <Cue />
          <H1>담뱃갑 촬영합니다.</H1>
          <Finder label="네모 안에 담뱃갑이 들어오게" scan="PACK" onShot={() => setStep('SHOOT_ONE')} />
          <Text style={[st.close, { textAlign: 'center' }]}>이미 꺼내 두었다면 홈에서 바로 이 화면으로 와요</Text>
        </>
      );
      break;
    case 'SHOOT_ONE':
      body = (
        <>
          <Cue />
          <H1>{'담배 한 개비 꺼냅니다.\n한 개비 촬영하세요.'}</H1>
          {packMsg ? <Text style={st.label}>{packMsg}</Text> : null}
          <Finder label="한 개비를 세로 선 안에" slim onShot={async () => { await saveCompanions(); setStep('ASK_WANT'); }} />
          <Text style={st.label}>누구와 함께인가요?</Text>
          <View style={st.chips}>
            <Chip label="혼자" on={!picked.length} onPress={() => setPicked([])} />
            {withChips.map((c) => <Chip key={c.key} label={c.label} on={c.id != null && picked.includes(c.id)} onPress={() => pickWith(c.label, c.id)} />)}
            <Chip label="직접 입력" on={typing} onPress={() => setTyping(!typing)} />
          </View>
          {typing ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[st.input, { flex: 1 }]} placeholder="예: 김 과장" value={newName} onChangeText={setNewName} placeholderTextColor="#A79FBA" />
              <Btn title="추가" kind="soft" onPress={async () => { if (newName.trim()) { await pickWith(newName.trim(), null); setNewName(''); setTyping(false); } }} />
            </View>
          ) : null}
          <Btn title="담배를 넣었습니다. 나중에 피겠습니다." kind="ghost" onPress={async () => { await saveCompanions(); keep(); }} />
        </>
      );
      break;
    case 'ASK_WANT':
      body = (
        <>
          <Cue />
          <H1>{'담배\n피우고 싶으신가요?'}</H1>
          <Cue label="이어지는 멘트" />
          <P>{'피우고 싶다면 잠시 멈추고,\n심호흡 3번 하고 피우겠습니다.'}</P>
          <View style={{ flex: 1 }} />
          <Btn title="네, 피우고 싶어요" onPress={() => { wanted.current = true; setStep('DEEP'); }} />
          <Btn title="아니요, 숨만 고를래요" kind="soft" onPress={() => { wanted.current = false; setStep('DEEP'); }} />
        </>
      );
      break;
    case 'DEEP':
      body = (
        <>
          <Text style={st.h2}>심호흡 3번</Text>
          <View style={st.media}>
            <Orb voice={voiceOn} pattern={DEEP} breaths={3} size={130} cueSize={19} onBreath={setBreaths} cueIn="가슴 깊이 아랫배까지, 크게 들이마십니다" cueOut="가슴 속 찌꺼기까지, 천천히 내쉽니다"
              onDone={async () => { await call(`/smoking-events/${eid}/craving`, 'PATCH', { wants_to_smoke: wanted.current, deep_breath_done: true }); setStep('ASK_EXTEND'); }} />
          </View>
          <Text style={[st.close, { textAlign: 'center' }]}>들숨 3초 · 날숨 7초</Text>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
            <Chip label={voiceOn ? '🔈 음성 안내 켬' : '🔇 음성 안내 끔'} on={voiceOn} onPress={() => setVoiceOn(!voiceOn)} />
            <Chip label="♪ 배경음악 없음" />
          </View>
        </>
      );
      break;
    case 'ASK_EXTEND':
      body = (
        <>
          <Text style={st.close}>심호흡 3번을 마쳤어요</Text>
          <Cue />
          <H1>{`이어서 ${minLabel(med.sec)}\n더 지속할까요?`}</H1>
          <P muted>내가 정해 둔 명상으로 이어져요 · {MODE_LABEL[med.mode] ?? '호흡 명상'} {minLabel(med.sec)}</P>
          <View style={{ flex: 1 }} />
          <Btn title={`네, ${minLabel(med.sec)} 더 이어가기`} onPress={async () => { await call(`/smoking-events/${eid}/extend`, 'PATCH', { extended: true }); startMed(); }} />
          <Btn title="아니오, 여기서 멈추기" kind="soft" onPress={async () => { await call(`/smoking-events/${eid}/extend`, 'PATCH', { extended: false }); setStep('CHOOSE'); }} />
        </>
      );
      break;
    case 'MED':
      body = (
        <>
          <Text style={st.label}>{MODE_LABEL[med.mode] ?? '호흡 명상'} · {med.pat.label ? `${med.pat.label} · ` : ''}남은 {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text>
          <View style={{ flex: 1, justifyContent: 'center' }}><Orb voice={voiceOn} pattern={med.pat} onBreath={setBreaths} onPhase={setMedPhase} size={140} cues={MED_CUES} cueFirst={MED_CUE_FIRST} cueSize={26} count={med.mode === 'COUNTING'} /></View>
          {med.mode === 'COUNTING' ? <Text style={[st.close, { textAlign: 'center' }]}>내쉴 때마다 하나씩</Text> : null}
          <Btn title="마치기" kind="soft" onPress={endMed} />
        </>
      );
      break;
    case 'MOOD': {
      const usedMin = Math.max(1, Math.round((Date.now() - medStart.current) / 60000));
      body = (
        <>
          <H1>{'명상을 마쳤어요\n수고하셨습니다.'}</H1>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stat v={`${usedMin}분`} k="명상 시간" />
            <Stat v={`${breaths}`} k="숨" />
            {med.mode === 'COUNTING' ? <Stat v={`${Math.floor(breaths / 10)}바퀴`} k="열씩 세기" /> : null}
          </View>
          <ScienceCard seed={Math.floor(medStart.current / 1000)} />
          <Text style={st.label}>지금 마음은 어떤가요?</Text>
          <View style={st.chips}>{AFTER_MOOD.map((m) => <Chip key={m.code} label={m.label} on={mood === m.code} onPress={() => setMood(m.code)} />)}</View>
          <View style={{ flex: 1 }} />
          <Btn title="다음" disabled={!mood} onPress={() => saveMood(mood!)} />
          <Btn title="여기서 마치기" kind="soft" onPress={async () => { await saveMood(mood ?? 'CALM', false); keep(); }} />
        </>
      );
      break;
    }
    case 'SMOKE_OK':
      body = (
        <>
          <Text style={st.close}>명상을 마쳤어요</Text>
          <Cue />
          <H1>{'이제 담배\n피워도 좋습니다.'}</H1>
          <P muted>3초 뒤 다음 안내로 넘어가요</P>
          <View style={{ flex: 1 }} />
          <Btn title="다음" onPress={() => setStep('CHOOSE')} />
        </>
      );
      break;
    case 'CHOOSE':
      body = (
        <>
          <Cue />
          <Text style={st.lead}>그러나 조금 더 기다렸다가 피워도 된다면, 나중에 피도록 넣어 두셔도 좋습니다.</Text>
          <View style={{ flex: 1 }} />
          <Option title="지금 불 붙이기" sub="아직 꺼내지 않았다면 촬영부터" onPress={smoke} />
          <Option title="조금 더 기다리기" sub="명상 한 번 더 하고 정할게요" onPress={() => startMed()} />
          <Option title="다시 넣어 두기" sub="나중에 피울게요" main onPress={keep} />
        </>
      );
      break;
    case 'SMOKING':
      body = (
        <>
          <View style={{ alignSelf: 'flex-start' }}><Chip label="♪ 잔잔한 피아노 · 5초 뒤 시작" /></View>
          <Cue />
          <H1>담뱃불 붙이세요.</H1>
          <Text style={st.timer}>{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</Text>
          <Text style={[st.close, { textAlign: 'center' }]}>불 붙인 뒤 지난 시간</Text>
          {elapsed >= 50 ? (
            <View style={st.after}>
              <Text style={st.close}>50초 뒤 안내</Text>
              <Text style={st.q}>특별한 맛 없다면 담뱃불 꺼도 좋습니다.</Text>
            </View>
          ) : null}
          <View style={{ flex: 1 }} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn title="다 피웠어요" style={{ flex: 1 }} onPress={() => { setFinish('DONE'); setStep('BUTT'); }} />
            <Btn title="중간에 껐어요" kind="soft" style={{ flex: 1 }} onPress={() => { setFinish('STUBBED'); setStep('BUTT'); }} />
          </View>
        </>
      );
      break;
    case 'BUTT':
      body = (
        <>
          <Cue />
          <H1>{'다 피웠다면\n꽁초 촬영합니다.'}</H1>
          <Finder label="남은 길이가 보이게" slim onShot={() => butt(finish)} />
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
            <Chip label="다 피웠어요" on={finish === 'DONE'} onPress={() => setFinish('DONE')} />
            <Chip label="중간에 껐어요" on={finish === 'STUBBED'} onPress={() => setFinish('STUBBED')} />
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
            <Orb voice={voiceOn} pattern={DEEP} breaths={3} size={140} cueSize={19} cueIn="가슴 깊이 아랫배까지, 크게 들이마십니다" cueOut="가슴 속 찌꺼기까지, 천천히 내쉽니다"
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
  cue: { fontFamily: F.body, fontSize: 12.5, fontWeight: '600', color: C.strong },
  h2: { fontFamily: F.title, fontSize: 24, fontWeight: '700', color: C.ink },
  lead: { fontFamily: F.title, fontSize: 24, fontWeight: '700', lineHeight: 34, color: C.ink },
  media: { flex: 1, borderRadius: 20, backgroundColor: '#F4EFFF', alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  mediaBox: { flex: 1, minHeight: 220, borderRadius: 20, backgroundColor: '#EFE9FB', borderWidth: 1, borderStyle: 'dashed', borderColor: '#CFC6E3', alignItems: 'center', justifyContent: 'center', padding: 20 },
  slim: { position: 'absolute', width: 34, top: 30, bottom: 50, borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CFC2F7' },
  box: { position: 'absolute', left: 40, right: 40, top: 30, bottom: 50, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CFC2F7' },
  input: { height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 12, fontFamily: F.body, fontSize: 15, color: C.ink },
  stat: { flex: 1, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 12, gap: 2 },
  statV: { fontFamily: F.title, fontSize: 22, fontWeight: '700', color: C.ink },
  opt: { borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 16, gap: 4 },
  optMain: { backgroundColor: C.acc, borderColor: C.acc },
  optT: { fontFamily: F.body, fontSize: 17, fontWeight: '700', color: C.ink },
  after: { padding: 14, borderRadius: 14, backgroundColor: C.soft, gap: 4 },
  q: { fontFamily: F.title, fontSize: 24, fontWeight: '700', lineHeight: 32, color: C.ink },
  timer: { fontFamily: F.title, fontSize: 56, color: C.ink, textAlign: 'center', marginTop: 30 },
});
