import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Loader2, Pause, Play, RefreshCw, Wand2 } from 'lucide-react';
import { OrbConfig } from '../types/jarvis';

export type Model3DType =
  | 'sphere'
  | 'torus'
  | 'crystal'
  | 'pyramid'
  | 'helix'
  | 'station'
  | 'mech'
  | 'reactor';

export interface PromptBlueprint {
  id: string;
  title: string;
  prompt: string;
  negativePrompt: string;
  modelType: Model3DType;
  primaryColor: string;
  secondaryColor: string;
  coreColor: string;
  lighting: 'studio' | 'neon' | 'dramatic' | 'cosmic';
  createdAt: number;
}

interface Studio3DViewProps {
  orbConfig: OrbConfig;
  onApplyToOrb: (patch: Partial<OrbConfig>) => void;
}

const DEFAULT_BLUEPRINT: PromptBlueprint = {
  id: 'default-core',
  title: 'Quantum Energy Core',
  prompt:
    'Futuristic spherical quantum reactor core with layered titanium wireframe rings, floating luminous energy nodes, brushed obsidian housing, crisp neon cyan rim lighting, volumetric center glow, centered 3/4 isometric studio view, ultra-clean Octane 3D render on deep matte black background.',
  negativePrompt: 'blurry, low poly artifacts, text watermark, clutter, washed out lighting',
  modelType: 'reactor',
  primaryColor: '#38bdf8',
  secondaryColor: '#0284c7',
  coreColor: '#e0f2fe',
  lighting: 'neon',
  createdAt: Date.now(),
};

const MODEL_LABELS: { id: Model3DType; label: string }[] = [
  { id: 'reactor', label: 'Reactor' },
  { id: 'sphere', label: 'Sphere' },
  { id: 'torus', label: 'Torus' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'pyramid', label: 'Pyramid' },
  { id: 'helix', label: 'Helix' },
  { id: 'station', label: 'Station' },
  { id: 'mech', label: 'Mech Core' },
];

const STYLE_HINTS = [
  'futuristic sci-fi 3D render',
  'hyper-realistic metallic hardware',
  'holographic neon wireframe',
  'minimalist obsidian glass sculpture',
];

const INSTANT_PRESETS: PromptBlueprint[] = [
  {
    id: 'preset-reactor',
    title: 'Arc Reactor Mk',
    prompt: 'Precision spherical arc reactor core wrapped in rotating titanium rings, electric blue core glow, dark obsidian chamber, sharp specular highlights, clean 3D studio render.',
    negativePrompt: 'blurry, low contrast, text watermark',
    modelType: 'reactor',
    primaryColor: '#38bdf8',
    secondaryColor: '#0284c7',
    coreColor: '#e0f2fe',
    lighting: 'neon',
    createdAt: 1,
  },
  {
    id: 'preset-mech',
    title: 'Cyber Mech Head',
    prompt: 'Futuristic armored mech helmet wireframe with glowing golden visor optics, angular brushed alloy plates, rim lighting on pitch black backdrop, cinematic 3D render.',
    negativePrompt: 'cartoon, blurry edges, watermark',
    modelType: 'mech',
    primaryColor: '#f59e0b',
    secondaryColor: '#b45309',
    coreColor: '#fef3c7',
    lighting: 'dramatic',
    createdAt: 2,
  },
  {
    id: 'preset-crystal',
    title: 'Emerald Crystal',
    prompt: 'Faceted levitating emerald energy crystal with internal caustic light veins, floating geometric vertices, soft volumetric glow, 3D product render on matte black.',
    negativePrompt: 'noise, dull lighting, text',
    modelType: 'crystal',
    primaryColor: '#34d399',
    secondaryColor: '#059669',
    coreColor: '#d1fae5',
    lighting: 'cosmic',
    createdAt: 3,
  },
  {
    id: 'preset-station',
    title: 'Orbital Station',
    prompt: 'Minimalist deep-space rotating ring habitat connected by illuminated radial spokes to a bright central hub, crisp blue wireframe geometry, orbital 3D studio view.',
    negativePrompt: 'clutter, lens flare, low detail',
    modelType: 'station',
    primaryColor: '#818cf8',
    secondaryColor: '#4338ca',
    coreColor: '#e0e7ff',
    lighting: 'studio',
    createdAt: 4,
  },
  {
    id: 'preset-helix',
    title: 'Bio DNA Helix',
    prompt: 'Luminous double-helix molecular strand formed of glowing cyan and magenta energy nodes, clean scientific holographic wireframe, dark studio depth of field.',
    negativePrompt: 'blurry, overcrowded, text',
    modelType: 'helix',
    primaryColor: '#a78bfa',
    secondaryColor: '#6d28d9',
    coreColor: '#ede9fe',
    lighting: 'neon',
    createdAt: 5,
  },
  {
    id: 'preset-pyramid',
    title: 'Quantum Pyramid',
    prompt: 'Floating obsidian quantum pyramid enclosing a glowing crimson tetrahedron core, razor-sharp wireframe edges, dramatic cyber rim light, centered 3D render.',
    negativePrompt: 'washed out, watermark, blurry',
    modelType: 'pyramid',
    primaryColor: '#f87171',
    secondaryColor: '#b91c1c',
    coreColor: '#fee2e2',
    lighting: 'dramatic',
    createdAt: 6,
  },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 56, g: 189, b: 248 };
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return { r: 56, g: 189, b: 248 };
  return { r, g, b };
}

