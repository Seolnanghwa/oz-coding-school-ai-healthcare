export const STAGE_LABEL: Record<string, string> = { RECORD: 'Ⅰ 기록', DELAY: 'Ⅱ 지연', MEDITATE: 'Ⅲ 명상 대체', QUIT: 'Ⅳ 금연 도전' };
export const STEP_NO = ['', '①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮', '⑯', '⑰', '⑱'];
export const MODE_LABEL: Record<string, string> = { DEEP_BREATH: '심호흡', BREATHING: '호흡 명상', COUNTING: '호흡세기 명상', FREQUENCY: '주파수 명상' };
export const AFTER_MOOD: { code: string; label: string }[] = [
  { code: 'CALM', label: '편안해요' },
  { code: 'SAME', label: '그대로예요' },
  { code: 'WANT_MORE', label: '더 피우고 싶어요' },
];
export const PERIODS = [
  { code: 'TODAY', label: '오늘' },
  { code: 'DAYS_3', label: '3일' },
  { code: 'WEEK', label: '1주' },
  { code: 'WEEKS_2', label: '2주' },
  { code: 'MONTH', label: '1달' },
];
export const MOODS = [
  { code: 'STUFFY', label: '답답해서' },
  { code: 'BORED', label: '심심해서' },
  { code: 'ANXIOUS', label: '불안해서' },
  { code: 'STRESS', label: '스트레스' },
  { code: 'HABIT', label: '습관처럼' },
  { code: 'GOOD_MOOD', label: '기분 좋아서' },
];
export function hm(min: number | null | undefined) {
  if (min == null) return { h: '-', m: '-' };
  return { h: String(Math.floor(min / 60)), m: String(min % 60) };
}
