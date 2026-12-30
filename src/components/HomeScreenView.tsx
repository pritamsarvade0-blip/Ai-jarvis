import { useEffect, useState } from 'react';
import {
  Box,
  Calculator,
  Camera,
  Check,
  Copy,
  Cpu,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Music,
  Phone,
  Search,
  Shield,
  SlidersHorizontal,
  Youtube,
} from 'lucide-react';
import { ArcCore } from './ArcCore';
import { AssistantPhase, AssistantTab, OrbConfig, RealBatteryState, RealNetworkState } from '../types/jarvis';

interface HomeScreenViewProps {
  phase: AssistantPhase;
  orbConfig: OrbConfig;
  battery: RealBatteryState;
  network: RealNetworkState;
  onNavigate: (tab: AssistantTab) => void;
  onActivateVoice: () => void;
  onOpenCamera: () => void;
  onOpenChrome: (query?: string) => void;
}

interface LauncherTile {
  id: string;
  label: string;
  subtitle: string;
  icon: typeof Globe;
  color: string;
  href?: string;
  onClick?: () => void;
}

export function HomeScreenView({
  phase,
  orbConfig,
  battery,
  network,
  onNavigate,
  onActivateVoice,
  onOpenCamera,
  onOpenChrome,
}: HomeScreenViewProps) {
  const [now, setNow] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const appUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://ais-pre-mmd6cxeazutn2scbzzvo35-946209528740.asia-east1.run.app';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore clipboard block
    }
  };

  const tiles: LauncherTile[] = [
    {
      id: 'chrome',
      label: 'Chrome',
      subtitle: 'In-App Browser',
      icon: Globe,
      color: '#38bdf8',
      onClick: () => onOpenChrome(),
    },
    {
      id: 'youtube',
      label: 'YouTube',
      subtitle: 'Videos',
      icon: Youtube,
      color: '#f87171',
      href: 'https://www.youtube.com/',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      subtitle: 'Chat',
      icon: MessageCircle,
      color: '#34d399',
      href: 'https://web.whatsapp.com/',
    },
    {
      id: 'google',
      label: 'Google',
      subtitle: 'In-App Search',
      icon: Search,
      color: '#60a5fa',
      onClick: () => onOpenChrome(),
    },
    {
      id: 'maps',
      label: 'Maps',
      subtitle: 'Navigation',
      icon: MapPin,
      color: '#fbbf24',
      href: 'https://maps.google.com/',
    },
    {
      id: 'gmail',
      label: 'Gmail',
      subtitle: 'Email',
      icon: Mail,
      color: '#fb7185',
      href: 'https://mail.google.com/',
    },
    {
      id: 'spotify',
      label: 'Spotify',
      subtitle: 'Music',
      icon: Music,
      color: '#4ade80',
      href: 'https://open.spotify.com/',
    },
    {
      id: 'phone',
      label: 'Phone',
      subtitle: 'Dialer',
      icon: Phone,
      color: '#2dd4bf',
      href: 'tel:',
    },
    {
      id: 'calculator',
      label: 'Calculator',
      subtitle: 'Utility',
      icon: Calculator,
      color: '#a78bfa',
      href: 'https://www.google.com/search?q=calculator',
    },
    {
      id: 'camera',
      label: 'Camera',
      subtitle: 'In-App',
      icon: Camera,
      color: '#7dd3fc',
      onClick: onOpenCamera,
    },
    {
      id: 'assistant',
      label: 'JARVIS AI',
      subtitle: 'Voice Core',
      icon: Cpu,
      color: orbConfig.primaryColor,
      onClick: () => onNavigate('assistant'),
    },
    {
      id: 'controls',
      label: 'Controls',
      subtitle: 'Device',
      icon: SlidersHorizontal,
      color: '#38bdf8',
      onClick: () => onNavigate('controls'),
    },
    {
      id: 'messages',
      label: 'Messages',
      subtitle: 'Smart Reply',
      icon: MessageSquare,
      color: '#34d399',
      onClick: () => onNavigate('messages'),
    },
    {
      id: 'studio',
      label: '3D Studio',
      subtitle: 'Prompt & 3D',
      icon: Box,
      color: '#c084fc',
      onClick: () => onNavigate('studio'),
    },
    {
      id: 'security',
      label: 'Security',
      subtitle: 'Privacy',
      icon: Shield,
      color: '#94a3b8',
      onClick: () => onNavigate('security'),
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Clock & Mini 3D Orb Hero Strip */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 rounded-2xl border border-sky-400/18 bg-[#070d18]/90 px-6 py-5">
        <div className="text-center sm:text-left">
          <p className="font-mono-num text-4xl sm:text-5xl font-semibold tracking-tight text-white">
            {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p className="mt-1 text-sm text-slate-300">
            {now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {battery.supported && battery.level !== null ? `Battery ${battery.level}%` : 'Home Screen'} ·{' '}
            {network.online ? 'Online' : 'Offline'}
          </p>
        </div>

        <ArcCore
          phase={phase}
          config={{ ...orbConfig, size: 'mini' }}
          onActivate={() => {
            onNavigate('assistant');
            onActivateVoice();
          }}
          subtitle="Tap orb to speak"
        />
      </div>

      {/* Quick Chrome / Google Search Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onOpenChrome(query.trim() || undefined);
          }}
          className="flex flex-1 items-center gap-2 rounded-2xl border border-sky-400/20 bg-[#070d18] px-4"
        >
          <Globe className="h-4 w-4 text-sky-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Chrome inside preview…"
            className="min-h-[48px] flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="flex min-h-[36px] items-center rounded-xl bg-sky-500 px-3.5 text-xs font-semibold text-[#03060c] hover:bg-sky-400 transition-colors whitespace-nowrap"
          >
            Open Chrome
          </button>
        </form>
        <button
          type="button"
          onClick={handleCopyLink}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-sky-400/20 bg-[#070d18] px-4 text-xs font-medium text-sky-200 hover:bg-sky-500/10 transition-colors whitespace-nowrap"
        >
          {copiedUrl ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
          {copiedUrl ? 'Link Copied' : 'Copy App Link'}
        </button>
      </div>

      {/* All Applications Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">All Applications</h2>
          <span className="text-xs text-slate-400">{tiles.length} apps</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            const inner = (
              <>
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10"
                  style={{ backgroundColor: `${tile.color}18` }}
                >
                  <Icon className="h-6 w-6" style={{ color: tile.color }} />
                </span>
                <span className="mt-2.5 text-xs sm:text-sm font-medium text-white truncate max-w-full">
                  {tile.label}
                </span>
                <span className="text-[11px] text-slate-400 truncate max-w-full">{tile.subtitle}</span>
              </>
            );

            if (tile.href) {
              return (
                <a
                  key={tile.id}
                  href={tile.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-[108px] flex-col items-center justify-center rounded-2xl border border-sky-400/12 bg-[#070d18] p-3 text-center hover:border-sky-400/40 hover:bg-[#0a1324] active:scale-[0.97] transition-all"
                >
                  {inner}
                </a>
              );
            }

            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="flex min-h-[108px] flex-col items-center justify-center rounded-2xl border border-sky-400/12 bg-[#070d18] p-3 text-center hover:border-sky-400/40 hover:bg-[#0a1324] active:scale-[0.97] transition-all cursor-pointer"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Chrome and Google open directly inside this preview with live web search and readable pages.
      </p>
    </div>
  );
}
