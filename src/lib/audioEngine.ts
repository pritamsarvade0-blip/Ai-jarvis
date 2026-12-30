export interface SynthTrack {
  id: string;
  title: string;
  subtitle: string;
  frequencies: number[];
  tempoMs: number;
}

export const SYNTH_TRACKS: SynthTrack[] = [
  {
    id: 'arc-ambient',
    title: 'Arc Core Ambient',
    subtitle: 'Deep harmonic pad',
    frequencies: [110, 164.81, 220, 261.63, 329.63],
    tempoMs: 2600,
  },
  {
    id: 'midnight-focus',
    title: 'Midnight Focus',
    subtitle: 'Minimal pulse sequence',
    frequencies: [130.81, 196, 246.94, 293.66, 392],
    tempoMs: 1800,
  },
  {
    id: 'horizon-drift',
    title: 'Horizon Drift',
    subtitle: 'Warm neural chord',
    frequencies: [98, 146.83, 196, 246.94, 293.66],
    tempoMs: 3200,
  },
];

let audioCtx: AudioContext | null = null;
let musicInterval: number | null = null;
let activeNodes: OscillatorNode[] = [];
let musicGain: GainNode | null = null;
let currentVolume = 0.75;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak * currentVolume), now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function setAudioVolume(volumePercent: number) {
  currentVolume = Math.max(0, Math.min(1, volumePercent / 100));
  if (musicGain && audioCtx) {
    musicGain.gain.setTargetAtTime(currentVolume * 0.14, audioCtx.currentTime, 0.08);
  }
}

export function playActivationChime() {
  playTone(523.25, 0.18, 'sine', 0.16, 0);
  playTone(783.99, 0.24, 'sine', 0.18, 0.09);
  playTone(1046.5, 0.34, 'triangle', 0.12, 0.18);
}

export function playConfirmChime() {
  playTone(659.25, 0.15, 'sine', 0.14, 0);
  playTone(987.77, 0.24, 'sine', 0.15, 0.08);
}

export function playStopChime() {
  playTone(392, 0.14, 'triangle', 0.16, 0);
  playTone(220, 0.25, 'sine', 0.15, 0.1);
}

export function playAlarmChime() {
  for (let i = 0; i < 3; i++) {
    playTone(880, 0.18, 'sine', 0.22, i * 0.32);
    playTone(1174.66, 0.18, 'triangle', 0.18, i * 0.32 + 0.14);
  }
}

export function stopSynthMusic() {
  if (musicInterval !== null) {
    window.clearInterval(musicInterval);
    musicInterval = null;
  }
  activeNodes.forEach((osc) => {
    try {
      osc.stop();
      osc.disconnect();
    } catch {
      // already stopped
    }
  });
  activeNodes = [];
  if (musicGain) {
    try {
      musicGain.disconnect();
    } catch {
      // ignore
    }
    musicGain = null;
  }
}

export function startSynthMusic(trackIndex: number, volumePercent: number) {
  stopSynthMusic();
  const ctx = ensureContext();
  if (!ctx) return;

  currentVolume = Math.max(0, Math.min(1, volumePercent / 100));
  const track = SYNTH_TRACKS[((trackIndex % SYNTH_TRACKS.length) + SYNTH_TRACKS.length) % SYNTH_TRACKS.length];

  musicGain = ctx.createGain();
  musicGain.gain.setValueAtTime(Math.max(0.0001, currentVolume * 0.14), ctx.currentTime);
  musicGain.connect(ctx.destination);

  const playChord = () => {
    if (!audioCtx || !musicGain) return;
    activeNodes.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    activeNodes = [];

    const now = audioCtx.currentTime;
    const subset = track.frequencies.slice(0, 3);
    const shift = Math.random() > 0.5 ? 1 : 1.12246; // subtle modal shift
    subset.forEach((freq, i) => {
      const osc = audioCtx!.createOscillator();
      const noteGain = audioCtx!.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * (i === 2 ? shift : 1), now);
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.linearRampToValueAtTime(0.32 / (i + 1), now + 0.5);
      noteGain.gain.linearRampToValueAtTime(0.001, now + track.tempoMs / 1000);
      osc.connect(noteGain);
      noteGain.connect(musicGain!);
      osc.start(now);
      osc.stop(now + track.tempoMs / 1000 + 0.05);
      activeNodes.push(osc);
    });
  };

  playChord();
  musicInterval = window.setInterval(playChord, track.tempoMs);
}
