import { createAudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

/**
 * 안내 음성: 화면 문구와 같은 문장을 녹음한 파일(public/voice/<번호>_m.mp3 · _f.mp3)을 재생한다.
 * 웹은 하나의 오디오 요소를 계속 다시 써서(첫 터치 뒤에는 자동 재생이 막히지 않게) 차례로 재생한다.
 */
const WEB_BASE = 'https://sum-hanmogeum.vercel.app';
export type Gender = 'm' | 'f';
const KEY = 'sum.voiceGender';

// 화면 문구(띄어쓰기·문장부호 뺀 것) → 녹음 번호
const TEXT: Record<string, string> = {
  '깊은심호흡세번하겠습니다': 's01',
  '들이쉬세요': 's02',
  '내쉬세요': 's03',
  '담뱃갑꺼내세요': 'f02',
  '담뱃갑촬영합니다': 'f03',
  '담배한개비꺼냅니다한개비촬영하세요': 'f04',
  '누구와함께인가요': 'f04b',
  '담배를넣었습니다나중에피겠습니다': 'f04c',
  '담배피우고싶으신가요': 'f07a',
  '피우고싶다면잠시멈추고심호흡3번하고피우겠습니다': 'f07b',
  '가슴깊이아랫배까지크게들이마십니다': 'd01',
  '가슴속찌꺼기까지천천히내쉽니다': 'd02',
  '이어서1분더지속할까요': 'f09_1',
  '이어서3분더지속할까요': 'f09_3',
  '이어서5분더지속할까요': 'f09_5',
  '이어서7분더지속할까요': 'f09_7',
  '이어서10분더지속할까요': 'f09_10',
  '이어서15분더지속할까요': 'f09_15',
  '내가정해둔명상으로이어집니다': 'f09b',
  '이제담배피워도좋습니다': 'f10',
  '그러나조금더기다렸다가피워도된다면나중에피도록넣어두셔도좋습니다': 'f11',
  '담뱃불붙이세요': 'f12a',
  '특별한맛없다면담뱃불꺼도좋습니다': 'f12b',
  '다피웠다면꽁초촬영합니다': 'f13',
  '참잘참았습니다': 'f14a',
  '숨한모금한번더할까요': 'f14b',
  '참잘하셨습니다': 'f15',
  '들이마시고': 'b01',
  '들이쉽니다': 'b02',
  '들이쉬고': 'b03',
  '내어쉽니다': 'b04',
  '내쉽니다': 'b05',
  '내쉬고': 'b06',
  '하나': 'n01',
  '둘': 'n02',
  '셋': 'n03',
  '넷': 'n04',
  '다섯': 'n05',
  '여섯': 'n06',
  '일곱': 'n07',
  '여덟': 'n08',
  '아홉': 'n09',
  '열': 'n10',
  '스물': 'n20',
  '서른': 'n30',
  '마흔': 'n40',
  '쉰': 'n50',
  '예순': 'n60',
  '일흔': 'n70',
  '여든': 'n80',
  '아흔': 'n90',
  '백': 'n100',
  '백열': 'n110',
  '백스물': 'n120',
  '백서른': 'n130',
  '백마흔': 'n140',
  '백쉰': 'n150',
  '명상을시작합니다': 'c01',
  '잠시멈춥니다': 'c02',
  '다시이어갑니다': 'c03',
  '명상을마쳤어요수고하셨습니다': 'c04',
  '지금마음은어떤가요': 'c05',
  '주파수명상을시작합니다이어폰을끼고편안히앉아주세요': 'q01',
  '감마파입니다또렷하게깨어몰입합니다': 'q02',
  '베타파입니다차분하게집중합니다': 'q03',
  '알파파입니다몸이편안해지고숨이느려집니다': 'q04',
  '세타파입니다생각이가라앉고고요해집니다': 'q05',
  '델타파입니다아무것도하지않고그대로머뭅니다': 'q06',
  '주파수명상을마칩니다천천히평소처럼숨쉬세요': 'q07',
  '감마': 'q12',
  '베타': 'q13',
  '알파': 'q14',
  '세타': 'q15',
  '델타': 'q16',
  '숨은저절로도쉬어지고마음먹은대로도바꿀수있습니다자율신경이맡는일가운데우리가직접손댈수있는거의유일한통로가바로숨입니다': 'k00',
  '내쉴때미주신경이심장에브레이크를걸어박동이느려지고들이쉴때다시빨라집니다': 'k01',
  '1분에6번안팎으로느리게쉬면혈압을살피는압반사와박자가맞아심박변이도가가장커집니다': 'k02',
  '숨의박자를만드는뇌간의신경세포일부가각성긴장을일으키는청반과직접이어져있습니다': 'k03',
  '느린호흡중에는편안한깨어있음을나타내는알파파가늘고불안분노혼란은줄어듭니다': 'k04',
  '명상요가태극권이공통으로숨을다룬다는점에서숨이미주신경을자극해효과를낸다는설명이있습니다': 'k05',
  '담배를참는동안깊은호흡을한흡연자는담배갈망과예민함이줄고또렷함은그대로였습니다': 'k06',
};
const norm = (s: string) => s.replace(/[\s.,?!·…"“”]/g, '');

let enabled = true;
let gender: Gender = 'm';
try { if (Platform.OS === 'web') gender = (globalThis.localStorage?.getItem(KEY) as Gender) || 'm'; } catch { /* 저장소 없음 */ }

export const voiceGender = () => gender;
export function setVoiceGender(g: Gender) {
  gender = g;
  try { if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, g); } catch { /* 저장소 없음 */ }
}
/** 화면의 '안내 음성 켬/끔'과 맞춘다. 끄면 지금 나오는 말도 멈춘다 */
export function setVoiceEnabled(on: boolean) {
  enabled = on;
  if (!on) stopVoice();
}
export const voiceUrl = (id: string, g: Gender = gender) =>
  (Platform.OS === 'web' ? '' : WEB_BASE) + `/voice/${id}_${g}.mp3`;
export const textToVoiceId = (text: string) => TEXT[norm(text)] ?? null;

let queue: string[] = [];
let playing = false;
let el: HTMLAudioElement | null = null;
let native: ReturnType<typeof createAudioPlayer> | null = null;

// 휴대폰 브라우저(특히 아이폰)는 화면을 누른 순간에 한 번 재생해 둔 오디오만 나중에 소리 낼 수 있다.
// 첫 터치 때 같은 오디오 요소를 소리 없이 한 번 재생해 '열어' 둔다.
function getEl() {
  if (!el) {
    el = new Audio();
    el.preload = 'auto';
    el.addEventListener('ended', playNext);
    el.addEventListener('error', () => { if (playing) playNext(); });
  }
  return el;
}
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const unlock = () => {
    const a = getEl();
    if (!a.src) {
      a.muted = true;
      a.src = voiceUrl('s02');
      a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; });
    }
    document.removeEventListener('touchend', unlock);
    document.removeEventListener('click', unlock);
  };
  document.addEventListener('touchend', unlock);
  document.addEventListener('click', unlock);
}

