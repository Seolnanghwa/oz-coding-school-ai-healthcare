// Opens the browser's audio and gets past the "no sound before a tap" rule.

export type SoundOutput = {
  context: AudioContext;
  wake: () => Promise<void>;
  sleep: () => Promise<void>;
  close: () => Promise<void>;
};

const FIRST_TOUCH = ['pointerdown', 'keydown', 'touchstart'] as const;

/** Starts the sound on the next tap or key press; returns a way to stop waiting. */
function wakeOnTouch(context: AudioContext): () => void {
  const stopWaiting = () => FIRST_TOUCH.forEach((name) => window.removeEventListener(name, wake, true));
  const wake = () => {
    if (context.state === 'suspended') context.resume().catch(() => {});
    stopWaiting();
  };
  FIRST_TOUCH.forEach((name) => window.addEventListener(name, wake, true));
  return stopWaiting;
}

export function openSoundOutput(): SoundOutput {
  const scope = globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext };
  const Context = scope.AudioContext ?? scope.webkitAudioContext;
  if (!Context) throw new Error('이 브라우저에서는 소리를 만들 수 없습니다.');

  const context = new Context({ latencyHint: 'playback' });
  let stopWaiting: (() => void) | null = null;
  return {
    context,
    async wake() {
      try {
        await context.resume();
      } catch {
        // Blocked until the person touches the page: handled just below.
      }
      if (context.state === 'suspended' && !stopWaiting) stopWaiting = wakeOnTouch(context);
    },
    sleep: () => context.suspend(),
    close() {
      stopWaiting?.();
      stopWaiting = null;
      return context.close();
    },
  };
}
