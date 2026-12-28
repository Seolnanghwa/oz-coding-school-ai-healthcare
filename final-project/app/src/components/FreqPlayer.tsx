import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';

import { FADE, LEVEL, type NoiseType, type WaveMode } from '../lib/freq/constants';
import { bandOf, beatAt, scaleCurve, type CurvePoint } from '../lib/freq/curve';
import { SoundSession } from '../lib/freq/engine';
import { AUDIBLE_MIN, BANDS, CARRIER_RANGE, CARRIERS, FLOWS, LOW_CARRIER, loadFreqPrefs, saveFreqPrefs, type FreqKind } from '../lib/freqPrefs';
import { C, F } from '../lib/theme';
import { Chip } from './ui';
import { say } from '../lib/voice';

const GUIDE_TEXT: Record<string, string> = {
  GAMMA: '감마파입니다. 또렷하게 깨어 몰입합니다.',
  BETA: '베타파입니다. 차분하게 집중합니다.',
  ALPHA: '알파파입니다. 몸이 편안해지고 숨이 느려집니다.',
  THETA: '세타파입니다. 생각이 가라앉고 고요해집니다.',
  DELTA: '델타파입니다. 아무것도 하지 않고 그대로 머뭅니다.',
};
type Guide = 'FULL' | 'LIGHT' | 'PURE';
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * M-06 주파수 명상. 소리는 gyeol 원본의 소리 엔진(lib/freq)을 그대로 쓴다:
 * 바이노럴(왼쪽 기준음 - 뇌파/2, 오른쪽 + 뇌파/2) · 아이소크로닉(기준음 크기를 뇌파 속도로 0~1 출렁임),
 * 곡선을 따라 점 사이를 직선으로 옮겨 가고, 핑크·브라운 소음을 이음매 없이 반복한다.
 */
