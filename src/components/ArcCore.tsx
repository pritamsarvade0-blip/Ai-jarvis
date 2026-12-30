import { useEffect, useRef, useState } from 'react';
import { AssistantPhase, DEFAULT_ORB_CONFIG, OrbConfig } from '../types/jarvis';

interface ArcCoreProps {
  phase: AssistantPhase;
  config?: OrbConfig;
  onActivate: () => void;
  disabled?: boolean;
  subtitle?: string;
  floatingMode?: boolean;
}

const PHASE_COPY: Record<AssistantPhase, string> = {
  idle: 'Tap core to speak',
  wake_listening: 'Say "Jarvis Wake Up"',
  listening: 'Listening…',
  thinking: 'Processing…',
  speaking: 'Speaking…',
  stopped: 'Mic paused',
};

const SIZE_CLASSES: Record<OrbConfig['size'], string> = {
  mini: 'h-32 w-32 sm:h-36 sm:w-36',
  compact: 'h-44 w-44 sm:h-48 sm:w-48 lg:h-52 lg:w-52',
  standard: 'h-56 w-56 sm:h-60 sm:w-60 lg:h-64 lg:w-64',
  large: 'h-64 w-64 sm:h-72 sm:w-72 lg:h-76 lg:w-76',
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 56, g: 189, b: 248 };
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return { r: 56, g: 189, b: 248 };
  }
  return { r, g, b };
}

