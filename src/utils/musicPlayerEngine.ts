import { MusicTrack } from '../data/musicPlaylists';
import { AmbientNoiseHandle, startSoothingAmbientNoise } from './soothingAudio';

export interface MusicPlayerHandle {
  setVolume: (volume: number) => void;
  setAmbientLayer: (enabled: boolean) => void;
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

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Polyphonic Web Audio therapeutic music engine.
 * Synthesizes warm pad chords, piano/kalimba/uplift melodies, soft sub-bass,
 * stereo delay reverb, and an optional nature ambient layer without external audio files.
 */
export function startTherapeuticMusicTrack(
  track: MusicTrack,
  initialVolume = 0.55,
  initialAmbientLayer = false
): MusicPlayerHandle | null {
  const AudioContextClass = getAudioContextClass();
  if (!AudioContextClass) return null;

  try {
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    // Master chain: Voices -> Master Filter -> Limiter Compressor -> Master Gain -> Destination
    const masterGain = ctx.createGain();
    const clampedInitial = Math.max(0, Math.min(1, initialVolume));
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(clampedInitial * 0.72, ctx.currentTime + 0.35);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, ctx.currentTime);
    compressor.knee.setValueAtTime(20, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.015, ctx.currentTime);
    compressor.release.setValueAtTime(0.25, ctx.currentTime);

    const masterWarmFilter = ctx.createBiquadFilter();
    masterWarmFilter.type = 'lowpass';
    masterWarmFilter.frequency.setValueAtTime(
      track.style === 'uplift_anthem' ? 2800 : 1950,
      ctx.currentTime
    );
    masterWarmFilter.Q.setValueAtTime(0.5, ctx.currentTime);

    // Warm stereo-like delay reverb bus
    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(track.style === 'warm_piano' ? 0.38 : 0.28, ctx.currentTime);

    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.setValueAtTime(0.31, ctx.currentTime);
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.setValueAtTime(0.43, ctx.currentTime);

    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.34, ctx.currentTime);

    const reverbTone = ctx.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.setValueAtTime(1250, ctx.currentTime);

    reverbSend.connect(delayL);
    delayL.connect(reverbTone);
    reverbTone.connect(delayR);
    delayR.connect(feedback);
    feedback.connect(delayL);

    delayL.connect(compressor);
    delayR.connect(compressor);

    masterWarmFilter.connect(compressor);
    masterWarmFilter.connect(reverbSend);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    let stopped = false;
    let ambientHandle: AmbientNoiseHandle | null = null;
    let currentVolume = clampedInitial;

    if (initialAmbientLayer) {
      ambientHandle = startSoothingAmbientNoise(currentVolume * 0.45, track.ambientCutoffHz);
    }

    const stepSec = 60 / track.bpm / 2; // 8th-note grid
    let stepIndex = 0;