export function FreqPlayer({ totalSec, paused, kind, hz: singleHzValue, preset, onComplete, onUnavailable }: {
  totalSec: number; paused: boolean; kind: FreqKind; hz: number; preset: string; onComplete: () => void; onUnavailable?: () => void;
}) {
  // 지난번에 고른 소리 설정을 그대로 불러온다(바꾸면 바로 저장)
  const [init] = useState(loadFreqPrefs);
  const [wave, setWave] = useState<WaveMode>(init.wave);
  const [carrier, setCarrier] = useState(init.carrier);
  // 기준음 직접 조절: 막대를 움직이는 동안은 숫자만 바뀌고, 손을 멈추면 0.4초 뒤 소리에 반영(끌 때마다 다시 시작하지 않게)
  const [customOn, setCustomOn] = useState(!CARRIERS.includes(init.carrier));
  const [draft, setDraft] = useState(init.carrier);
  useEffect(() => {
    if (draft === carrier) return;
    const t = setTimeout(() => setCarrier(draft), 400);
    return () => clearTimeout(t);
  }, [draft, carrier]);
  const pickCarrier = (c: number) => { setCustomOn(false); setDraft(c); setCarrier(c); };
  const nudge = (d: number) => setDraft((v) => Math.min(CARRIER_RANGE.max, Math.max(CARRIER_RANGE.min, v + d)));
  const [noise, setNoise] = useState<NoiseType>(init.noise);
  const [guide, setGuide] = useState<Guide>(init.guide);
  const [vol, setVol] = useState(init.vol);
  const [pos, setPos] = useState(0);
  useEffect(() => { saveFreqPrefs({ wave, carrier, noise, guide, vol }); }, [wave, carrier, noise, guide, vol]);
  // 웹 브라우저의 소리 기능이 있어야 주파수를 만들 수 있다(폰 앱용 소리 엔진은 다음 단계)
  const scope = globalThis as typeof globalThis & { AudioContext?: unknown; webkitAudioContext?: unknown };
  const unavailable = !scope.AudioContext && !scope.webkitAudioContext;
  const session = useRef<SoundSession | null>(null);
  const done = useRef(onComplete);
  useEffect(() => { done.current = onComplete; }, [onComplete]);

  // 한 가지 파장: 처음부터 끝까지 같은 뇌파 / 흐름(원본): 정해진 곡선을 시간 그대로
  const flow = FLOWS.find((f) => f.code === preset) ?? FLOWS[0];
  const sb = bandOf(singleHzValue);
  const single = { hz: singleHzValue, label: sb.label.replace('파', ''), phase: BANDS.find((b) => b.code === sb.band)?.phase ?? '' };
  const points: CurvePoint[] = useMemo(() => (kind === 'single'
    ? [{ timeSec: 0, beatHz: single.hz }, { timeSec: totalSec, beatHz: single.hz }]
    : scaleCurve(flow.points.map((p) => ({ timeSec: p.t, beatHz: p.hz })), totalSec)
  ), [kind, single.hz, flow, totalSec]);
  const labels = kind === 'single' ? [single.phase, single.phase] : flow.points.map((p) => p.label);

  const config = () => ({
    durationSec: totalSec, waveMode: wave, carrierHz: carrier, points,
    noiseType: noise, noiseVolume: LEVEL.defaultNoiseVolume * vol, toneVolume: vol,
  });

  // 처음 시작 · 기준음이나 곡선이 바뀌면 지금 자리에서 다시 시작
  useEffect(() => {
    if (unavailable) { onUnavailable?.(); return; }
    const s = new SoundSession(() => { session.current = null; done.current(); });
    try {
      s.start({ ...config(), startOffsetSec: session.current?.snapshot().elapsedSec ?? pos });
      session.current?.stop(FADE.stopButton);
      session.current = s;
      if (paused) s.pause();
    } catch {
      onUnavailable?.();
    }
    return () => { s.stop(FADE.leaveScreen); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carrier, points]);

  // 도중에 바꾸는 것은 끊지 않고 부드럽게
  useEffect(() => { session.current?.setWaveMode(wave); }, [wave]);
  useEffect(() => { session.current?.setNoise(noise, LEVEL.defaultNoiseVolume * vol); session.current?.setToneVolume(vol); }, [noise, vol]);
  useEffect(() => { if (paused) session.current?.pause(); else session.current?.resume(); }, [paused]);

  // 화면에 지금 자리 표시
  useEffect(() => {
    const t = setInterval(() => { const s = session.current; if (s) setPos(s.snapshot().elapsedSec); }, 250);
    return () => clearInterval(t);
  }, []);

  const hz = beatAt(points, pos);
  const band = bandOf(hz);
  const nextIdx = Math.max(0, points.findIndex((p) => p.timeSec > pos));
  // 안내 음성: 시작할 때 한 번(바이노럴이면 이어폰 안내 포함), 파장 구간이 바뀔 때마다 그 구간을 읽는다
  const spoke = useRef(false);
  useEffect(() => {
    if (guide === 'PURE') return;
    const ids: Record<string, [string, string]> = { GAMMA: ['q02', 'q12'], BETA: ['q03', 'q13'], ALPHA: ['q04', 'q14'], THETA: ['q05', 'q15'], DELTA: ['q06', 'q16'] };
    const id = ids[band.band]?.[guide === 'FULL' ? 0 : 1];
    if (!spoke.current) { spoke.current = true; say(wave === 'binaural' ? 'q01' : null, id); } else say(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [band.band, guide]);
  const phaseLabel = labels[nextIdx === 0 && pos > 0 ? labels.length - 1 : nextIdx] ?? '';

  return (
    <View style={{ gap: 14 }}>
      {wave === 'binaural' ? <View style={st.ear} accessibilityRole="alert">
        <Text style={st.earIcon}>🎧</Text>
        <Text style={st.earT}>이어폰·(오버이어)헤드폰을 끼고 들어 주세요</Text>
      </View> : null}
      <View style={st.bands}>
        {BANDS.map((b, i) => (
          <View key={b.code} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[st.band, band.band === b.code && st.bandOn]}>
              <Text style={[st.bandT, band.band === b.code && st.bandTOn]}>{b.label}</Text>
              <Text style={[st.bandHz, band.band === b.code && st.bandTOn]}>{b.hz}Hz</Text>
            </View>
            {i < BANDS.length - 1 ? <Text style={st.arrow}>›</Text> : null}
          </View>
        ))}
      </View>

      <View style={st.now}>
        <Text style={st.small}>지금 · {phaseLabel}</Text>
        <Text style={st.hz}>{hz.toFixed(1)}<Text style={st.hzU}> Hz</Text>  <Text style={st.bandName}>{band.label}</Text></Text>
        {guide === 'FULL' ? <Text style={st.guide}>{GUIDE_TEXT[band.band]}</Text> : guide === 'LIGHT' ? <Text style={st.guide}>{band.label}</Text> : null}
      </View>

      <Text style={[st.small, { textAlign: 'center' }]}>{kind === 'single' ? `한 가지 파장 · ${single.hz}Hz ${sb.label}` : `${flow.title} · ${flow.desc}`}</Text>
      <CurveGraph points={points} pos={pos} total={totalSec} />

      <View style={st.waveBox}>
        <Text style={st.small}>출렁임 · 기준음 {carrier}Hz</Text>
        <Wave beat={hz} running={!paused && !unavailable} />
      </View>

      {unavailable ? <Text style={st.warn}>이 기기에서는 주파수 소리를 낼 수 없어요. 폰이나 컴퓨터의 브라우저에서 열어 주세요.</Text> : null}

      <Group label="소리 방식">
        <Chip label="바이노럴" on={wave === 'binaural'} onPress={() => setWave('binaural')} />
        <Chip label="아이소크로닉" on={wave === 'isochronic'} onPress={() => setWave('isochronic')} />
      </Group>
      <Group label="기준음">
        {CARRIERS.map((c) => <Chip key={c} label={`${c}Hz`} on={!customOn && carrier === c} onPress={() => pickCarrier(c)} />)}
        <Chip label="직접" on={customOn} onPress={() => setCustomOn(true)} />
      </Group>
      {customOn ? (
        <View style={st.custom}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable accessibilityRole="button" accessibilityLabel="기준음 1Hz 낮추기" onPress={() => nudge(-1)} style={st.step}><Text style={st.stepT}>−</Text></Pressable>
            <Text style={st.customV}>{draft}<Text style={st.hzU}> Hz</Text></Text>
            <Pressable accessibilityRole="button" accessibilityLabel="기준음 1Hz 높이기" onPress={() => nudge(1)} style={st.step}><Text style={st.stepT}>+</Text></Pressable>
          </View>
          <Slider value={(draft - CARRIER_RANGE.min) / (CARRIER_RANGE.max - CARRIER_RANGE.min)}
            onChange={(v) => setDraft(Math.round(CARRIER_RANGE.min + v * (CARRIER_RANGE.max - CARRIER_RANGE.min)))} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={st.small}>{CARRIER_RANGE.min}Hz</Text><Text style={st.small}>{CARRIER_RANGE.max}Hz</Text></View>
        </View>
      ) : null}
      {draft < LOW_CARRIER ? <Text style={st.lowNote}>🎧 {draft < AUDIBLE_MIN ? '20Hz보다 낮은 기준음은 귀에 거의 들리지 않을 수 있어요. ' : ''}100Hz보다 낮은 소리는 오버이어 헤드폰이나 귀를 막는 커널형 이어폰으로 들어 주세요. 귀에 걸치는 오픈형 이어폰은 소리가 잘 안 들릴 수 있어요.</Text> : null}
      <Group label="배경 소리">
        <Chip label="핑크 소음" on={noise === 'pink'} onPress={() => setNoise('pink')} />
        <Chip label="브라운 소음" on={noise === 'brown'} onPress={() => setNoise('brown')} />
        <Chip label="없음" on={noise === 'none'} onPress={() => setNoise('none')} />
      </Group>
      <Group label="안내">
        <Chip label="풀 가이드" on={guide === 'FULL'} onPress={() => setGuide('FULL')} />
        <Chip label="라이트" on={guide === 'LIGHT'} onPress={() => setGuide('LIGHT')} />
        <Chip label="순수 주파수" on={guide === 'PURE'} onPress={() => setGuide('PURE')} />
      </Group>
      <View style={{ gap: 6 }}>
        <Text style={st.label}>소리 크기</Text>
        <Slider value={vol} onChange={setVol} />
      </View>
      <Text style={[st.small, { textAlign: 'center' }]}>운전 중에는 쓰지 마세요</Text>
    </View>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.label}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{children}</View>
    </View>
  );
}

/** 시간에 따른 뇌파 곡선과 지금 자리 */
function CurveGraph({ points, pos, total }: { points: CurvePoint[]; pos: number; total: number }) {
  const [w, setW] = useState(320);
  const H = 110; const pad = 6;
  const lo = Math.log(2); const hi = Math.log(55);
  const y = (hz: number) => pad + (1 - (Math.log(Math.max(2, hz)) - lo) / (hi - lo)) * (H - pad * 2);
  const x = (t: number) => pad + (t / Math.max(1, total)) * (w - pad * 2);
  const line = points.map((p) => `${x(p.timeSec)},${y(p.beatHz)}`).join(' ');
  const area = `M${x(0)},${H} L${points.map((p) => `${x(p.timeSec)},${y(p.beatHz)}`).join(' L')} L${x(total)},${H} Z`;
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={st.graph}>
      <Svg width={w} height={H}>
        <Path d={area} fill="#EDE6FC" />
        <Polyline points={line} fill="none" stroke={C.acc} strokeWidth={2} />
        <Line x1={x(pos)} y1={0} x2={x(pos)} y2={H} stroke={C.strong} strokeWidth={1} strokeDasharray="3,3" />
        <Circle cx={x(pos)} cy={y(beatAt(points, pos))} r={5} fill={C.strong} />
      </Svg>
      <View style={st.axis}><Text style={st.small}>0:00</Text><Text style={st.small}>{fmt(pos)}</Text><Text style={st.small}>{fmt(total)}</Text></View>
    </View>
  );
}

