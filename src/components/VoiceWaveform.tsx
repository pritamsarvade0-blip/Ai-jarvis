import { useEffect, useRef } from 'react';
import { AssistantPhase } from '../types/jarvis';

interface VoiceWaveformProps {
  phase: AssistantPhase;
  micStream: MediaStream | null;
  accentColor?: string;
}

function hexToRgbTuple(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '56, 189, 248';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? '56, 189, 248' : `${r}, ${g}, ${b}`;
}

export function VoiceWaveform({ phase, micStream, accentColor = '#38bdf8' }: VoiceWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let dataArray: Uint8Array<ArrayBuffer> | null = null;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (micStream && phase === 'listening') {
      try {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtor) {
          audioCtx = new AudioCtor();
          const source = audioCtx.createMediaStreamSource(micStream);
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        }
      } catch {
        analyser = null;
      }
    }

    const bars = 28;
    const draw = (time: number) => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);

        const gap = rect.width / bars;
        const barWidth = Math.max(2, gap * 0.48);
        const midY = rect.height / 2;

        if (analyser && dataArray) {
          analyser.getByteFrequencyData(dataArray);
        }

        for (let i = 0; i < bars; i++) {
          const centerDist = 1 - Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
          let amp = 0.08;

          if (phase === 'stopped') {
            amp = 0.06;
          } else if (analyser && dataArray && phase === 'listening') {
            const idx = Math.floor((i / bars) * dataArray.length);
            amp = Math.max(0.1, (dataArray[idx] / 255) * (0.65 + centerDist * 0.55));
          } else if (!prefersReduced && phase === 'speaking') {
            amp = 0.22 + Math.abs(Math.sin(time * 0.008 + i * 0.45)) * 0.68 * (0.5 + centerDist * 0.5);
          } else if (!prefersReduced && phase === 'thinking') {
            amp = 0.16 + Math.abs(Math.sin(time * 0.005 + i * 0.3)) * 0.42 * (0.5 + centerDist * 0.5);
          } else if (!prefersReduced && (phase === 'listening' || phase === 'wake_listening')) {
            amp = 0.12 + Math.abs(Math.sin(time * 0.0035 + i * 0.35)) * (phase === 'listening' ? 0.34 : 0.16) * (0.45 + centerDist * 0.55);
          }

          const barH = Math.max(3, amp * rect.height * 0.85);
          const x = i * gap + (gap - barWidth) / 2;
          const y = midY - barH / 2;

          const rgb = hexToRgbTuple(accentColor);
          ctx.fillStyle =
            phase === 'stopped'
              ? 'rgba(239, 68, 68, 0.4)'
              : phase === 'speaking' || phase === 'listening'
                ? `rgba(${rgb}, ${0.52 + amp * 0.48})`
                : `rgba(${rgb}, ${0.28 + amp * 0.45})`;

          ctx.beginPath();
          const radius = barWidth / 2;
          ctx.roundRect(x, y, barWidth, barH, radius);
          ctx.fill();
        }
      }
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (audioCtx) {
        audioCtx.close().catch(() => undefined);
      }
    };
  }, [phase, micStream, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Voice activity waveform"
      className="h-12 w-full max-w-xs sm:max-w-sm"
    />
  );
}
