import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FreqPlayer } from '../components/FreqPlayer';
import { DEEP, MED_CUE_FIRST, MED_CUES, Orb, T33, type Pattern } from '../components/Orb';
import { ScienceCard } from '../components/ScienceCard';
import { Btn, Chip, H1, Screen } from '../components/ui';
import { api } from '../lib/api';
import { useBgm } from '../lib/bgm';
import { freqSessionSec, loadFreqPrefs, singleHz, type FreqKind } from '../lib/freqPrefs';
import { AFTER_MOOD, MODE_LABEL } from '../lib/labels';
import { C, F } from '../lib/theme';
import { say, setVoiceEnabled } from '../lib/voice';

/** M-04 호흡 · M-05 호흡세기 · M-06 주파수 명상 재생, M-07 명상을 마쳤어요 (UX 캔버스 Med_Breath · Med_Count · Med_Freq · Med_Done) */
export default function Meditate() {
  const q = useLocalSearchParams<{ mode?: string; sec?: string; code?: string; kind?: string; band?: string; hz?: string; preset?: string }>();
  const mode = q.mode ?? 'BREATHING';
  // 주파수 명상: 주소에 없으면 지난번에 고른 방식(한 가지 파장 · 흐름)을 쓴다. 흐름은 원본 길이 그대로
  const [fp] = useState(loadFreqPrefs);
  const fKind = (q.kind ?? fp.kind) as FreqKind;
  const fHz = q.hz ? Number(q.hz) : singleHz(q.band ?? fp.band, fp.customHz, fp.bandHz);
  const fPreset = q.preset ?? fp.preset;
  const total = mode === 'FREQUENCY' && fKind === 'flow' ? freqSessionSec({ kind: 'flow', preset: fPreset, min: 0, custom: '' }) : Number(q.sec ?? 300);
  const [pat, setPat] = useState<Pattern>(mode === 'DEEP_BREATH' ? DEEP : T33);
  const [info, setInfo] = useState<any>(null);
  const [sid, setSid] = useState<number | null>(null);
  const [left, setLeft] = useState(total);
  const [breaths, setBreaths] = useState(0);
  const [paused, setPaused] = useState(false);
  const [voice, setVoice] = useState(true);
  const [done, setDone] = useState(false);
  // 주파수 명상은 들어가기 전에 깊은 심호흡 세 번을 먼저 한다
  const [warm, setWarm] = useState(mode === 'FREQUENCY');
  const [mood, setMood] = useState<string | null>(null);
  const used = useRef(0);
  const [seed] = useState(() => Math.floor(Date.now() / 1000));
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  // 배경음악: 명상하는 동안 반복 재생, '호흡 템포에 맞춰 재생'이면 들숨에 조금 커지고 날숨에 잦아든다
  const sync = info?.bgm_breath_sync ?? true;
  useBgm(mode === 'FREQUENCY' ? null : info?.bgm_url, !!info?.bgm_url && !paused && !done, sync ? (phase === 'in' ? 0.42 : 0.26) : 0.34);

  useEffect(() => {
    api('/breathing-patterns').then((r) => {
      const p = r.items.find((x: any) => x.code === (mode === 'DEEP_BREATH' ? 'DEEP' : q.code ?? 'T33'));
      if (p) setPat(p);
    }).catch(() => {});
    api('/meditation/home').then((h) => { setInfo(h.default); setVoice(h.default.voice_on); }).catch(() => {});
    api('/meditation-sessions', { body: { trigger_type: 'MANUAL', mode, pattern_code: q.code ?? 'T33', planned_sec: total } })
      .then((r) => setSid(r.session_id)).catch(() => {});
  }, []);

  useEffect(() => {
    if (paused || done || warm) return;
    const t = setInterval(() => {
      used.current += 1;
      setLeft((v) => (v <= 1 ? 0 : v - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [paused, done, warm]);
  useEffect(() => { if (left === 0) setDone(true); }, [left]);

  // 안내 음성
  useEffect(() => { setVoiceEnabled(voice); }, [voice]);
  const firstPause = useRef(true);
  useEffect(() => {
    if (firstPause.current) { firstPause.current = false; return; }
    // 이어 할 때 호흡 명상은 구슬이 바로 안내 문구를 읽으므로 '다시 이어갑니다'는 주파수 명상에서만
    if (!done) { if (paused) say('c02'); else if (mode === 'FREQUENCY') say('c03'); }
  }, [paused]);
  useEffect(() => { if (done) say(mode === 'FREQUENCY' ? 'q07' : 'c04', mode === 'FREQUENCY' ? null : 'c05'); }, [done]);
  const save = async (m: string | null) => {
    if (sid) await api(`/meditation-sessions/${sid}`, { method: 'PATCH', body: { actual_sec: used.current, is_completed: true, breath_count: breaths, counting_rounds: mode === 'COUNTING' ? Math.floor(breaths / 10) : undefined, after_mood: m ?? undefined } }).catch(() => {});
  };

  if (done) {
    const mins = Math.max(1, Math.round(used.current / 60));
    return (
      <Screen>
        <H1>{'명상을 마쳤어요\n수고하셨습니다.'}</H1>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={st.stat}><Text style={st.statV}>{mins}분</Text><Text style={st.small}>명상 시간</Text></View>
          <View style={st.stat}><Text style={st.statV}>{breaths}</Text><Text style={st.small}>숨</Text></View>
          {mode === 'COUNTING' ? <View style={st.stat}><Text style={st.statV}>{Math.floor(breaths / 10)}바퀴</Text><Text style={st.small}>열씩 세기</Text></View> : null}
        </View>
        <ScienceCard seed={seed} />
        <Text style={st.tag}>지금 마음은 어떤가요?</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {AFTER_MOOD.map((m) => <Chip key={m.code} label={m.label} on={mood === m.code} onPress={() => setMood(m.code)} />)}
        </View>
        <View style={{ flex: 1 }} />
        <Btn title="다음" disabled={!mood} onPress={async () => { await save(mood); router.replace('/(tabs)/meditation'); }} />
        <Btn title="여기서 마치기" kind="soft" onPress={async () => { await save(mood); router.replace('/(tabs)'); }} />
      </Screen>
    );
  }

  const inS = Math.round((pat.inhale_ms + pat.hold_top_ms) / 1000);
  const outS = Math.round((pat.exhale_ms + pat.hold_bottom_ms) / 1000);
  if (mode === 'FREQUENCY' && warm) {
    return (
      <Screen scroll={false}>
        <View style={st.top}>
          <Pressable accessibilityRole="button" onPress={() => router.back()}><Text style={st.link}>나가기</Text></Pressable>
          <Text style={st.small}>주파수 명상 준비</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <H1 style={{ textAlign: 'center' }}>{'들어가기 전에\n깊은 심호흡 세 번'}</H1>
          <Orb voice={voice} pattern={DEEP} breaths={3} size={140} cueSize={19} onDone={() => setWarm(false)}
            cueIn="가슴 깊이 아랫배까지, 크게 들이마십니다" cueOut="가슴 속 찌꺼기까지, 천천히 내쉽니다" />
        </View>
      </Screen>
    );
  }

  if (mode === 'FREQUENCY') {
    return (
      <Screen>
        <View style={st.top}>
          <Pressable accessibilityRole="button" onPress={() => setDone(true)}><Text style={st.link}>마치기</Text></Pressable>
          <Text style={st.small}>주파수 명상  남은 {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text>
        </View>
        <FreqPlayer totalSec={total} paused={paused} kind={fKind} hz={fHz} preset={fPreset} onComplete={() => setDone(true)} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn title={paused ? '이어 하기' : '잠시 멈춤'} kind="soft" style={{ flex: 1 }} onPress={() => setPaused(!paused)} />
          <Btn title={voice ? '🔈 안내 음성 켬' : '🔇 안내 음성 끔'} kind="ghost" style={{ flex: 1 }} onPress={() => setVoice(!voice)} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <View style={st.top}>
        <Pressable accessibilityRole="button" onPress={() => setDone(true)}><Text style={st.link}>마치기</Text></Pressable>
        <Text style={st.small}>{MODE_LABEL[mode] ?? '명상'}  남은 {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text>
      </View>
      {mode === 'COUNTING' ? <Text style={[st.small, { textAlign: 'center' }]}>내 설정 · 들숨 {inS}초 · 날숨 {outS}초 · 하나에서 열까지</Text> : null}
      <View style={st.stage}>
        {paused ? (
          <View style={st.paused}><Text style={st.pausedT}>잠시 멈춤</Text></View>
        ) : (
          <Orb voice={voice} pattern={pat} onBreath={setBreaths} onPhase={setPhase} size={150} startAt={breaths}
            cueIn="가슴 깊이 아랫배까지, 크게 들이마십니다" cueOut="가슴 속 찌꺼기까지, 천천히 내쉽니다"
            cues={mode === 'DEEP_BREATH' ? undefined : MED_CUES} cueFirst={mode === 'DEEP_BREATH' ? undefined : MED_CUE_FIRST}
            cueSize={mode === 'DEEP_BREATH' ? 19 : 26} count={mode === 'COUNTING'} />
        )}
      </View>
      <Text style={[st.small, { textAlign: 'center' }]}>
        {mode === 'COUNTING' ? '내쉴 때마다 하나씩' : mode === 'FREQUENCY' ? '이어폰으로 들으면 더 좋아요 · 운전 중에는 쓰지 마세요' : `들숨 ${inS}초 · 날숨 ${outS}초`}
      </Text>
      <Text style={[st.small, { textAlign: 'center' }]}>♪ {info?.bgm_title ?? '배경음악 없음'}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn title={paused ? '이어 하기' : '잠시 멈춤'} kind="soft" style={{ flex: 1 }} onPress={() => setPaused(!paused)} />
        <Btn title={voice ? '🔈 안내 음성 켬' : '🔇 안내 음성 끔'} kind="ghost" style={{ flex: 1 }} onPress={() => setVoice(!voice)} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { fontFamily: F.body, fontSize: 15, fontWeight: '600', color: C.strong },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  tag: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong, marginTop: 6 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  paused: { width: 200, height: 200, borderRadius: 100, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  pausedT: { fontFamily: F.title, fontSize: 20, color: C.strong },
  stat: { flex: 1, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 12, gap: 2 },
  statV: { fontFamily: F.title, fontSize: 22, fontWeight: '700', color: C.ink },
});
