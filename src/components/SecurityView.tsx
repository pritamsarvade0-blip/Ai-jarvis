import { useState } from 'react';
import { Bell, Mic, Plus, ShieldCheck, Smartphone, Trash2, Volume2 } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { LANGUAGE_OPTIONS, MemoryItem, PrivacySettings } from '../types/jarvis';

interface SecurityViewProps {
  privacy: PrivacySettings;
  memories: MemoryItem[];
  onUpdatePrivacy: (patch: Partial<PrivacySettings>) => void;
  onAddMemory: (key: string, value: string) => void;
  onDeleteMemory: (id: string) => void;
  onRequestBrowserNotifications: () => void;
  onClearHistory: () => void;
}

const ANDROID_SERVICES = [
  {
    name: 'Foreground Microphone Service',
    permission: 'RECORD_AUDIO · FOREGROUND_SERVICE_MICROPHONE',
    role: 'Continuous "Jarvis Wake Up" detection while permitted by Android power policies.',
  },
  {
    name: 'Notification Listener Service',
    permission: 'BIND_NOTIFICATION_LISTENER_SERVICE',
    role: 'Reads incoming WhatsApp and SMS notifications only after explicit user grant.',
  },
  {
    name: 'Accessibility API Bridge',
    permission: 'BIND_ACCESSIBILITY_SERVICE',
    role: 'Executes home navigation and screen actions strictly on verified voice commands.',
  },
  {
    name: 'Android Intents and Speech Engine',
    permission: 'SpeechRecognizer · TextToSpeech · ACTION_VIEW',
    role: 'Launches installed apps, sets alarms, dials contacts, and delivers natural voice replies.',
  },
];

