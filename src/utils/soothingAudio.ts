export interface AmbientNoiseHandle {
  setVolume: (volume: number) => void;
  stop: () => void;
}

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

/**
 * Generates warm low-pass filtered brown/pink ambient noise (gentle rain / breeze)
 * using pure Web Audio API without harsh pure-sine oscillators or external audio files.
 */
export function startSoothingAmbientNoise(
  initialVolume = 0.4,
  cutoffHz = 360
): AmbientNoiseHandle | null {
  const AudioContextClass = getAudioContextClass();
  if (!AudioContextClass) return null;

  try {
    const ctx = new AudioContextClass();
    const bufferDurationSec = 4;
    const bufferSize = Math.floor(ctx.sampleRate * bufferDurationSec);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    // Leaky-integrator brown-tinted noise with soft normalization
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      output[i] = lastOut * 2.6;
    }

    // Smooth crossfade loop edges over ~50ms to prevent loop clicks
    const fadeSamples = Math.min(2048, Math.floor(bufferSize * 0.05));
    for (let i = 0; i < fadeSamples; i++) {
      const ratio = i / fadeSamples;
      const tailIdx = bufferSize - fadeSamples + i;
      const blended = output[i] * ratio + output[tailIdx] * (1 - ratio);
      output[i] = blended;
      output[tailIdx] = blended;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, ctx.currentTime);
    filter.Q.setValueAtTime(0.6, ctx.currentTime);

    const gain = ctx.createGain();
    const targetGain = Math.max(0, Math.min(1, initialVolume)) * 0.32;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.45);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    let stopped = false;

    return {
      setVolume: (nextVol: number) => {
        if (stopped || ctx.state === 'closed') return;
        const clamped = Math.max(0, Math.min(1, nextVol)) * 0.32;
        gain.gain.setTargetAtTime(clamped, ctx.currentTime, 0.08);
      },
      stop: () => {
        if (stopped) return;
        stopped = true;
        try {
          source.stop();
          source.disconnect();
          filter.disconnect();
          gain.disconnect();
          if (ctx.state !== 'closed') {
            void ctx.close();
          }
        } catch {
          // ignore cleanup errors
        }
      },
    };
  } catch {
    return null;
  }
}

/**
 * Plays a brief, gentle mindfulness bell chime at breathing phase transitions.
 */
export function playSoftBreathChime(kind: 'inhale' | 'hold' | 'exhale' | 'rest' = 'inhale'): void {
  const AudioContextClass = getAudioContextClass();
  if (!AudioContextClass) return;

  try {
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const freqMap: Record<'inhale' | 'hold' | 'exhale' | 'rest', number> = {
      inhale: 432,
      hold: 396,
      exhale: 324,
      rest: 288,
    };

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqMap[kind], ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);

    setTimeout(() => {
      if (ctx.state !== 'closed') {
        void ctx.close().catch(() => undefined);
      }
    }, 700);
  } catch {
    // ignore Web Audio errors
  }
}
