import { RotateCcw, Sliders, X } from 'lucide-react';
import { DEFAULT_ORB_CONFIG, OrbConfig, OrbPulse, OrbSize, OrbStyle } from '../types/jarvis';

interface OrbCustomizerProps {
  open: boolean;
  config: OrbConfig;
  onChange: (patch: Partial<OrbConfig>) => void;
  onReset: () => void;
  onClose: () => void;
}

const STYLE_OPTIONS: { id: OrbStyle; label: string; desc: string }[] = [
  { id: 'sphere3d', label: '3D Gyro Sphere', desc: 'True 3D wireframe' },
  { id: 'arc', label: 'Arc Reactor', desc: 'Classic core' },
  { id: 'orbital', label: 'Orbital Atom', desc: 'Elliptical rings' },
  { id: 'halo', label: 'Solar Halo', desc: 'Minimal glow' },
  { id: 'hex', label: 'Neural Hex', desc: 'Hex lattice' },
  { id: 'vortex', label: 'Plasma Vortex', desc: 'Spiral blades' },
  { id: 'prism', label: 'Quantum Prism', desc: 'Crystal diamond' },
  { id: 'radar', label: 'Pulse Radar', desc: 'Sonar sweep' },
];

const COLOR_PRESETS: { name: string; primary: string; core: string }[] = [
  { name: 'Neon Blue', primary: '#38bdf8', core: '#e0f2fe' },
  { name: 'Arc Gold', primary: '#f59e0b', core: '#fef3c7' },
  { name: 'Emerald', primary: '#34d399', core: '#d1fae5' },
  { name: 'Crimson', primary: '#f87171', core: '#fee2e2' },
  { name: 'Quantum Violet', primary: '#a78bfa', core: '#ede9fe' },
  { name: 'Ice White', primary: '#e2e8f0', core: '#ffffff' },
];

