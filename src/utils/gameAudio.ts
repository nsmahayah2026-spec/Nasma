let sharedAudioCtx: AudioContext | null = null;

function getSharedContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export type GameToneKind = 'tap' | 'place' | 'match' | 'mismatch' | 'hint' | 'win';

export function playGameTone(kind: GameToneKind, muted = false): void {
  if (muted) return;
  const ctx = getSharedContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const playNote = (freq: number, startOffset: number, duration: number, vol = 0.06) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'mismatch' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    switch (kind) {
      case 'tap':
        playNote(440, 0, 0.07, 0.035);
        break;
      case 'place':
        playNote(523.25, 0, 0.09, 0.045);
        break;
      case 'match':
        playNote(523.25, 0, 0.14, 0.055);
        playNote(659.25, 0.08, 0.2, 0.055);
        break;
      case 'mismatch':
        playNote(260, 0, 0.12, 0.035);
        playNote(220, 0.09, 0.16, 0.03);
        break;
      case 'hint':
        playNote(587.33, 0, 0.12, 0.045);
        playNote(783.99, 0.07, 0.16, 0.04);
        break;
      case 'win':
        playNote(523.25, 0, 0.18, 0.06);
        playNote(659.25, 0.1, 0.18, 0.06);
        playNote(783.99, 0.2, 0.22, 0.06);
        playNote(1046.5, 0.32, 0.4, 0.065);
        break;
    }
  } catch {
    // Ignore audio context autoplay errors silently
  }
}
