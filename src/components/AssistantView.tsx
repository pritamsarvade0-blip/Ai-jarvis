import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Sliders, Volume2, VolumeX } from 'lucide-react';
import { ArcCore } from './ArcCore';
import { VoiceWaveform } from './VoiceWaveform';
import { getUiStrings } from '../lib/i18n';
import {
  AssistantPhase,
  ChatMessage,
  LANGUAGE_OPTIONS,
  LanguageMode,
  OrbConfig,
  PendingReply,
  RealBatteryState,
  RealNetworkState,
} from '../types/jarvis';

interface AssistantViewProps {
  phase: AssistantPhase;
  transcriptPreview: string;
  micStream: MediaStream | null;
  micSupported: boolean;
  micAllowed: boolean;
  autoSpeak: boolean;
  orbConfig: OrbConfig;
  messages: ChatMessage[];
  pendingReply: PendingReply | null;
  battery: RealBatteryState;
  network: RealNetworkState;
  error: string | null;
  languageMode: LanguageMode;
  onChangeLanguage: (lang: LanguageMode) => void;
  onActivateCore: () => void;
  onToggleAutoSpeak: () => void;
  onOpenCustomizer: () => void;
  onSendCommand: (text: string) => void;
  onConfirmSendReply: () => void;
  onCancelReply: () => void;
}

const QUICK_COMMANDS = [
  'Jarvis wake up',
  "What's my battery percentage?",
  'Turn on flashlight',
  'Open YouTube',
  'Set alarm for 6 AM',
  'Read my notifications',
  'Increase volume',
  'Open camera',
];