function draw3DScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bp: PromptBlueprint,
  rotX: number,
  rotY: number,
  zoom: number
) {
  const p = hexToRgb(bp.primaryColor);
  const s = hexToRgb(bp.secondaryColor);
  const c = hexToRgb(bp.coreColor);
  const cx = width / 2;
  const cy = height / 2;
  const baseR = Math.min(width, height) * 0.31 * zoom;

  // Backdrop gradient based on lighting preset
  ctx.fillStyle = bp.lighting === 'studio' ? '#070b12' : '#03060c';
  ctx.fillRect(0, 0, width, height);

  const bgGrad = ctx.createRadialGradient(cx, cy, baseR * 0.08, cx, cy, Math.max(width, height) * 0.65);
  const bloomStrength = bp.lighting === 'neon' ? 0.3 : bp.lighting === 'cosmic' ? 0.28 : 0.2;
  bgGrad.addColorStop(0, `rgba(${p.r}, ${p.g}, ${p.b}, ${bloomStrength})`);
  bgGrad.addColorStop(0.5, `rgba(${s.r}, ${s.g}, ${s.b}, ${bloomStrength * 0.28})`);
  bgGrad.addColorStop(1, 'rgba(3, 6, 12, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle floor perspective grid
  ctx.save();
  ctx.strokeStyle = `rgba(${p.r}, ${p.g}, ${p.b}, 0.1)`;
  ctx.lineWidth = Math.max(0.8, width / 900);
  const horizonY = cy + baseR * 1.15;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * baseR * 0.32, horizonY);
    ctx.lineTo(cx + i * baseR * 0.9, height);
    ctx.stroke();
  }
  for (let j = 0; j < 4; j++) {
    const yy = horizonY + (height - horizonY) * (j / 3.5);
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(width, yy);
    ctx.stroke();
  }
  ctx.restore();

  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);

  const proj = (x: number, y: number, z: number) => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const f = 3.1 / (3.1 - z2 * 0.85);
    return { sx: cx + x1 * baseR * f, sy: cy + y2 * baseR * f, z: z2 };
  };

  const drawSegment = (
    a: [number, number, number],
    b: [number, number, number],
    rgb: { r: number; g: number; b: number },
    lw = 1.4,
    alphaBoost = 0.6
  ) => {
    const pa = proj(a[0], a[1], a[2]);
    const pb = proj(b[0], b[1], b[2]);
    const depth = (pa.z + pb.z) / 2;
    const alpha = Math.max(0.14, Math.min(0.95, alphaBoost * (0.45 + (depth + 1.2) * 0.36)));
    ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
    ctx.lineWidth = Math.max(0.8, lw * (width / 520));
    ctx.beginPath();
    ctx.moveTo(pa.sx, pa.sy);
    ctx.lineTo(pb.sx, pb.sy);
    ctx.stroke();
  };

  const drawNode = (pt: [number, number, number], radius: number, rgb: { r: number; g: number; b: number }) => {
    const pp = proj(pt[0], pt[1], pt[2]);
    const alpha = Math.max(0.25, Math.min(1, 0.55 + pp.z * 0.35));
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
    ctx.beginPath();
    ctx.arc(pp.sx, pp.sy, Math.max(1.8, radius * (width / 520)), 0, Math.PI * 2);
    ctx.fill();
  };

  // Core radial nucleus glow
  const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, baseR * 0.62);
  coreGlow.addColorStop(0, `rgba(${c.r}, ${c.g}, ${c.b}, 0.9)`);
  coreGlow.addColorStop(0.35, `rgba(${p.r}, ${p.g}, ${p.b}, 0.42)`);
  coreGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 0.62, 0, Math.PI * 2);
  ctx.fill();

  const mt = bp.modelType;

  if (mt === 'sphere' || mt === 'reactor') {
    const latSteps = mt === 'reactor' ? 6 : 8;
    const lonSteps = mt === 'reactor' ? 8 : 12;
    for (let i = 1; i < latSteps; i++) {
      const lat = (i / latSteps) * Math.PI - Math.PI / 2;
      const r = Math.cos(lat);
      const y = Math.sin(lat);
      for (let j = 0; j < 36; j++) {
        const a1 = (j / 36) * Math.PI * 2;
        const a2 = ((j + 1) / 36) * Math.PI * 2;
        drawSegment([Math.cos(a1) * r, y, Math.sin(a1) * r], [Math.cos(a2) * r, y, Math.sin(a2) * r], p, 1.3, 0.72);
      }
    }
    for (let i = 0; i < lonSteps; i++) {
      const lon = (i / lonSteps) * Math.PI;
      for (let j = 0; j < 36; j++) {
        const a1 = (j / 36) * Math.PI * 2;
        const a2 = ((j + 1) / 36) * Math.PI * 2;
        drawSegment(
          [Math.cos(a1) * Math.cos(lon), Math.sin(a1), Math.cos(a1) * Math.sin(lon)],
          [Math.cos(a2) * Math.cos(lon), Math.sin(a2), Math.cos(a2) * Math.sin(lon)],
          c,
          1.1,
          0.52
        );
      }
    }
    if (mt === 'reactor') {
      // Extra tilted armor ring
      for (let j = 0; j < 44; j++) {
        const a1 = (j / 44) * Math.PI * 2;
        const a2 = ((j + 1) / 44) * Math.PI * 2;
        drawSegment(
          [Math.cos(a1) * 1.28, Math.sin(a1) * 0.25, Math.sin(a1) * 1.28],
          [Math.cos(a2) * 1.28, Math.sin(a2) * 0.25, Math.sin(a2) * 1.28],
          c,
          2.2,
          0.9
        );
        if (j % 4 === 0) {
          drawNode([Math.cos(a1) * 1.28, Math.sin(a1) * 0.25, Math.sin(a1) * 1.28], 3.2, c);
        }
      }
    }
  } else if (mt === 'torus') {
    const R = 0.85;
    const r = 0.34;
    const uSeg = 24;
    const vSeg = 14;
    for (let u = 0; u < uSeg; u++) {
      const tu = (u / uSeg) * Math.PI * 2;
      const tuNext = ((u + 1) / uSeg) * Math.PI * 2;
      for (let v = 0; v < vSeg; v++) {
        const tv = (v / vSeg) * Math.PI * 2;
        const tvNext = ((v + 1) / vSeg) * Math.PI * 2;
        const pt = (a: number, b: number): [number, number, number] => [
          (R + r * Math.cos(b)) * Math.cos(a),
          r * Math.sin(b),
          (R + r * Math.cos(b)) * Math.sin(a),
        ];
        drawSegment(pt(tu, tv), pt(tuNext, tv), p, 1.3, 0.72);
        drawSegment(pt(tu, tv), pt(tu, tvNext), c, 1.0, 0.45);
      }
    }
  } else if (mt === 'crystal') {
    const top: [number, number, number] = [0, -1.25, 0];
    const bottom: [number, number, number] = [0, 1.25, 0];
    const sides = 6;
    const upper: [number, number, number][] = [];
    const lower: [number, number, number][] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      upper.push([Math.cos(a) * 0.72, -0.32, Math.sin(a) * 0.72]);
      lower.push([Math.cos(a + Math.PI / sides) * 0.62, 0.38, Math.sin(a + Math.PI / sides) * 0.62]);
    }
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      drawSegment(top, upper[i], c, 2.0, 0.88);
      drawSegment(upper[i], upper[next], p, 1.8, 0.8);
      drawSegment(upper[i], lower[i], p, 1.6, 0.7);
      drawSegment(upper[next], lower[i], s, 1.3, 0.58);
      drawSegment(lower[i], lower[next], p, 1.8, 0.8);
      drawSegment(lower[i], bottom, c, 2.0, 0.88);
      drawNode(upper[i], 3.2, c);
      drawNode(lower[i], 2.6, p);
    }
    drawNode(top, 4.2, c);
    drawNode(bottom, 4.2, c);
  } else if (mt === 'pyramid') {
    const apex: [number, number, number] = [0, -1.05, 0];
    const base: [number, number, number][] = [
      [-0.95, 0.75, -0.95],
      [0.95, 0.75, -0.95],
      [0.95, 0.75, 0.95],
      [-0.95, 0.75, 0.95],
    ];
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      drawSegment(apex, base[i], c, 2.2, 0.92);
      drawSegment(base[i], base[next], p, 2.0, 0.85);
      // Inner floating tetra
      const innerA: [number, number, number] = [apex[0], apex[1] + 0.52, apex[2]];
      const innerB: [number, number, number] = [base[i][0] * 0.5, 0.3, base[i][2] * 0.5];
      const innerN: [number, number, number] = [base[next][0] * 0.5, 0.3, base[next][2] * 0.5];
      drawSegment(innerA, innerB, p, 1.4, 0.72);
      drawSegment(innerB, innerN, s, 1.4, 0.7);
      drawNode(base[i], 3.5, c);
    }
    drawNode(apex, 4.6, c);
  } else if (mt === 'helix') {
    const steps = 44;
    for (let i = 0; i < steps; i++) {
      const t1 = (i / steps) * Math.PI * 4 - Math.PI * 2;
      const t2 = ((i + 1) / steps) * Math.PI * 4 - Math.PI * 2;
      const y1 = -1.1 + (i / steps) * 2.2;
      const y2 = -1.1 + ((i + 1) / steps) * 2.2;
      const r = 0.65;
      const a1: [number, number, number] = [Math.cos(t1) * r, y1, Math.sin(t1) * r];
      const a2: [number, number, number] = [Math.cos(t2) * r, y2, Math.sin(t2) * r];
      const b1: [number, number, number] = [-Math.cos(t1) * r, y1, -Math.sin(t1) * r];
      const b2: [number, number, number] = [-Math.cos(t2) * r, y2, -Math.sin(t2) * r];
      drawSegment(a1, a2, c, 2.2, 0.9);
      drawSegment(b1, b2, p, 2.2, 0.9);
      if (i % 3 === 0) {
        drawSegment(a1, b1, s, 1.3, 0.65);
        drawNode(a1, 2.8, c);
        drawNode(b1, 2.8, p);
      }
    }
  } else if (mt === 'station') {
    // Rotating ring habitat + central hub + spokes
    for (let j = 0; j < 40; j++) {
      const a1 = (j / 40) * Math.PI * 2;
      const a2 = ((j + 1) / 40) * Math.PI * 2;
      drawSegment([Math.cos(a1) * 1.15, 0, Math.sin(a1) * 1.15], [Math.cos(a2) * 1.15, 0, Math.sin(a2) * 1.15], p, 2.4, 0.9);
      drawSegment([Math.cos(a1) * 0.95, 0.14, Math.sin(a1) * 0.95], [Math.cos(a2) * 0.95, 0.14, Math.sin(a2) * 0.95], c, 1.4, 0.65);
      if (j % 5 === 0) {
        drawSegment([0, 0, 0], [Math.cos(a1) * 1.15, 0, Math.sin(a1) * 1.15], s, 1.5, 0.72);
        drawNode([Math.cos(a1) * 1.15, 0, Math.sin(a1) * 1.15], 3.0, c);
      }
    }
    drawSegment([0, -1.0, 0], [0, 1.0, 0], c, 2.4, 0.92);
    drawNode([0, -1.0, 0], 3.8, c);
    drawNode([0, 1.0, 0], 3.8, c);
    drawNode([0, 0, 0], 5.5, c);
  } else {
    // Mech core helmet/cube wireframe
    const pts: [number, number, number][] = [
      [-0.65, -0.75, -0.65], [0.65, -0.75, -0.65], [0.65, -0.75, 0.65], [-0.65, -0.75, 0.65],
      [-0.78, 0.1, -0.78], [0.78, 0.1, -0.78], [0.78, 0.1, 0.78], [-0.78, 0.1, 0.78],
      [-0.48, 0.85, -0.52], [0.48, 0.85, -0.52], [0.48, 0.85, 0.52], [-0.48, 0.85, 0.52],
    ];
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      drawSegment(pts[i], pts[n], c, 2.0, 0.88);
      drawSegment(pts[i + 4], pts[n + 4], p, 2.0, 0.88);
      drawSegment(pts[i + 8], pts[n + 8], s, 1.8, 0.82);
      drawSegment(pts[i], pts[i + 4], p, 1.6, 0.75);
      drawSegment(pts[i + 4], pts[i + 8], p, 1.6, 0.75);
      drawNode(pts[i + 4], 3.0, c);
    }
    // Glowing visor bar
    drawSegment([-0.46, -0.1, 0.79], [0.46, -0.1, 0.79], c, 4.2, 1.0);
    drawNode([-0.42, -0.1, 0.79], 3.4, c);
    drawNode([0.42, -0.1, 0.79], 3.4, c);
  }
}