const SIZE_OPTIONS: { id: OrbSize; label: string }[] = [
  { id: 'mini', label: 'Mini' },
  { id: 'compact', label: 'Small' },
  { id: 'standard', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

const PULSE_OPTIONS: { id: OrbPulse; label: string }[] = [
  { id: 'breathe', label: 'Breathe' },
  { id: 'energetic', label: 'Energetic' },
  { id: 'steady', label: 'Steady' },
];

function lightenHex(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#e0f2fe';
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * 0.35 + 255 * 0.65));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * 0.35 + 255 * 0.65));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * 0.35 + 255 * 0.65));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function OrbCustomizer({ open, config, onChange, onReset, onClose }: OrbCustomizerProps) {
  if (!open) return null;

  const isDefault = JSON.stringify(config) === JSON.stringify(DEFAULT_ORB_CONFIG);

  return (
    <div
      role="dialog"
      aria-label="Customize JARVIS Orb"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-end bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full sm:w-[410px] sm:h-full max-h-[85vh] sm:max-h-full flex flex-col rounded-t-3xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-sky-400/20 bg-[#060c17] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-700" />

        <div className="flex items-center justify-between border-b border-sky-400/12 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-4 w-4" style={{ color: config.primaryColor }} />
            <div>
              <h2 className="font-display text-base font-semibold text-white">Customize Orb</h2>
              <p className="text-xs text-slate-400">8 styles · 3D rotation · auto-saved</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close orb customizer"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* 8 Orb styles */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-300">Orb Style</p>
            <div className="grid grid-cols-2 gap-2">
              {STYLE_OPTIONS.map((opt) => {
                const active = config.style === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ style: opt.id })}
                    className={`min-h-[54px] rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'bg-white/8 text-white'
                        : 'border-white/10 bg-[#0a1220] text-slate-300 hover:border-white/25'
                    }`}
                    style={active ? { borderColor: config.primaryColor } : undefined}
                  >
                    <p className="text-xs font-semibold truncate">{opt.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400 truncate">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color theme */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-300">Color Theme</p>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <span>Custom</span>
                <input
                  type="color"
                  value={config.primaryColor}
                  onChange={(e) => {
                    const hex = e.target.value;
                    onChange({ primaryColor: hex, coreColor: lightenHex(hex) });
                  }}
                  aria-label="Pick custom orb color"
                  className="h-7 w-7 cursor-pointer rounded-md border border-white/20 bg-transparent p-0"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {COLOR_PRESETS.map((preset) => {
                const active = config.primaryColor.toLowerCase() === preset.primary.toLowerCase();
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => onChange({ primaryColor: preset.primary, coreColor: preset.core })}
                    className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-2.5 text-xs font-medium transition-colors ${
                      active ? 'bg-white/8 text-white' : 'border-white/10 bg-[#0a1220] text-slate-300 hover:border-white/25'
                    }`}
                    style={active ? { borderColor: preset.primary } : undefined}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: preset.primary,
                        boxShadow: `0 0 10px ${preset.primary}88`,
                      }}
                    />
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size including Mini */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-300">Orb Size</p>
            <div className="grid grid-cols-4 gap-2">
              {SIZE_OPTIONS.map((opt) => {
                const active = config.size === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ size: opt.id })}
                    className={`min-h-[42px] rounded-xl border text-xs font-medium transition-colors ${
                      active ? 'bg-white/8 text-white' : 'border-white/10 bg-[#0a1220] text-slate-400 hover:text-white'
                    }`}
                    style={active ? { borderColor: config.primaryColor } : undefined}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pulse */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-300">Pulse Energy</p>
            <div className="grid grid-cols-3 gap-2">
              {PULSE_OPTIONS.map((opt) => {
                const active = config.pulse === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ pulse: opt.id })}
                    className={`min-h-[42px] rounded-xl border text-xs font-medium transition-colors ${
                      active ? 'bg-white/8 text-white' : 'border-white/10 bg-[#0a1220] text-slate-400 hover:text-white'
                    }`}
                    style={active ? { borderColor: config.primaryColor } : undefined}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-5 pt-1">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Rotation Speed</span>
                <span className="font-mono-num text-white">{config.speed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={config.speed}
                aria-label="Rotation speed"
                onChange={(e) => onChange({ speed: Number(e.target.value) })}
                className="jarvis-slider w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Glow Intensity</span>
                <span className="font-mono-num text-white">{config.glow}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={config.glow}
                aria-label="Glow intensity"
                onChange={(e) => onChange({ glow: Number(e.target.value) })}
                className="jarvis-slider w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Orbital Rings</span>
                <span className="font-mono-num text-white">{config.ringCount}</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                step={1}
                value={config.ringCount}
                aria-label="Orbital rings count"
                onChange={(e) => onChange({ ringCount: Number(e.target.value) })}
                className="jarvis-slider w-full"
              />
            </div>
          </div>

          {/* 3D & Detail toggles */}
          <div className="divide-y divide-white/8 border-t border-white/8 pt-1">
            {[
              { key: 'enable3D' as const, label: '3D Rotation & Gyro Tilt', value: config.enable3D },
              { key: 'floatingMiniOrb' as const, label: 'Floating Mini Orb (Other Tabs)', value: config.floatingMiniOrb },
              { key: 'showNodes' as const, label: 'Orbiting Energy Nodes', value: config.showNodes },
              { key: 'showTicks' as const, label: 'Outer Calibration Dial', value: config.showTicks },
            ].map(({ key, label, value }) => (
              <div key={key} className="flex items-center justify-between gap-3 py-3.5">
                <span className="text-sm text-slate-200">{label}</span>
                <button
                  type="button"
                  onClick={() => onChange({ [key]: !value })}
                  aria-pressed={value}
                  className="min-h-[38px] min-w-[60px] shrink-0 rounded-lg border px-3 text-xs font-semibold transition-colors"
                  style={
                    value
                      ? { backgroundColor: config.primaryColor, borderColor: config.primaryColor, color: '#03060c' }
                      : { backgroundColor: '#0a1220', borderColor: 'rgba(255,255,255,0.14)', color: '#cbd5e1' }
                  }
                >
                  {value ? 'On' : 'Off'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-sky-400/12 px-5 py-4 pb-safe">
          <button
            type="button"
            onClick={onReset}
            disabled={isDefault}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 px-4 text-xs font-medium text-slate-200 hover:bg-white/5 transition-colors disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl text-sm font-semibold text-[#03060c] transition-opacity hover:opacity-90"
            style={{ backgroundColor: config.primaryColor }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