export function AssistantView({
  phase,
  transcriptPreview,
  micStream,
  micSupported,
  micAllowed,
  autoSpeak,
  orbConfig,
  messages,
  pendingReply,
  battery,
  network,
  error,
  languageMode,
  onChangeLanguage,
  onActivateCore,
  onToggleAutoSpeak,
  onOpenCustomizer,
  onSendCommand,
  onConfirmSendReply,
  onCancelReply,
}: AssistantViewProps) {
  const [input, setInput] = useState('');
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const t = getUiStrings(languageMode);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, pendingReply]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendCommand(input.trim());
    setInput('');
  };

  const statusLine = [
    battery.supported && battery.level !== null ? `Battery ${battery.level}%` : 'Battery API unavailable',
    network.online ? 'Online' : 'Offline',
    micAllowed ? (micSupported ? 'Voice Ready' : 'Type Mode') : 'Mic Paused',
  ].join(' · ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
      {/* Primary AI Core Panel */}
      <section className="lg:col-span-5 flex flex-col items-center justify-between rounded-2xl border border-sky-400/15 bg-[#070d18]/90 p-6 sm:p-8">
        <div className="w-full text-center">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
            {t.tagline}
          </h1>
          <p className="mt-2 text-xs text-slate-400">{statusLine}</p>
        </div>

        <div className="my-5 flex flex-col items-center gap-4">
          <ArcCore
            phase={phase}
            config={orbConfig}
            onActivate={onActivateCore}
            subtitle={
              transcriptPreview
                ? `"${transcriptPreview}"`
                : undefined
            }
          />
          <VoiceWaveform phase={phase} micStream={micStream} accentColor={orbConfig.primaryColor} />
        </div>

        <div className="flex w-full items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onActivateCore}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#03060c] transition-opacity hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: phase === 'stopped' ? '#ef4444' : orbConfig.primaryColor }}
          >
            {micAllowed ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            {phase === 'listening' ? t.stopListening : phase === 'speaking' ? t.stopVoice : t.speakCommand}
          </button>

          <button
            type="button"
            onClick={onOpenCustomizer}
            aria-label="Customize orb appearance"
            title="Customize Orb"
            className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0a1220] px-3.5 text-xs font-medium text-slate-100 hover:border-white/35 transition-colors whitespace-nowrap"
          >
            <Sliders className="h-4 w-4" style={{ color: orbConfig.primaryColor }} />
            <span>{t.orb}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoSpeak}
            aria-label={autoSpeak ? 'Mute voice responses' : 'Enable voice responses'}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-white/15 bg-[#0a1220] text-slate-100 hover:border-white/35 transition-colors"
          >
            {autoSpeak ? (
              <Volume2 className="h-5 w-5" style={{ color: orbConfig.primaryColor }} />
            ) : (
              <VolumeX className="h-5 w-5 text-slate-400" />
            )}
          </button>
        </div>

        {error && (
          <p className="mt-4 w-full rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-center text-xs text-red-200">
            {error}
          </p>
        )}
      </section>

      {/* Conversation & Quick Commands Panel */}
      <section className="lg:col-span-7 flex flex-col rounded-2xl border border-sky-400/15 bg-[#070d18]/90 min-h-[440px] lg:min-h-[540px]">
        <div className="flex items-center justify-between gap-3 border-b border-sky-400/12 px-5 py-3">
          <h2 className="font-display text-base font-semibold text-white">{t.conversation}</h2>
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <span className="sr-only">Select language</span>
            <select
              value={languageMode}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageMode)}
              aria-label="App and reply language"
              className="min-h-[36px] rounded-lg border border-sky-400/20 bg-[#0a1220] px-2.5 text-xs font-medium text-sky-100 focus:border-sky-400 focus:outline-none cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-[#070d18] text-white">
                  {opt.nativeLabel === opt.label ? opt.label : `${opt.nativeLabel} (${opt.label})`}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Messages stream */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 max-h-[360px] lg:max-h-[420px]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-sky-500/20 text-sky-50 border border-sky-400/30'
                    : 'bg-[#0b1526] text-slate-100 border border-sky-400/12'
                }`}
              >
                <p>{msg.text}</p>
                {msg.actionSummary && (
                  <p className="mt-1.5 text-xs text-sky-300">{msg.actionSummary}</p>
                )}
              </div>
              <span className="mt-1 px-1 text-[11px] text-slate-500 font-mono-num">
                {msg.role === 'user' ? 'You' : 'JARVIS'} ·{' '}
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))}

          {pendingReply && (
            <div className="rounded-2xl border border-sky-400/50 bg-sky-500/10 p-4 space-y-3">
              <p className="text-xs text-sky-300">
                Confirm Reply · {pendingReply.app} to {pendingReply.sender}
              </p>
              <p className="text-sm text-white">"{pendingReply.draftReply}"</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onConfirmSendReply}
                  className="min-h-[40px] rounded-xl bg-sky-500 px-4 text-xs font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
                >
                  Confirm & Send
                </button>
                <button
                  type="button"
                  onClick={onCancelReply}
                  className="min-h-[40px] rounded-xl border border-slate-600 px-4 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {phase === 'thinking' && (
            <div className="flex items-start">
              <div className="rounded-2xl border border-sky-400/15 bg-[#0b1526] px-4 py-3 text-sm text-sky-300">
                Thinking…
              </div>
            </div>
          )}
          <div ref={feedEndRef} />
        </div>

        {/* Quick voice prompts */}
        <div className="border-t border-sky-400/10 px-5 pt-3 pb-2 overflow-x-auto">
          <div className="flex items-center gap-2">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onSendCommand(cmd)}
                className="min-h-[38px] shrink-0 rounded-lg border border-sky-400/18 bg-[#0a1220] px-3 text-xs text-sky-200 hover:border-sky-400/45 hover:bg-sky-500/10 transition-colors whitespace-nowrap"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>

        {/* Typed command bar */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2.5 p-4 pt-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.typePlaceholder}
            className="min-h-[48px] flex-1 rounded-xl border border-sky-400/20 bg-[#0a1220] px-4 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || phase === 'thinking'}
            aria-label="Send command"
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-sky-500 text-[#03060c] hover:bg-sky-400 transition-colors disabled:opacity-40"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </section>
    </div>
  );
}