/** 기준음이 뇌파 속도로 출렁이는 모습(속도는 눈에 보이게 줄여서) */
function Wave({ beat, running }: { beat: number; running: boolean }) {
  const [w, setW] = useState(320);
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setPhase((p) => p + 0.12 * Math.min(4, beat / 6)), 60);
    return () => clearInterval(t);
  }, [running, beat]);
  const H = 44;
  const cycles = 2 + Math.min(10, beat / 4);
  const d = Array.from({ length: 81 }, (_, i) => {
    const px = (i / 80) * w;
    const py = H / 2 + Math.sin((i / 80) * cycles * 2 * Math.PI - phase) * (H / 2 - 4) * (0.55 + 0.45 * Math.sin(i / 80 * Math.PI));
    return `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(' ');
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      <Svg width={w} height={H}><Path d={d} fill="none" stroke={C.acc} strokeWidth={2} strokeOpacity={0.8} /></Svg>
    </View>
  );
}

/** 소리 크기 막대: 누르거나 끌어서 0~100% */
function Slider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [w, setW] = useState(300);
  const set = (e: GestureResponderEvent) => onChange(Math.max(0, Math.min(1, e.nativeEvent.locationX / Math.max(1, w))));
  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
      onResponderGrant={set} onResponderMove={set}
      accessibilityRole="adjustable" accessibilityLabel="소리 크기" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={st.track}>
      <View pointerEvents="none" style={st.base} />
      <View pointerEvents="none" style={[st.fill, { width: `${value * 100}%` }]} />
      <View pointerEvents="none" style={[st.knob, { left: Math.max(0, value * w - 11) }]} />
    </View>
  );
}

const st = StyleSheet.create({
  ear: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, backgroundColor: C.soft, borderWidth: 1.5, borderColor: C.acc, padding: 12 },
  earIcon: { fontSize: 26 },
  earT: { fontFamily: F.title, fontSize: 16, fontWeight: '700', color: C.ink },
  bands: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 2 },
  band: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10, alignItems: 'center' },
  bandOn: { backgroundColor: C.soft, borderWidth: 1.5, borderColor: C.ink },
  bandT: { fontFamily: F.body, fontSize: 12.5, color: C.muted, fontWeight: '600' },
  bandHz: { fontFamily: F.body, fontSize: 11, color: C.muted },
  bandTOn: { color: C.ink },
  arrow: { color: C.muted, marginHorizontal: 1 },
  now: { alignItems: 'center', gap: 2 },
  hz: { fontFamily: F.title, fontSize: 40, fontWeight: '700', color: C.ink },
  hzU: { fontSize: 18, fontWeight: '600' },
  bandName: { fontSize: 16, color: C.strong, fontWeight: '700' },
  guide: { fontFamily: F.body, fontSize: 14, color: C.strong, textAlign: 'center' },
  graph: { borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingVertical: 8 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },
  waveBox: { borderRadius: 14, backgroundColor: C.soft, padding: 10, gap: 4 },
  label: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.ink },
  small: { fontFamily: F.body, fontSize: 12, color: C.muted },
  custom: { borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 12, gap: 6, marginTop: -4 },
  customV: { fontFamily: F.title, fontSize: 28, fontWeight: '700', color: C.ink },
  step: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  stepT: { fontSize: 22, color: C.strong },
  lowNote: { fontFamily: F.body, fontSize: 12.5, color: C.strong, lineHeight: 18, marginTop: -6 },
  warn: { fontFamily: F.body, fontSize: 13, color: '#B3261E', textAlign: 'center' },
  track: { height: 28, justifyContent: 'center' },
  base: { position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 3, backgroundColor: C.line },
  fill: { position: 'absolute', left: 0, height: 6, borderRadius: 3, backgroundColor: C.acc },
  knob: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: C.strong },
});