export function Studio3DView({ orbConfig, onApplyToOrb }: Studio3DViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [idea, setIdea] = useState('');
  const [styleHint, setStyleHint] = useState(STYLE_HINTS[0]);
  const [blueprint, setBlueprint] = useState<PromptBlueprint>(DEFAULT_BLUEPRINT);
  const [history, setHistory] = useState<PromptBlueprint[]>([DEFAULT_BLUEPRINT]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);
  const [zoom, setZoom] = useState(1);

  const rotRef = useRef({ x: 0.34, y: 0.45 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const tick = () => {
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
        draw3DScene(ctx, rect.width, rect.height, blueprint, rotRef.current.x, rotRef.current.y, zoom);
      }
      if (autoSpin && !dragRef.current.active) {
        rotRef.current.y += 0.008;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [blueprint, autoSpin, zoom]);

  const handleGeneratePrompt = async (autoInvent: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/jarvis/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idea: autoInvent ? '' : idea.trim(),
          styleHint,
          autoInvent,
        }),
      });
      const data = (await res.json()) as Partial<PromptBlueprint> & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not generate 3D prompt.');
      const next: PromptBlueprint = {
        id: `bp-${Date.now()}`,
        title: data.title || '3D Concept',
        prompt: data.prompt || DEFAULT_BLUEPRINT.prompt,
        negativePrompt: data.negativePrompt || DEFAULT_BLUEPRINT.negativePrompt,
        modelType: (data.modelType as Model3DType) || 'reactor',
        primaryColor: data.primaryColor || '#38bdf8',
        secondaryColor: data.secondaryColor || '#0284c7',
        coreColor: data.coreColor || '#e0f2fe',
        lighting: data.lighting || 'neon',
        createdAt: Date.now(),
      };
      setBlueprint(next);
      setHistory((prev) => [next, ...prev.slice(0, 7)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prompt generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPNG = () => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 1024;
    offscreen.height = 1024;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    draw3DScene(ctx, 1024, 1024, blueprint, rotRef.current.x, rotRef.current.y, zoom);
    const link = document.createElement('a');
    link.download = `jarvis-3d-${blueprint.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.href = offscreen.toDataURL('image/png');
    link.click();
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(blueprint.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <div className="border-b border-sky-400/12 pb-4">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          3D Model & Auto Prompt Studio
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          JARVIS generates rich 3D prompts automatically and renders an interactive 3D model you can rotate and export as PNG.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive 3D Viewport */}
        <div className="lg:col-span-6 flex flex-col rounded-2xl border border-sky-400/18 bg-[#070d18] overflow-hidden">
          <div className="flex items-center justify-between border-b border-sky-400/12 px-5 py-3">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-white">{blueprint.title}</p>
              <p className="text-[11px] text-slate-400">Drag to rotate 360° · {blueprint.lighting} lighting</p>
            </div>
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              aria-label={autoSpin ? 'Pause rotation' : 'Resume rotation'}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-400/20 px-3 text-xs text-sky-200 hover:bg-sky-500/10 transition-colors whitespace-nowrap"
            >
              {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoSpin ? 'Pause' : 'Rotate'}
            </button>
          </div>

          <div className="relative aspect-square sm:aspect-[5/4] w-full bg-[#03060c] touch-none select-none">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.lastX;
                const dy = e.clientY - dragRef.current.lastY;
                rotRef.current.y += dx * 0.012;
                rotRef.current.x = Math.max(-1.3, Math.min(1.3, rotRef.current.x + dy * 0.012));
                dragRef.current.lastX = e.clientX;
                dragRef.current.lastY = e.clientY;
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerCancel={() => {
                dragRef.current.active = false;
              }}
              className="h-full w-full cursor-grab active:cursor-grabbing"
              aria-label="Interactive 3D model preview"
            />
          </div>

          <div className="border-t border-sky-400/12 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 whitespace-nowrap">Zoom</span>
              <input
                type="range"
                min={0.65}
                max={1.45}
                step={0.05}
                value={zoom}
                aria-label="3D model zoom"
                onChange={(e) => setZoom(Number(e.target.value))}
                className="jarvis-slider flex-1"
              />
              <span className="font-mono-num text-xs text-sky-200 w-10 text-right">{Math.round(zoom * 100)}%</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadPNG}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#03060c] transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: blueprint.primaryColor }}
              >
                <Download className="h-4 w-4" />
                Save 3D PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  onApplyToOrb({
                    primaryColor: blueprint.primaryColor,
                    coreColor: blueprint.coreColor,
                    style:
                      blueprint.modelType === 'torus'
                        ? 'orbital'
                        : blueprint.modelType === 'crystal' || blueprint.modelType === 'pyramid'
                          ? 'prism'
                          : blueprint.modelType === 'reactor'
                            ? 'arc'
                            : 'sphere3d',
                  })
                }
                className="min-h-[44px] rounded-xl border border-sky-400/25 px-4 text-xs font-medium text-sky-100 hover:bg-sky-500/10 transition-colors whitespace-nowrap"
              >
                Apply to Orb
              </button>
            </div>
          </div>
        </div>

        {/* Auto Prompt Generator */}
        <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-sky-400/18 bg-[#070d18] p-5 sm:p-6 space-y-5">
          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">Auto Prompt Generator</h3>

            <div className="space-y-2">
              <label htmlFor="studio-idea" className="text-xs text-slate-300">
                Your idea in English or Hindi (optional)
              </label>
              <input
                id="studio-idea"
                type="text"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g. Iron Man style flying reactor, crystal dragon, neon robot..."
                className="min-h-[46px] w-full rounded-xl border border-sky-400/20 bg-[#0a1220] px-4 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="studio-style" className="text-xs text-slate-300">Render Style</label>
              <select
                id="studio-style"
                value={styleHint}
                onChange={(e) => setStyleHint(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-sky-400/20 bg-[#0a1220] px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                {STYLE_HINTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleGeneratePrompt(false)}
                disabled={loading}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#03060c] transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                style={{ backgroundColor: orbConfig.primaryColor }}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                Generate Prompt
              </button>
              <button
                type="button"
                onClick={() => void handleGeneratePrompt(true)}
                disabled={loading}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-sky-400/30 bg-[#0a1220] px-4 text-sm font-medium text-sky-100 hover:bg-sky-500/10 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Auto Invent Idea
              </button>
            </div>

            {error && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
                {error}
              </p>
            )}

            {/* Instant 0ms Presets */}
            <div className="space-y-2 pt-1">
              <p className="text-xs text-slate-300">Instant 3D Presets</p>
              <div className="grid grid-cols-3 gap-2">
                {INSTANT_PRESETS.map((preset) => {
                  const active = blueprint.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setBlueprint({ ...preset, createdAt: Date.now() });
                        setError(null);
                      }}
                      className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                        active ? 'bg-white/10 text-white' : 'border-white/10 bg-[#0a1220] text-slate-300 hover:border-white/25'
                      }`}
                      style={active ? { borderColor: preset.primaryColor } : undefined}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: preset.primaryColor }}
                      />
                      <span className="truncate">{preset.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3D Geometry picker */}
            <div className="space-y-2 pt-1">
              <p className="text-xs text-slate-300">3D Geometry Shape</p>
              <div className="grid grid-cols-4 gap-2">
                {MODEL_LABELS.map((m) => {
                  const active = blueprint.modelType === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setBlueprint((prev) => ({ ...prev, modelType: m.id }))}
                      className={`min-h-[38px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                        active ? 'bg-white/10 text-white' : 'border-white/10 bg-[#0a1220] text-slate-400 hover:text-white'
                      }`}
                      style={active ? { borderColor: blueprint.primaryColor } : undefined}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Generated Prompt Card */}
          <div className="rounded-xl border border-sky-400/15 bg-[#0a1220] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-sky-300">Generated 3D Prompt</p>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-400/20 px-2.5 text-xs text-sky-100 hover:bg-sky-500/10 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-100">{blueprint.prompt}</p>
            <p className="text-[11px] text-slate-400">Avoid: {blueprint.negativePrompt}</p>
            <div className="flex items-center gap-2 pt-1">
              {[blueprint.primaryColor, blueprint.secondaryColor, blueprint.coreColor].map((col, idx) => (
                <span key={`${col}-${idx}`} className="flex items-center gap-1.5 text-[11px] font-mono-num text-slate-300">
                  <span className="h-3 w-3 rounded-full border border-white/20" style={{ backgroundColor: col }} />
                  {col}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent generated presets */}
      {history.length > 1 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-semibold text-white">Recent Prompts</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setBlueprint(item)}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  blueprint.id === item.id
                    ? 'border-sky-400 bg-sky-500/10'
                    : 'border-sky-400/12 bg-[#070d18] hover:border-sky-400/35'
                }`}
              >
                <p className="truncate text-sm font-medium text-white">{item.title}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {item.modelType} · {item.lighting}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