export function SecurityView({
  privacy,
  memories,
  onUpdatePrivacy,
  onAddMemory,
  onDeleteMemory,
  onRequestBrowserNotifications,
  onClearHistory,
}: SecurityViewProps) {
  const [memKey, setMemKey] = useState('');
  const [memVal, setMemVal] = useState('');

  const handleSaveMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memKey.trim() || !memVal.trim()) return;
    onAddMemory(memKey.trim(), memVal.trim());
    setMemKey('');
    setMemVal('');
  };

  return (
    <div className="space-y-8 pb-6">
      <div className="border-b border-sky-400/12 pb-4">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          Security, Memory and About
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Control microphone privacy, notification permissions, saved preferences, and app installation.
        </p>
      </div>

      {/* Privacy & permissions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-sky-400" />
            <h3 className="font-display text-lg font-semibold text-white">Privacy Controls</h3>
          </div>

          <div className="divide-y divide-sky-400/10">
            {[
              {
                key: 'micAllowed' as const,
                icon: Mic,
                title: 'Microphone Access',
                desc: 'Allow JARVIS to listen when activated.',
                value: privacy.micAllowed,
              },
              {
                key: 'wakeWordEnabled' as const,
                icon: Mic,
                title: 'Wake Word ("Jarvis Wake Up")',
                desc: 'Keep listening for the wake phrase while the app is open.',
                value: privacy.wakeWordEnabled,
              },
              {
                key: 'notificationsAllowed' as const,
                icon: Bell,
                title: 'Notification Reading',
                desc: 'Allow reading incoming messages aloud and drafting replies.',
                value: privacy.notificationsAllowed,
              },
              {
                key: 'autoSpeak' as const,
                icon: Volume2,
                title: 'Automatic Voice Response',
                desc: 'Speak replies aloud using voice synthesis matching your selected language.',
                value: privacy.autoSpeak,
              },
            ].map(({ key, icon: Icon, title, desc, value }) => (
              <div key={key} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-white">
                    <Icon className="h-4 w-4 text-sky-400 shrink-0" />
                    <span>{title}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdatePrivacy({ [key]: !value })}
                  aria-pressed={value}
                  className={`min-h-[40px] min-w-[68px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    value
                      ? 'border-sky-400 bg-sky-500 text-[#03060c]'
                      : 'border-sky-400/20 bg-[#0a1220] text-slate-300 hover:border-sky-400/40'
                  }`}
                >
                  {value ? 'On' : 'Off'}
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="block text-sm font-medium text-white">App & Reply Language (All Languages)</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onUpdatePrivacy({ languageMode: opt.code })}
                  className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-colors ${
                    privacy.languageMode === opt.code
                      ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                      : 'border-sky-400/15 bg-[#0a1220] text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="text-sm font-medium leading-tight">{opt.nativeLabel}</span>
                  <span className="text-[10px] opacity-75">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onRequestBrowserNotifications}
              className="min-h-[44px] rounded-xl border border-sky-400/25 px-4 text-xs font-medium text-sky-200 hover:bg-sky-500/10 transition-colors"
            >
              {privacy.browserAlertsEnabled ? 'Browser Alerts Active' : 'Enable Alarm Alerts'}
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="min-h-[44px] rounded-xl border border-red-500/30 px-4 text-xs font-medium text-red-300 hover:bg-red-500/10 transition-colors"
            >
              Clear Conversation
            </button>
          </div>
        </div>

        {/* User-approved memories */}
        <div className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-6 space-y-5">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Approved Memory</h3>
            <p className="mt-1 text-xs text-slate-400">
              Preferences stored locally on your device and shared only with JARVIS when answering you.
            </p>
          </div>

          <form onSubmit={handleSaveMemory} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={memKey}
              onChange={(e) => setMemKey(e.target.value)}
              placeholder="Preference (e.g. Name)"
              className="min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1220] px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <input
              type="text"
              value={memVal}
              onChange={(e) => setMemVal(e.target.value)}
              placeholder="Value (e.g. Pritam)"
              className="min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1220] px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              className="sm:col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Save Preference
            </button>
          </form>

          {memories.length === 0 ? (
            <p className="py-4 text-sm text-slate-400">No preferences saved yet.</p>
          ) : (
            <div className="divide-y divide-sky-400/10">
              {memories.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs text-sky-300">{m.key}</p>
                    <p className="truncate text-sm text-white">{m.value}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMemory(m.id)}
                    aria-label={`Remove ${m.key}`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Install & Android integration architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-sky-400" />
            <h3 className="font-display text-lg font-semibold text-white">Android App Installation</h3>
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            Install JARVIS AI as a standalone home-screen app on Android for full-screen voice access. Direct OS-level controls such as background wake-word lockscreen listening and reading third-party app notifications require the native Android companion services below.
          </p>
          <div className="pt-1">
            <PWAInstallButton />
          </div>
          <div className="divide-y divide-sky-400/10 pt-2">
            {ANDROID_SERVICES.map((svc) => (
              <div key={svc.name} className="py-3">
                <p className="text-sm font-medium text-white">{svc.name}</p>
                <p className="font-mono-num mt-0.5 text-[11px] text-sky-300/80">{svc.permission}</p>
                <p className="mt-1 text-xs text-slate-400">{svc.role}</p>
              </div>
            ))}
          </div>
        </div>

        {/* About Application */}
        <div className="flex flex-col justify-between rounded-2xl border border-sky-400/20 bg-[#070d18] p-6">
          <div>
            <p className="text-xs text-sky-300">About Application</p>
            <h3 className="font-display mt-2 text-3xl font-semibold tracking-tight text-white">
              JARVIS AI
            </h3>
            <p className="mt-2 text-base font-medium text-sky-200">
              "Your Phone. Your Commands. Your JARVIS."
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              A personal multilingual voice assistant inspired by Iron Man's JARVIS — designed to understand and reply in English, Hindi, Marathi, Gujarati, Tamil, Telugu, Bengali, Spanish, French, Arabic, Japanese, and more with user-confirmed smart replies.
            </p>
          </div>

          <dl className="mt-8 divide-y divide-sky-400/12 border-t border-sky-400/12">
            <div className="flex items-center justify-between py-3 text-sm">
              <dt className="text-slate-400">App Name</dt>
              <dd className="font-medium text-white">JARVIS AI</dd>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <dt className="text-slate-400">Founder</dt>
              <dd className="font-medium text-white">Pritam Sarvade</dd>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <dt className="text-slate-400">Co-Founder</dt>
              <dd className="font-medium text-white">Pritam Sarvade</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