function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Real-time 3D perspective-projected wireframe sphere with orbiting nodes */
function Sphere3DCanvas({
  primary,
  coreLight,
  speed,
  glow,
  ringCount,
  showNodes,
  isActive,
  isStopped,
}: {
  primary: string;
  coreLight: string;
  speed: number;
  glow: number;
  ringCount: number;
  showNodes: boolean;
  isActive: boolean;
  isStopped: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let angleY = 0;
    let angleX = 0.35;
    let angleZ = 0;
    const pRgb = hexToRgb(primary);
    const cRgb = hexToRgb(coreLight);

    const project = (x: number, y: number, z: number, radius: number, cx: number, cy: number) => {
      // Rotate Y
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      // Rotate X
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;

      // Subtle Z roll
      const cosZ = Math.cos(angleZ);
      const sinZ = Math.sin(angleZ);
      const x3 = x1 * cosZ - y2 * sinZ;
      const y3 = x1 * sinZ + y2 * cosZ;

      const persp = 3.2 / (3.2 - z2 * 0.9);
      return {
        sx: cx + x3 * radius * persp,
        sy: cy + y3 * radius * persp,
        z: z2,
      };
    };

    const drawFrame = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const tw = Math.round(rect.width * dpr);
        const th = Math.round(rect.height * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);

        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const radius = Math.min(cx, cy) * 0.72;

        // Glowing core nucleus
        const glowAlpha = (isActive ? 0.8 : 0.52) * (0.35 + glow * 0.65);
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.82);
        grad.addColorStop(0, `rgba(${cRgb.r}, ${cRgb.g}, ${cRgb.b}, ${glowAlpha})`);
        grad.addColorStop(0.35, `rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, ${glowAlpha * 0.5})`);
        grad.addColorStop(1, 'rgba(3, 6, 12, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
        ctx.fill();

        // Latitude rings
        const latCount = Math.max(2, ringCount + 2);
        for (let i = 1; i < latCount; i++) {
          const lat = (i / latCount) * Math.PI - Math.PI / 2;
          const rRing = Math.cos(lat);
          const yRing = Math.sin(lat);
          ctx.beginPath();
          const steps = 40;
          for (let s = 0; s <= steps; s++) {
            const theta = (s / steps) * Math.PI * 2;
            const pt = project(Math.cos(theta) * rRing, yRing, Math.sin(theta) * rRing, radius, cx, cy);
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = `rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, ${isActive ? 0.55 : 0.34})`;
          ctx.lineWidth = Math.max(0.8, rect.width / 220);
          ctx.stroke();
        }

        // Longitude meridian rings
        const lonCount = Math.max(3, ringCount * 2);
        for (let i = 0; i < lonCount; i++) {
          const lon = (i / lonCount) * Math.PI;
          ctx.beginPath();
          const steps = 42;
          for (let s = 0; s <= steps; s++) {
            const phi = (s / steps) * Math.PI * 2;
            const x = Math.cos(phi) * Math.cos(lon);
            const y = Math.sin(phi);
            const z = Math.cos(phi) * Math.sin(lon);
            const pt = project(x, y, z, radius, cx, cy);
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.strokeStyle = `rgba(${cRgb.r}, ${cRgb.g}, ${cRgb.b}, ${isActive ? 0.42 : 0.24})`;
          ctx.lineWidth = Math.max(0.75, rect.width / 240);
          ctx.stroke();
        }

        // Depth-shaded orbiting particle nodes
        if (showNodes) {
          const nodes = ringCount * 6;
          for (let i = 0; i < nodes; i++) {
            const phi = Math.acos(1 - (2 * (i + 0.5)) / nodes);
            const theta = Math.PI * (1 + Math.sqrt(5)) * i;
            const pt = project(
              Math.sin(phi) * Math.cos(theta),
              Math.cos(phi),
              Math.sin(phi) * Math.sin(theta),
              radius * 1.01,
              cx,
              cy
            );
            const depthAlpha = Math.max(0.18, (pt.z + 1) / 2);
            const dotR = Math.max(1.2, (rect.width / 115) * (0.65 + depthAlpha * 0.7));
            ctx.fillStyle = `rgba(${cRgb.r}, ${cRgb.g}, ${cRgb.b}, ${depthAlpha})`;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp central diamond nucleus
        ctx.fillStyle = `rgba(${cRgb.r}, ${cRgb.g}, ${cRgb.b}, 0.96)`;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(3, rect.width * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }

      if (!isStopped && !prefersReduced) {
        const mult = isActive ? 1.8 : 1;
        angleY += 0.011 * speed * mult;
        angleX = 0.36 + Math.sin(angleY * 0.5) * 0.24;
        angleZ += 0.004 * speed * mult;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    return () => window.cancelAnimationFrame(rafId);
  }, [primary, coreLight, speed, glow, ringCount, showNodes, isActive, isStopped]);

  return <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" />;
}

export function ArcCore({
  phase,
  config = DEFAULT_ORB_CONFIG,
  onActivate,
  disabled,
  subtitle,
  floatingMode = false,
}: ArcCoreProps) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number } | null>(null);
  const isActive = phase === 'listening' || phase === 'speaking' || phase === 'thinking';
  const isStopped = phase === 'stopped';
  const isWake = phase === 'wake_listening';

  const primary = isStopped ? '#ef4444' : config.primaryColor;
  const coreLight = isStopped ? '#fecaca' : config.coreColor;
  const glowFactor = isStopped ? 0.45 : config.glow / 100;

  const baseSpeed = Math.max(0.25, config.speed);
  const speedMultiplier = phase === 'thinking' ? 2.6 : isActive ? 1.55 : 1;
  const outerDuration = isStopped ? '0s' : `${(24 / (baseSpeed * speedMultiplier)).toFixed(2)}s`;
  const midDuration = isStopped ? '0s' : `${(14 / (baseSpeed * speedMultiplier)).toFixed(2)}s`;
  const innerDuration = isStopped ? '0s' : `${(9.5 / (baseSpeed * speedMultiplier)).toFixed(2)}s`;

  const bloomAlpha = Math.min(0.88, (isActive ? 0.58 : isWake ? 0.38 : 0.26) * (0.25 + glowFactor));
  const pulseStyle =
    isStopped || config.pulse === 'steady'
      ? {}
      : {
          animationDuration:
            config.pulse === 'energetic'
              ? isActive
                ? '0.9s'
                : '1.7s'
              : isActive
                ? '1.35s'
                : '3.6s',
        };
  const pulseClass = isStopped || config.pulse === 'steady' ? '' : 'jarvis-core-breathe';

  const gradId = `jarvis-core-grad-${config.style}-${floatingMode ? 'float' : 'main'}`;
  const sizeClass = floatingMode ? 'h-16 w-16' : SIZE_CLASSES[config.size];

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!config.enable3D || floatingMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 26, ry: nx * 26 });
  };

  const resetTilt = () => setTilt(null);

  const stageStyle =
    config.enable3D && !isStopped
      ? tilt
        ? {
            transform: `perspective(850px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            animation: 'none',
          }
        : { animationDuration: `${(10 / baseSpeed).toFixed(2)}s` }
      : undefined;

  return (
    <div className="flex flex-col items-center justify-center">
      <button
        type="button"
        onClick={onActivate}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        disabled={disabled}
        aria-label={isActive ? 'Stop listening or speaking' : 'Activate JARVIS voice assistant'}
        className={`group relative flex ${sizeClass} items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-[#03060c] active:scale-[0.96] transition-[width,height,transform] duration-300 cursor-pointer disabled:opacity-50`}
        style={{
          ['--tw-ring-color' as string]: primary,
          perspective: '900px',
        }}
      >
        {/* Dynamic radial ambient bloom */}
        <span
          className="pointer-events-none absolute inset-1 rounded-full transition-all duration-300"
          style={{
            background: `radial-gradient(circle, ${hexToRgba(primary, bloomAlpha)} 0%, rgba(3, 6, 12, 0) 72%)`,
          }}
        />

        {/* Expanding pulse rings during active listening/speaking */}
        {isActive && !isStopped && !floatingMode && (
          <>
            <span
              className="jarvis-wave-ring pointer-events-none absolute inset-4 rounded-full border"
              style={{ borderColor: hexToRgba(primary, 0.52) }}
            />
            <span
              className="jarvis-wave-ring-delayed pointer-events-none absolute inset-4 rounded-full border"
              style={{ borderColor: hexToRgba(coreLight, 0.34) }}
            />
          </>
        )}

        {/* 3D Gyro outer orbital rings wrapping ANY orb style when enable3D is active */}
        {config.enable3D && !isStopped && !floatingMode && (
          <>
            <span
              className="jarvis-gyro-ring-1 pointer-events-none absolute inset-0 rounded-full border"
              style={{
                borderColor: hexToRgba(primary, 0.38),
                borderTopColor: coreLight,
                animationDuration: `${(8 / (baseSpeed * speedMultiplier)).toFixed(2)}s`,
              }}
            />
            <span
              className="jarvis-gyro-ring-2 pointer-events-none absolute inset-2 rounded-full border"
              style={{
                borderColor: hexToRgba(coreLight, 0.25),
                borderRightColor: primary,
                animationDuration: `${(11 / (baseSpeed * speedMultiplier)).toFixed(2)}s`,
              }}
            />
          </>
        )}

        {/* 3D Stage */}
        <div
          className={`relative h-full w-full transition-transform duration-150 ${
            config.enable3D && !isStopped && !tilt ? 'jarvis-3d-stage' : ''
          }`}
          style={stageStyle}
        >
          {config.style === 'sphere3d' ? (
            <Sphere3DCanvas
              primary={primary}
              coreLight={coreLight}
              speed={baseSpeed}
              glow={glowFactor}
              ringCount={config.ringCount}
              showNodes={config.showNodes}
              isActive={isActive}
              isStopped={isStopped}
            />
          ) : (
            <svg
              viewBox="0 0 300 300"
              className="relative h-full w-full"
              style={{
                filter:
                  glowFactor > 0
                    ? `drop-shadow(0 0 ${Math.round(8 + glowFactor * 20)}px ${hexToRgba(primary, 0.24 + glowFactor * 0.26)})`
                    : 'none',
              }}
            >
              <defs>
                <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={coreLight} stopOpacity="0.98" />
                  <stop offset="32%" stopColor={primary} stopOpacity="0.85" />
                  <stop offset="70%" stopColor={primary} stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#03060c" stopOpacity="0" />
                </radialGradient>
              </defs>

              {config.showTicks && !floatingMode && (
                <g>
                  <circle cx="150" cy="150" r="143" fill="none" stroke={primary} strokeOpacity="0.16" strokeWidth="1" />
                  <circle
                    cx="150"
                    cy="150"
                    r="138"
                    fill="none"
                    stroke={primary}
                    strokeOpacity="0.3"
                    strokeWidth="5"
                    strokeDasharray="1.5 10.5"
                  />
                </g>
              )}

              {/* ARC REACTOR */}
              {config.style === 'arc' && (
                <>
                  {config.ringCount >= 4 && (
                    <g className={isStopped ? '' : 'jarvis-spin-reverse'} style={{ animationDuration: outerDuration }}>
                      <circle cx="150" cy="150" r="131" fill="none" stroke={primary} strokeOpacity="0.26" strokeWidth="1.5" strokeDasharray="36 24 8 24" />
                    </g>
                  )}
                  {config.ringCount >= 3 && (
                    <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: outerDuration }}>
                      <circle cx="150" cy="150" r="122" fill="none" stroke={primary} strokeOpacity={isActive ? '0.78' : '0.42'} strokeWidth="2.5" strokeDasharray="12 14 34 14" strokeLinecap="round" />
                      {config.showNodes && (
                        <>
                          <circle cx="150" cy="28" r="4" fill={coreLight} />
                          <circle cx="272" cy="150" r="3" fill={primary} />
                          <circle cx="28" cy="150" r="3" fill={primary} />
                        </>
                      )}
                    </g>
                  )}
                  {config.ringCount >= 2 && (
                    <g className={isStopped ? '' : 'jarvis-spin-reverse'} style={{ animationDuration: midDuration }}>
                      <circle cx="150" cy="150" r="98" fill="none" stroke={primary} strokeOpacity={isActive ? '0.95' : '0.62'} strokeWidth="7.5" strokeDasharray="44 19" strokeLinecap="round" />
                    </g>
                  )}
                  <circle cx="150" cy="150" r="76" fill="rgba(4, 10, 22, 0.88)" stroke={primary} strokeOpacity="0.52" strokeWidth="1.8" />
                  <g className={pulseClass} style={pulseStyle}>
                    <circle cx="150" cy="150" r="60" fill={`url(#${gradId})`} />
                    <polygon points="150,116 180,168 120,168" fill="none" stroke={coreLight} strokeOpacity="0.95" strokeWidth="2.6" strokeLinejoin="round" />
                    <circle cx="150" cy="152" r="11" fill={coreLight} />
                  </g>
                </>
              )}

              {/* ORBITAL ATOM */}
              {config.style === 'orbital' && (
                <>
                  <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: outerDuration }}>
                    <ellipse cx="150" cy="150" rx="126" ry="52" fill="none" stroke={primary} strokeOpacity="0.65" strokeWidth="2.2" />
                    {config.showNodes && <circle cx="276" cy="150" r="5" fill={coreLight} />}
                  </g>
                  {config.ringCount >= 2 && (
                    <g transform="rotate(60 150 150)">
                      <g className={isStopped ? '' : 'jarvis-spin-reverse'} style={{ animationDuration: midDuration }}>
                        <ellipse cx="150" cy="150" rx="124" ry="50" fill="none" stroke={primary} strokeOpacity="0.58" strokeWidth="2" />
                        {config.showNodes && <circle cx="26" cy="150" r="4.5" fill={coreLight} />}
                      </g>
                    </g>
                  )}
                  {config.ringCount >= 3 && (
                    <g transform="rotate(120 150 150)">
                      <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: innerDuration }}>
                        <ellipse cx="150" cy="150" rx="120" ry="48" fill="none" stroke={coreLight} strokeOpacity="0.45" strokeWidth="1.8" />
                        {config.showNodes && <circle cx="150" cy="102" r="4" fill={primary} />}
                      </g>
                    </g>
                  )}
                  <g className={pulseClass} style={pulseStyle}>
                    <circle cx="150" cy="150" r="54" fill={`url(#${gradId})`} />
                    <circle cx="150" cy="150" r="26" fill="rgba(4,10,22,0.75)" stroke={coreLight} strokeOpacity="0.85" strokeWidth="2" />
                    <circle cx="150" cy="150" r="12" fill={coreLight} />
                  </g>
                </>
              )}

              {/* SOLAR HALO */}
              {config.style === 'halo' && (
                <>
                  {config.ringCount >= 4 && (
                    <circle cx="150" cy="150" r="128" fill="none" stroke={primary} strokeOpacity="0.22" strokeWidth="1.5" />
                  )}
                  {config.ringCount >= 3 && (
                    <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: outerDuration }}>
                      <circle cx="150" cy="150" r="118" fill="none" stroke={primary} strokeOpacity="0.55" strokeWidth="4" strokeDasharray="85 30" strokeLinecap="round" />
                    </g>
                  )}
                  {config.ringCount >= 2 && (
                    <g className={isStopped ? '' : 'jarvis-spin-reverse'} style={{ animationDuration: midDuration }}>
                      <circle cx="150" cy="150" r="96" fill="none" stroke={coreLight} strokeOpacity="0.65" strokeWidth="2.5" strokeDasharray="60 40 16 40" strokeLinecap="round" />
                      {config.showNodes && <circle cx="150" cy="54" r="4.5" fill={coreLight} />}
                    </g>
                  )}
                  <g className={pulseClass} style={pulseStyle}>
                    <circle cx="150" cy="150" r="78" fill={`url(#${gradId})`} />
                    <circle cx="150" cy="150" r="64" fill="none" stroke={primary} strokeOpacity="0.85" strokeWidth="6" />
                    <circle cx="150" cy="150" r="46" fill="rgba(4,10,22,0.88)" stroke={coreLight} strokeOpacity="0.55" strokeWidth="1.5" />
                    <circle cx="150" cy="150" r="15" fill={coreLight} fillOpacity="0.9" />
                  </g>
                </>
              )}

              {/* NEURAL HEX */}
              {config.style === 'hex' && (
                <>
                  {config.ringCount >= 3 && (
                    <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: outerDuration }}>
                      <polygon points="150,24 259,87 259,213 150,276 41,213 41,87" fill="none" stroke={primary} strokeOpacity="0.45" strokeWidth="2.2" />
                      {config.showNodes && (
                        <>
                          <circle cx="150" cy="24" r="4.5" fill={coreLight} />
                          <circle cx="259" cy="213" r="4" fill={primary} />
                          <circle cx="41" cy="213" r="4" fill={primary} />
                        </>
                      )}
                    </g>
                  )}
                  {config.ringCount >= 2 && (
                    <g className={isStopped ? '' : 'jarvis-spin-reverse'} style={{ animationDuration: midDuration }}>
                      <polygon points="150,52 235,101 235,199 150,248 65,199 65,101" fill="none" stroke={coreLight} strokeOpacity="0.62" strokeWidth="3" strokeDasharray="24 14" />
                    </g>
                  )}
                  <g className={pulseClass} style={pulseStyle}>
                    <circle cx="150" cy="150" r="62" fill={`url(#${gradId})`} />
                    <polygon points="150,94 198,122 198,178 150,206 102,178 102,122" fill="rgba(4,10,22,0.85)" stroke={coreLight} strokeOpacity="0.9" strokeWidth="2.4" />
                    <polygon points="150,126 171,138 171,162 150,174 129,162 129,138" fill={coreLight} fillOpacity="0.92" />
                  </g>
                </>
              )}

              {/* PLASMA VORTEX */}
              {config.style === 'vortex' && (
                <>
                  <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: midDuration }}>
                    {Array.from({ length: Math.max(4, config.ringCount * 2) }).map((_, i, arr) => {
                      const angle = (360 / arr.length) * i;
                      return (
                        <path
                          key={angle}
                          d="M 150 150 Q 178 96 150 32"
                          fill="none"
                          stroke={i % 2 === 0 ? primary : coreLight}
                          strokeOpacity={i % 2 === 0 ? 0.72 : 0.45}
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          transform={`rotate(${angle} 150 150)`}
                        />
                      );
                    })}
                  </g>
                  <g className={isStopped ? '' : 'jarvis-spin-reverse'} style={{ animationDuration: innerDuration }}>
                    <circle cx="150" cy="150" r="92" fill="none" stroke={primary} strokeOpacity="0.4" strokeWidth="2" strokeDasharray="14 14" />
                    {config.showNodes && <circle cx="150" cy="58" r="4" fill={coreLight} />}
                  </g>
                  <g className={pulseClass} style={pulseStyle}>
                    <circle cx="150" cy="150" r="56" fill={`url(#${gradId})`} />
                    <circle cx="150" cy="150" r="24" fill="rgba(4,10,22,0.85)" stroke={coreLight} strokeWidth="2" />
                    <circle cx="150" cy="150" r="9" fill={coreLight} />
                  </g>
                </>
              )}

              {/* QUANTUM PRISM */}
              {config.style === 'prism' && (
                <>
                  {config.ringCount >= 3 && (
                    <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: outerDuration }}>
                      <rect x="64" y="64" width="172" height="172" rx="10" fill="none" stroke={primary} strokeOpacity="0.48" strokeWidth="2" />
                      {config.showNodes && (
                        <>
                          <circle cx="64" cy="64" r="4" fill={coreLight} />
                          <circle cx="236" cy="236" r="4" fill={coreLight} />
                        </>
                      )}
                    </g>
                  )}
                  <g className={isStopped ? '' : 'jarvis-spin-reverse'} style={{ animationDuration: midDuration }}>
                    <rect x="82" y="82" width="136" height="136" rx="8" fill="none" stroke={coreLight} strokeOpacity="0.68" strokeWidth="2.4" transform="rotate(45 150 150)" />
                  </g>
                  <g className={pulseClass} style={pulseStyle}>
                    <circle cx="150" cy="150" r="56" fill={`url(#${gradId})`} />
                    <polygon points="150,92 204,150 150,208 96,150" fill="rgba(4,10,22,0.82)" stroke={coreLight} strokeWidth="2.2" />
                    <polygon points="150,122 174,150 150,178 126,150" fill={coreLight} fillOpacity="0.9" />
                  </g>
                </>
              )}

              {/* PULSE RADAR */}
              {config.style === 'radar' && (
                <>
                  <line x1="150" y1="26" x2="150" y2="274" stroke={primary} strokeOpacity="0.2" strokeWidth="1" />
                  <line x1="26" y1="150" x2="274" y2="150" stroke={primary} strokeOpacity="0.2" strokeWidth="1" />
                  {Array.from({ length: config.ringCount }).map((_, i) => (
                    <circle
                      key={i}
                      cx="150"
                      cy="150"
                      r={44 + i * 28}
                      fill="none"
                      stroke={primary}
                      strokeOpacity={0.28 + i * 0.08}
                      strokeWidth="1.5"
                    />
                  ))}
                  <g className={isStopped ? '' : 'jarvis-spin-slow'} style={{ animationDuration: innerDuration }}>
                    <path d="M 150 150 L 150 28 A 122 122 0 0 1 256 88 Z" fill={`url(#${gradId})`} fillOpacity="0.55" />
                    <line x1="150" y1="150" x2="150" y2="28" stroke={coreLight} strokeWidth="2.4" strokeLinecap="round" />
                  </g>
                  {config.showNodes && (
                    <>
                      <circle cx="196" cy="108" r="4" fill={coreLight} />
                      <circle cx="108" cy="186" r="3.5" fill={primary} />
                    </>
                  )}
                  <circle cx="150" cy="150" r="10" fill={coreLight} />
                </>
              )}
            </svg>
          )}
        </div>
      </button>

      {!floatingMode && (
        <div className="mt-2.5 text-center">
          <p className="font-display text-sm sm:text-base font-medium tracking-wide" style={{ color: coreLight }}>
            {subtitle || PHASE_COPY[phase]}
          </p>
        </div>
      )}
    </div>
  );
}
