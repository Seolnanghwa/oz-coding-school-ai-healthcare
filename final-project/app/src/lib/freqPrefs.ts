import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { NoiseType, WaveMode } from './freq/constants';

/** 주파수 명상에서 고른 값. 기기에 남겨 다음에 열 때 그대로 쓴다 */
export type FreqKind = 'single' | 'flow';
export type FreqPrefs = {
  kind: FreqKind;
  band: string; // GAMMA · BETA · ALPHA · THETA · HZ4 · DELTA · CUSTOM
  customHz: string; // 직접 고른 파장(1~40Hz)
  min: number | 'custom';
  custom: string;
  preset: string; // FLOW 프리셋 코드
  carrier: number;
  wave: WaveMode;
  noise: NoiseType;
  guide: 'FULL' | 'LIGHT' | 'PURE';
  vol: number;
};

export const BANDS = [
  { code: 'GAMMA', label: '감마', hz: 40, phase: '깨어 있기' },
  { code: 'BETA', label: '베타', hz: 14, phase: '긴장 풀기' },
  { code: 'ALPHA', label: '알파', hz: 10, phase: '편안하게' },
  { code: 'THETA', label: '세타', hz: 6, phase: '생각 가라앉히기' },
  { code: 'DELTA', label: '델타', hz: 3, phase: '깊이 쉬기' },
];
/** 한 가지 파장에서 고를 수 있는 값: 다섯 대역 + 4Hz(세타·델타 경계, 헤미싱크 Focus 10) + 직접 입력 */
export const SINGLE_OPTIONS = [
  BANDS[0], BANDS[1], BANDS[2], BANDS[3],
  { code: 'HZ4', label: '세타·델타', hz: 4, phase: '깊은 이완' },
  BANDS[4],
];
export const HZ_RANGE = { min: 1, max: 40 };
/** 고른 파장의 Hz. 직접 입력은 1~40 사이로 맞춘다 */
export function singleHz(band: string, customHz: string): number {
  if (band === 'CUSTOM') {
    const v = Number(customHz);
    return Number.isFinite(v) && v > 0 ? Math.min(HZ_RANGE.max, Math.max(HZ_RANGE.min, Math.round(v * 10) / 10)) : 10;
  }
  return (SINGLE_OPTIONS.find((o) => o.code === band) ?? BANDS[2]).hz;
}
export const CARRIERS = [60, 80, 100, 136, 160, 180, 200, 240, 320, 432];
/** 이 값보다 낮은 기준음은 헤드폰이나 커널형 이어폰으로 들어야 잘 들린다 */
export const LOW_CARRIER = 100;
/** 기준음 직접 조절 범위(gyeol 원본은 0~400Hz. 20Hz 아래는 사람 귀에 소리로 들리지 않아 20부터) */
export const CARRIER_RANGE = { min: 20, max: 400 };
export const SINGLE_MINS = [1, 3, 5, 7, 10, 15, 45];

/** 흐름(원본): 시간을 줄이지 않고 정해진 길이 그대로 재생한다 */
export const FLOWS: { code: string; title: string; desc: string; sec: number; points: { t: number; hz: number; label: string }[] }[] = [
  {
    code: 'SUM', title: '숨 한모금 흐름', desc: '감마 40 → 베타 14 → 알파 10 → 세타 6 → 델타 3Hz · 20분', sec: 1200,
    points: [{ t: 0, hz: 40, label: '깨어 있기' }, { t: 180, hz: 14, label: '긴장 풀기' }, { t: 360, hz: 10, label: '편안하게' },
      { t: 600, hz: 6, label: '생각 가라앉히기' }, { t: 900, hz: 3, label: '깊이 쉬기' }, { t: 1200, hz: 3, label: '깊이 쉬기' }],
  },
  {
    code: 'BASE', title: '기본 흐름', desc: '베타 14 → 알파 10 → 세타 7.5 → 알파 10Hz · 30분', sec: 1800,
    points: [{ t: 0, hz: 14, label: '긴장 풀기' }, { t: 450, hz: 10, label: '편안하게' }, { t: 1200, hz: 7.5, label: '생각 가라앉히기' },
      { t: 1800, hz: 10, label: '다시 깨어나기' }],
  },
];

const KEY = 'freq_prefs';
const DEFAULTS: FreqPrefs = {
  kind: 'flow', band: 'ALPHA', customHz: '', min: 10, custom: '', preset: 'SUM',
  carrier: 160, wave: 'binaural', noise: 'pink', guide: 'FULL', vol: 0.8,
};

/** 웹은 바로 읽는다(화면이 처음 그려질 때부터 같은 값). 폰 앱은 기본값으로 시작 */
export function loadFreqPrefs(): FreqPrefs {
  try {
    if (Platform.OS === 'web') {
      const raw = globalThis.localStorage?.getItem(KEY);
      if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
    }
  } catch { /* 읽지 못하면 기본값 */ }
  return { ...DEFAULTS };
}

export function saveFreqPrefs(patch: Partial<FreqPrefs>) {
  const next = { ...loadFreqPrefs(), ...patch };
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, JSON.stringify(next));
    else SecureStore.setItemAsync(KEY, JSON.stringify(next)).catch(() => {});
  } catch { /* 저장이 안 되면 다음에 기본값 */ }
}

/** 한 가지 파장이면 그 시간, 흐름이면 원본 길이 */
export function freqSessionSec(p: Pick<FreqPrefs, 'kind' | 'min' | 'custom' | 'preset'>): number {
  if (p.kind === 'flow') return (FLOWS.find((f) => f.code === p.preset) ?? FLOWS[0]).sec;
  return (p.min === 'custom' ? Math.max(1, Number(p.custom) || 0) : p.min) * 60;
}