function playNext() {
  const id = queue.shift();
  if (!id || !enabled) { playing = false; return; }
  playing = true;
  const url = voiceUrl(id);
  if (Platform.OS === 'web') {
    const a = getEl();
    a.muted = false;
    a.src = url;
    a.volume = 1;
    a.play().catch(() => { playing = false; /* 사용자가 아직 화면을 누르지 않음 */ });
  } else {
    if (!native) {
      native = createAudioPlayer({ uri: url });
      native.addListener('playbackStatusUpdate', (s: any) => { if (s?.didJustFinish) playNext(); });
    } else native.replace({ uri: url });
    native.play();
  }
}

/** 녹음 번호들을 차례로 재생한다. 앞에서 나오던 말은 끊고 새로 시작한다 */
export function say(...ids: (string | null | undefined)[]) {
  if (!enabled) return;
  stopVoice();
  queue = ids.filter(Boolean) as string[];
  playNext();
}
/**
 * 지금 나오는 말을 끊지 않고, 끝나면 이어서 재생한다(구슬의 들숨·날숨 안내용).
 * 기다리는 말은 늘 가장 최근 것 하나만 남긴다
 */
export function sayAfter(...ids: (string | null | undefined)[]) {
  if (!enabled) return;
  const next = ids.filter(Boolean) as string[];
  if (!playing) { queue = next; playNext(); } else queue = next;
}
/** 화면 문구로 재생한다(녹음이 없는 문구는 건너뛴다) */
export function sayText(...texts: string[]) {
  say(...texts.map(textToVoiceId));
}
/** 호흡세기 숫자: 1~9는 하나~아홉, 10·20 … 150은 열 · 스물 … 백쉰 */
export function sayCount(n: number, wait = false) {
  if (n <= 0) return;
  const r = n % 10;
  const t = n <= 150 ? n : n % 100 || 100;
  const id = r ? `n0${r}` : `n${t}`;
  if (wait) sayAfter(id); else say(id);
}
export function sayTextAfter(...texts: string[]) {
  sayAfter(...texts.map(textToVoiceId));
}
export function stopVoice() {
  queue = [];
  playing = false;
  try { if (el) { el.pause(); el.currentTime = 0; } } catch { /* 무시 */ }
  try { native?.pause(); } catch { /* 무시 */ }
}
