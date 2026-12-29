import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';

/** 배경음악 음원은 웹 앱의 /bgm 폴더에 있다. 폰 앱은 배포된 웹 주소에서 받아 재생한다 */
const WEB_BASE = 'https://sum-hanmogeum.vercel.app';
type Player = ReturnType<typeof useAudioPlayer>;
/** 재생기 설정은 컴포넌트 밖에서 바꾼다 */
function setLoopVolume(p: Player, volume: number) {
  try { p.loop = true; p.volume = volume; } catch { /* 재생기가 이미 정리됨 */ }
}
export const bgmUri = (url?: string | null) => (url ? (Platform.OS === 'web' ? url : WEB_BASE + url) : null);

/**
 * 배경음악을 반복 재생한다. playing이 false면 잠시 멈춘다.
 * volume이 바뀌면 0.6초에 걸쳐 부드럽게 따라간다(호흡 템포에 맞춘 재생에 씀).
 */
export function useBgm(url: string | null | undefined, playing: boolean, volume = 0.35) {
  const uri = bgmUri(url);
  const source = useMemo(() => (uri ? { uri } : null), [uri]);
  const player = useAudioPlayer(source);
  const cur = useRef(volume);

  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}); }, []);
  useEffect(() => {
    if (!uri) return;
    setLoopVolume(player, cur.current);
    if (playing) player.play(); else player.pause();
  }, [player, uri, playing]);
  useEffect(() => {
    if (!uri) return;
    const from = cur.current;
    const t0 = Date.now();
    const id = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / 600);
      cur.current = from + (volume - from) * k;
      setLoopVolume(player, cur.current);
      if (k >= 1) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [player, uri, volume]);
  useEffect(() => () => { try { player.pause(); } catch { /* 정리됨 */ } }, [player]);
}