    // Helper: play a lush warm pad chord
    const playPadChord = (midiNotes: number[], durationSec: number) => {
      if (stopped || ctx.state === 'closed') return;
      const now = ctx.currentTime;

      midiNotes.forEach((midi, idx) => {
        const freq = midiToFreq(midi);
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const voiceFilter = ctx.createBiquadFilter();
        const voiceGain = ctx.createGain();

        osc1.type = idx === 0 ? 'sine' : 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq, now);
        osc1.detune.setValueAtTime(-4, now);
        osc2.detune.setValueAtTime(4, now);

        voiceFilter.type = 'lowpass';
        voiceFilter.frequency.setValueAtTime(idx === 0 ? 450 : 980, now);

        const peak = idx === 0 ? 0.11 : 0.048;
        const attack = Math.min(0.65, durationSec * 0.28);
        voiceGain.gain.setValueAtTime(0.0001, now);
        voiceGain.gain.linearRampToValueAtTime(peak, now + attack);
        voiceGain.gain.setValueAtTime(peak * 0.85, now + Math.max(attack + 0.05, durationSec * 0.72));
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.45);

        osc1.connect(voiceFilter);
        osc2.connect(voiceFilter);
        voiceFilter.connect(voiceGain);
        voiceGain.connect(masterWarmFilter);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + durationSec + 0.55);
        osc2.stop(now + durationSec + 0.55);
      });
    };

    // Helper: play expressive melody note (piano / kalimba / uplift bell)
    const playMelodyNote = (midi: number, durationSec: number) => {
      if (stopped || ctx.state === 'closed' || midi <= 0) return;
      const now = ctx.currentTime;
      const freq = midiToFreq(midi);

      const fundamental = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const harmGain = ctx.createGain();

      if (track.style === 'kalimba_grounding') {
        fundamental.type = 'sine';
        harmonic.type = 'triangle';
        harmonic.frequency.setValueAtTime(freq * 2, now);
        harmGain.gain.setValueAtTime(0.18, now);
      } else if (track.style === 'uplift_anthem') {
        fundamental.type = 'triangle';
        harmonic.type = 'sine';
        harmonic.frequency.setValueAtTime(freq * 2, now);
        harmGain.gain.setValueAtTime(0.24, now);
      } else {
        fundamental.type = 'triangle';
        harmonic.type = 'sine';
        harmonic.frequency.setValueAtTime(freq * 2, now);
        harmGain.gain.setValueAtTime(0.15, now);
      }

      fundamental.frequency.setValueAtTime(freq, now);

      const peak =
        track.style === 'uplift_anthem'
          ? 0.14
          : track.style === 'kalimba_grounding'
            ? 0.13
            : 0.11;
      const decaySec =
        track.style === 'warm_piano'
          ? Math.max(1.5, durationSec * 2.1)
          : Math.max(0.85, durationSec * 1.6);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(peak, now + 0.016);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

      fundamental.connect(noteGain);
      harmonic.connect(harmGain);
      harmGain.connect(noteGain);
      noteGain.connect(masterWarmFilter);

      fundamental.start(now);
      harmonic.start(now);
      fundamental.stop(now + decaySec + 0.08);
      harmonic.stop(now + decaySec + 0.08);
    };

    // Helper: gentle encouraging rhythmic pulse (only for uplift & focus styles)
    const playGentlePulse = (isDownbeat: boolean) => {
      if (stopped || ctx.state === 'closed') return;
      if (track.style !== 'uplift_anthem' && track.style !== 'lofi_breeze') return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';

      if (isDownbeat) {
        osc.frequency.setValueAtTime(105, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      } else {
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(130, now + 0.06);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.025, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      }

      osc.connect(gain);
      gain.connect(masterWarmFilter);
      osc.start(now);
      osc.stop(now + 0.22);
    };

    const tick = () => {
      if (stopped || ctx.state === 'closed') return;

      const stepsPerBar = 8;
      const barIndex = Math.floor(stepIndex / stepsPerBar) % track.chords.length;
      const stepInBar = stepIndex % stepsPerBar;

      // Trigger chord on bar boundary
      if (stepInBar === 0) {
        playPadChord(track.chords[barIndex], stepSec * stepsPerBar);
      }

      // Gentle supportive rhythm for uplift / focus
      if (stepInBar === 0 || stepInBar === 4) {
        playGentlePulse(stepInBar === 0);
      } else if (track.style === 'uplift_anthem' && (stepInBar === 2 || stepInBar === 6)) {
        playGentlePulse(false);
      }

      // Play melody note from sequence
      const melodyMidi = track.melody[stepIndex % track.melody.length];
      if (melodyMidi > 0) {
        playMelodyNote(melodyMidi, stepSec);
      }

      // Subtle arpeggio sparkle on uplift & kalimba tracks
      if (
        (track.style === 'uplift_anthem' || track.style === 'kalimba_grounding') &&
        stepInBar === 3
      ) {
        const chord = track.chords[barIndex];
        const arpMidi = chord[Math.min(chord.length - 1, 3)] + 12;
        playMelodyNote(arpMidi, stepSec * 0.8);
      }

      stepIndex += 1;
    };

    // Start immediately
    tick();
    const intervalId = window.setInterval(tick, stepSec * 1000);

    return {
      setVolume: (nextVol: number) => {
        if (stopped || ctx.state === 'closed') return;
        currentVolume = Math.max(0, Math.min(1, nextVol));
        masterGain.gain.setTargetAtTime(currentVolume * 0.72, ctx.currentTime, 0.08);
        ambientHandle?.setVolume(currentVolume * 0.45);
      },
      setAmbientLayer: (enabled: boolean) => {
        if (stopped) return;
        if (enabled && !ambientHandle) {
          ambientHandle = startSoothingAmbientNoise(currentVolume * 0.45, track.ambientCutoffHz);
        } else if (!enabled && ambientHandle) {
          ambientHandle.stop();
          ambientHandle = null;
        }
      },
      stop: () => {
        if (stopped) return;
        stopped = true;
        window.clearInterval(intervalId);
        ambientHandle?.stop();
        ambientHandle = null;
        try {
          masterGain.disconnect();
          compressor.disconnect();
          masterWarmFilter.disconnect();
          reverbSend.disconnect();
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
