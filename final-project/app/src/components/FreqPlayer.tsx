import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';

import { api } from '../lib/api';
import { FADE, LEVEL, type NoiseType, type WaveMode } from '../lib/freq/constants';
import { bandOf, beatAt, scaleCurve, type CurvePoint } from '../lib/freq/curve';
import { SoundSession } from '../lib/freq/engine';
import { C, F } from '../lib/theme';
import { Chip } from './ui';

/** 기본 곡선: 20분 동안 감마 40 → 베타 14 → 알파 10 → 세타 6 → 델타 3Hz (UX 캔버스 Med_Freq) */
const DEFAULT_POINTS = [
  { time_sec: 0, beat_hz: 40, phase_label: '깨어 있기' }, { time_sec: 180, beat_hz: 14, phase_label: '긴장 풀기' },
  { time_sec: 360, beat_hz: 10, phase_label: '편안하게' }, { time_sec: 600, beat_hz: 6, phase_label: '생각 가라앉히기' },
  { time_sec: 900, beat_hz: 3, phase_label: '깊이 쉬기' }, { time_sec: 1200, beat_hz: 3, phase_label: '깊이 쉬기' },
];
const BANDS = [
  { code: 'GAMMA', label: '감마', hz: 40 }, { code: 'BETA', label: '베타', hz: 14 }, { code: 'ALPHA', label: '알파', hz: 10 },
  { code: 'THETA', label: '세타', hz: 6 }, { code: 'DELTA', label: '델타', hz: 3 },
];
const CARRIERS = [160, 180, 200, 240, 320, 432];
const GUIDE_TEXT: Record<string, string> = {
  GAMMA: '감마파입니다. 또렷하게 깨어 있는 마음에서 시작합니다.',
  BETA: '베타파입니다. 바쁘게 움직이던 생각을 조금씩 내려놓습니다.',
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
export function FreqPlayer({ totalSec, paused, onComplete, onUnavailable }: {
  totalSec: number; paused: boolean; onComplete: () => void; onUnavailable?: () => void;
}) {
  const [raw, setRaw] = useState(DEFAULT_POINTS);
  const [wave, setWave] = useState<WaveMode>('binaural');
  const [carrier, setCarrier] = useState(160);
  const [noise, setNoise] = useState<NoiseType>('pink');
  const [guide, setGuide] = useState<Guide>('FULL');
  const [vol, setVol] = useState(0.8);
  const [pos, setPos] = useState(0);
  // 웹 브라우저의 소리 기능이 있어야 주파수를 만들 수 있다(폰 앱용 소리 엔진은 다음 단계)
  const scope = globalThis as typeof globalThis & { AudioContext?: unknown; webkitAudioContext?: unknown };
  const unavailable = !scope.AudioContext && !scope.webkitAudioContext;
  const session = useRef<SoundSession | null>(null);
  const done = useRef(onComplete);
  useEffect(() => { done.current = onComplete; }, [onComplete]);

  // 저장된 기본 곡선을 불러오고, 서버에 정해 둔 소리 방식·기준음·소음을 처음 값으로 쓴다
  useEffect(() => {
    api('/freq-sequences').then(async (r) => {
      const first = r.items?.[0];
      if (!first) return;
      const f = await api(`/freq-sequences/${first.id}`);
      if (f.points?.length >= 2) setRaw(f.points);
      if (f.wave_mode) setWave(f.wave_mode === 'ISOCHRONIC' ? 'isochronic' : 'binaural');
      if (f.carrier_hz) setCarrier(Number(f.carrier_hz));
      if (f.noise_type) setNoise(String(f.noise_type).toLowerCase() as NoiseType);
    }).catch(() => {});
  }, []);

  // 명상 시간에 맞게 곡선을 늘이거나 줄인다(점 수와 순서는 그대로)
  const points: CurvePoint[] = useMemo(() => {
    const base = raw.map((p) => ({ timeSec: Number(p.time_sec), beatHz: Number(p.beat_hz) }));
    return scaleCurve(base, Math.max(60, totalSec));
  }, [raw, totalSec]);
  const labels = raw.map((p) => p.phase_label ?? '');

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
  const phaseLabel = labels[nextIdx === 0 && pos > 0 ? labels.length - 1 : nextIdx] ?? '';

  return (
    <View style={{ gap: 14 }}>
      <View style={st.ear} accessibilityRole="alert">
        <Text style={st.earIcon}>🎧</Text>
        <View style={{ flex: 1 }}>
          <Text style={st.earT}>이어폰을 끼고 들어 주세요</Text>
          <Text style={st.earS}>{wave === 'binaural' ? '바이노럴은 왼쪽·오른쪽 귀에 서로 다른 소리가 들어가야 효과가 납니다.' : '이어폰으로 들어야 소리의 출렁임을 또렷하게 느낄 수 있어요.'}</Text>
        </View>
      </View>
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
        {CARRIERS.map((c) => <Chip key={c} label={`${c}Hz`} on={carrier === c} onPress={() => setCarrier(c)} />)}
      </Group>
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
      <Text style={[st.small, { textAlign: 'center' }]}>이어폰을 끼고 소리를 작게 시작해 주세요 · 운전 중에는 쓰지 마세요</Text>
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
  const lo = Math.log(2); const hi = Math.log(45);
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
  earS: { fontFamily: F.body, fontSize: 12.5, color: C.muted, lineHeight: 18 },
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
  warn: { fontFamily: F.body, fontSize: 13, color: '#B3261E', textAlign: 'center' },
  track: { height: 28, justifyContent: 'center' },
  base: { position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 3, backgroundColor: C.line },
  fill: { position: 'absolute', left: 0, height: 6, borderRadius: 3, backgroundColor: C.acc },
  knob: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: C.strong },
});
