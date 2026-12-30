import { useState } from 'react';
import {
  BatteryCharging,
  BatteryFull,
  Bluetooth,
  Camera,
  ExternalLink,
  Flashlight,
  Globe,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCw,
  SkipBack,
  SkipForward,
  Sun,
  Trash2,
  Volume2,
  Wifi,
  Bell,
} from 'lucide-react';
import { APP_SHORTCUTS } from '../lib/appLaunchers';
import { SYNTH_TRACKS } from '../lib/audioEngine';
import { AlarmItem, DeviceState, RealBatteryState, RealNetworkState } from '../types/jarvis';

interface ControlsViewProps {
  device: DeviceState;
  battery: RealBatteryState;
  network: RealNetworkState;
  alarms: AlarmItem[];
  onUpdateDevice: (patch: Partial<DeviceState>) => void;
  onToggleFlashlight: (enabled: boolean) => void;
  onOpenCamera: () => void;
  onLaunchApp: (appId: string, url: string, label: string) => void;
  onAddAlarm: (time: string, label: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onMusicCommand: (command: 'play' | 'pause' | 'next' | 'prev') => void;
}

export function ControlsView({
  device,
  battery,
  network,
  alarms,
  onUpdateDevice,
  onToggleFlashlight,
  onOpenCamera,
  onLaunchApp,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onMusicCommand,
}: ControlsViewProps) {
  const [alarmTime, setAlarmTime] = useState('06:00');
  const [alarmLabel, setAlarmLabel] = useState('Morning Alarm');

  const currentTrack = SYNTH_TRACKS[((device.musicTrackIndex % SYNTH_TRACKS.length) + SYNTH_TRACKS.length) % SYNTH_TRACKS.length];

  const handleCreateAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alarmTime) return;
    onAddAlarm(alarmTime, alarmLabel.trim() || 'Alarm');
    setAlarmLabel('Alarm');
  };

  return (
    <div className="space-y-8 pb-6">
      <div className="border-b border-sky-400/12 pb-4">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          Mobile Controls
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Direct device actions, quick launchers, music playback, and alarms.
        </p>
      </div>

      {/* Live device status row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Battery</span>
            {battery.charging ? (
              <BatteryCharging className="h-4 w-4 text-sky-400" />
            ) : (
              <BatteryFull className="h-4 w-4 text-sky-400" />
            )}
          </div>
          <p className="font-mono-num mt-3 text-2xl font-semibold text-white">
            {battery.supported && battery.level !== null ? `${battery.level}%` : 'Unavailable'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {battery.supported
              ? battery.charging
                ? 'Charging via power source'
                : 'On battery power'
              : 'Not exposed by this browser'}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Internet</span>
            <Globe className="h-4 w-4 text-sky-400" />
          </div>
          <p className="font-display mt-3 text-2xl font-semibold text-white">
            {network.online ? 'Connected' : 'Offline'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {network.online
              ? network.effectiveType
                ? `${network.effectiveType.toUpperCase()}${network.downlink ? ` · ${network.downlink} Mbps` : ''}`
                : 'Active network connection'
              : 'Offline mode active'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleFlashlight(!device.flashlight)}
          className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors min-h-[116px] ${
            device.flashlight
              ? 'border-sky-400 bg-sky-500/15 text-white'
              : 'border-sky-400/15 bg-[#070d18] text-slate-200 hover:border-sky-400/35'
          }`}
        >
          <div className="flex w-full items-center justify-between text-xs text-slate-400">
            <span>Flashlight</span>
            <Flashlight className={`h-4 w-4 ${device.flashlight ? 'text-sky-300' : 'text-slate-400'}`} />
          </div>
          <div>
            <p className="font-display text-2xl font-semibold text-white">
              {device.flashlight ? 'On' : 'Off'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {device.flashlight ? 'Tap to turn off' : 'Torch or screen beam'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenCamera}
          className="flex flex-col justify-between rounded-2xl border border-sky-400/15 bg-[#070d18] p-5 text-left hover:border-sky-400/35 transition-colors min-h-[116px]"
        >
          <div className="flex w-full items-center justify-between text-xs text-slate-400">
            <span>Camera</span>
            <Camera className="h-4 w-4 text-sky-400" />
          </div>
          <div>
            <p className="font-display text-2xl font-semibold text-white">Open</p>
            <p className="mt-1 text-xs text-slate-400">Live preview and capture</p>
          </div>
        </button>
      </div>

      {/* Sliders + quick system toggles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-6 space-y-6">
          <h3 className="font-display text-lg font-semibold text-white">Display and Audio</h3>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-200">
                <Sun className="h-4 w-4 text-sky-400" />
                Screen Brightness
              </span>
              <span className="font-mono-num text-sky-300">{device.brightness}%</span>
            </div>
            <input
              type="range"
              min={25}
              max={100}
              value={device.brightness}
              aria-label="Screen brightness"
              onChange={(e) => onUpdateDevice({ brightness: Number(e.target.value) })}
              className="jarvis-slider w-full"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-200">
                <Volume2 className="h-4 w-4 text-sky-400" />
                Assistant Volume
              </span>
              <span className="font-mono-num text-sky-300">{device.volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={device.volume}
              aria-label="Assistant volume"
              onChange={(e) => onUpdateDevice({ volume: Number(e.target.value) })}
              className="jarvis-slider w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {[
              { key: 'wifi' as const, label: 'Wi-Fi', icon: Wifi, active: device.wifi },
              { key: 'bluetooth' as const, label: 'Bluetooth', icon: Bluetooth, active: device.bluetooth },
              { key: 'dnd' as const, label: 'Do Not Disturb', icon: Moon, active: device.dnd },
              { key: 'autoRotate' as const, label: 'Auto-Rotate', icon: RotateCw, active: device.autoRotate },
            ].map(({ key, label, icon: Icon, active }) => (
              <button
                key={key}
                type="button"
                onClick={() => onUpdateDevice({ [key]: !active })}
                className={`flex min-h-[48px] items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'border-sky-400/60 bg-sky-500/15 text-sky-100'
                    : 'border-sky-400/12 bg-[#0a1220] text-slate-400 hover:border-sky-400/30 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-sky-400' : 'text-slate-500'}`} />
                  <span className="truncate">{label}</span>
                </span>
                <span className="text-xs font-mono-num">{active ? 'ON' : 'OFF'}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            Brightness dims this display directly. Radio toggles sync with JARVIS state and require the native Android companion service for OS-level switching.
          </p>
        </div>

        {/* Music playback controller */}
        <div className="flex flex-col justify-between rounded-2xl border border-sky-400/15 bg-[#070d18] p-6">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Music Playback</h3>
            <p className="mt-1 text-xs text-slate-400">Built-in Web Audio ambient tracks controlled by voice or touch.</p>

            <div className="mt-6 rounded-xl border border-sky-400/12 bg-[#0a1220] p-5">
              <p className="text-xs text-sky-300">
                {device.musicPlaying ? 'Now Playing' : 'Ready to Play'}
              </p>
              <p className="font-display mt-1 text-xl font-semibold text-white">{currentTrack.title}</p>
              <p className="mt-0.5 text-sm text-slate-400">{currentTrack.subtitle}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onMusicCommand('prev')}
              aria-label="Previous track"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-sky-400/20 text-sky-200 hover:bg-sky-500/10 transition-colors"
            >
              <SkipBack className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onMusicCommand(device.musicPlaying ? 'pause' : 'play')}
              aria-label={device.musicPlaying ? 'Pause music' : 'Play music'}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-500 text-[#03060c] hover:bg-sky-400 transition-colors"
            >
              {device.musicPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 translate-x-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => onMusicCommand('next')}
              aria-label="Next track"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-sky-400/20 text-sky-200 hover:bg-sky-500/10 transition-colors"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* App launchers */}
      <div className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-white">App Launchers</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {APP_SHORTCUTS.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => onLaunchApp(app.id, app.url, app.label)}
              className="flex min-h-[64px] items-center justify-between rounded-2xl border border-sky-400/15 bg-[#070d18] px-4 py-3 text-left hover:border-sky-400/40 hover:bg-[#0a1324] transition-colors"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{app.label}</p>
                <p className="truncate text-xs text-slate-400">{app.description}</p>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-sky-400/80" />
            </button>
          ))}
        </div>
      </div>

      {/* Alarms and reminders */}
      <div className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Alarms and Reminders</h3>
            <p className="mt-0.5 text-xs text-slate-400">Try saying "Set alarm for 6 AM" or add one manually.</p>
          </div>
          <Bell className="h-5 w-5 text-sky-400" />
        </div>

        <form onSubmit={handleCreateAlarm} className="grid grid-cols-1 sm:grid-cols-[140px_1fr_auto] gap-3">
          <input
            type="time"
            value={alarmTime}
            onChange={(e) => setAlarmTime(e.target.value)}
            aria-label="Alarm time"
            className="min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1220] px-3 text-sm font-mono-num text-white focus:border-sky-400 focus:outline-none"
          />
          <input
            type="text"
            value={alarmLabel}
            onChange={(e) => setAlarmLabel(e.target.value)}
            placeholder="Label (e.g. Morning workout)"
            className="min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1220] px-4 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Set Alarm
          </button>
        </form>

        {alarms.length === 0 ? (
          <p className="py-4 text-sm text-slate-400">No alarms or reminders scheduled.</p>
        ) : (
          <div className="divide-y divide-sky-400/10">
            {alarms.map((alarm) => (
              <div key={alarm.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="font-mono-num text-xl font-semibold text-white">{alarm.time}</p>
                  <p className="truncate text-xs text-slate-400">
                    {alarm.label} · {alarm.kind === 'reminder' ? 'Reminder' : 'Alarm'}
                    {alarm.fired ? ' · Triggered' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleAlarm(alarm.id)}
                    className={`min-h-[40px] rounded-lg border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      alarm.enabled
                        ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                        : 'border-sky-400/15 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {alarm.enabled ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAlarm(alarm.id)}
                    aria-label={`Delete ${alarm.label}`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
