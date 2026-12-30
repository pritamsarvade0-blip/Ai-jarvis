import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Home,
  Loader2,
  Plus,
  RotateCw,
  Search,
  X,
} from 'lucide-react';

interface BrowserSource {
  url: string;
  title?: string;
}

interface BrowserPage {
  title: string;
  query: string;
  mode: 'newtab' | 'search' | 'url';
  summary?: string;
  sources?: BrowserSource[];
  error?: string;
}

interface ChromeTab {
  id: string;
  history: BrowserPage[];
  index: number;
}

interface InAppChromeViewProps {
  initialQuery?: string | null;
  onConsumeInitialQuery?: () => void;
  onGoHome: () => void;
}

const BOOKMARKS: { label: string; query: string; tag: string }[] = [
  { label: 'India News', query: 'latest India top news today', tag: 'News' },
  { label: 'AI Updates', query: 'latest artificial intelligence news 2026', tag: 'Tech' },
  { label: 'Weather', query: 'current weather forecast India major cities', tag: 'Live' },
  { label: 'Cricket', query: 'latest India cricket score and schedule', tag: 'Sports' },
  { label: 'Science', query: 'latest space exploration and NASA ISRO news', tag: 'Space' },
  { label: 'YouTube Trending', query: 'popular tech and music videos on YouTube', tag: 'Video' },
];

const NEW_TAB_PAGE: BrowserPage = {
  title: 'New Tab',
  query: '',
  mode: 'newtab',
};

function makeTab(): ChromeTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    history: [NEW_TAB_PAGE],
    index: 0,
  };
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function InAppChromeView({
  initialQuery,
  onConsumeInitialQuery,
  onGoHome,
}: InAppChromeViewProps) {
  const [tabs, setTabs] = useState<ChromeTab[]>(() => [makeTab()]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [addressInput, setAddressInput] = useState('');
  const [loading, setLoading] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const currentPage = activeTab.history[activeTab.index] || NEW_TAB_PAGE;

  useEffect(() => {
    setAddressInput(currentPage.mode === 'newtab' ? '' : currentPage.query);
  }, [activeTab.id, activeTab.index, currentPage.mode, currentPage.query]);

  const pushPage = (tabId: string, page: BrowserPage) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        const sliced = t.history.slice(0, t.index + 1);
        const nextHistory = [...sliced, page];
        return { ...t, history: nextHistory, index: nextHistory.length - 1 };
      })
    );
  };

  const runBrowse = async (raw: string, tabId = activeTab.id) => {
    const clean = raw.trim();
    if (!clean) return;
    const isUrl = /^https?:\/\//i.test(clean) || (/^[a-z0-9-]+\.[a-z]{2,}(\/\S*)?$/i.test(clean) && !clean.includes(' '));
    const normalized = isUrl && !/^https?:\/\//i.test(clean) ? `https://${clean}` : clean;
    const mode: 'search' | 'url' = isUrl ? 'url' : 'search';

    setLoading(true);
    try {
      const res = await fetch('/api/jarvis/browse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: normalized, mode }),
      });
      const data = (await res.json()) as {
        summary?: string;
        sources?: BrowserSource[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load results.');
      }
      pushPage(tabId, {
        title: isUrl ? hostnameOf(normalized) : clean,
        query: normalized,
        mode,
        summary: data.summary,
        sources: data.sources || [],
      });
    } catch (err) {
      pushPage(tabId, {
        title: clean,
        query: normalized,
        mode,
        error: err instanceof Error ? err.message : 'Unable to browse right now.',
      });
    } finally {
      setLoading(false);
    }
  };

  // Auto-run search passed from Home Screen or JARVIS voice command
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      const q = initialQuery.trim();
      onConsumeInitialQuery?.();
      void runBrowse(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSubmitAddress = (e: React.FormEvent) => {
    e.preventDefault();
    void runBrowse(addressInput);
  };

  const handleBack = () => {
    if (activeTab.index <= 0) return;
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, index: t.index - 1 } : t))
    );
  };

  const handleForward = () => {
    if (activeTab.index >= activeTab.history.length - 1) return;
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, index: t.index + 1 } : t))
    );
  };

  const handleNewTab = () => {
    const next = makeTab();
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
  };

  const handleCloseTab = (id: string) => {
    if (tabs.length === 1) {
      const fresh = makeTab();
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      return;
    }
    const idx = tabs.findIndex((t) => t.id === id);
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      setActiveTabId(remaining[Math.max(0, idx - 1)].id);
    }
  };

  const handleOpenExternal = () => {
    if (currentPage.mode === 'url' && /^https?:\/\//i.test(currentPage.query)) {
      return currentPage.query;
    }
    if (currentPage.query.trim()) {
      return `https://www.google.com/search?q=${encodeURIComponent(currentPage.query.trim())}`;
    }
    return 'https://www.google.com/';
  };

  return (
    <div className="flex flex-col rounded-2xl border border-sky-400/20 bg-[#070d18] overflow-hidden min-h-[540px]">
      {/* Browser Tab Strip */}
      <div className="flex items-center gap-1.5 bg-[#040914] border-b border-sky-400/12 px-2.5 pt-2 overflow-x-auto">
        {tabs.map((tab) => {
          const tabPage = tab.history[tab.index] || NEW_TAB_PAGE;
          const active = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              className={`flex min-w-[120px] max-w-[180px] items-center justify-between gap-2 rounded-t-xl px-3 py-2 text-xs transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0b1526] text-white border-t border-x border-sky-400/25'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
              onClick={() => setActiveTabId(tab.id)}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Globe className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span className="truncate">{tabPage.title}</span>
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseTab(tab.id);
                }}
                aria-label="Close tab"
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md hover:bg-white/10"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={handleNewTab}
          aria-label="New tab"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Browser Toolbar */}
      <div className="flex items-center gap-2 border-b border-sky-400/12 bg-[#0b1526] px-3 py-2.5">
        <button
          type="button"
          onClick={handleBack}
          disabled={activeTab.index <= 0}
          aria-label="Browser back"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 disabled:opacity-30"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleForward}
          disabled={activeTab.index >= activeTab.history.length - 1}
          aria-label="Browser forward"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 disabled:opacity-30"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (currentPage.mode !== 'newtab') void runBrowse(currentPage.query);
          }}
          disabled={loading || currentPage.mode === 'newtab'}
          aria-label="Reload page"
          className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 disabled:opacity-30"
        >
          <RotateCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Go to phone home screen"
          className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
        >
          <Home className="h-4 w-4" />
        </button>

        <form onSubmit={handleSubmitAddress} className="flex flex-1 items-center gap-2 rounded-full border border-sky-400/20 bg-[#050a14] px-3.5 h-10 min-w-0">
          <Search className="h-4 w-4 text-sky-400 shrink-0" />
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Search web or enter URL (opens inside Preview)…"
            className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
        </form>

        <a
          href={handleOpenExternal()}
          target="_blank"
          rel="noreferrer"
          aria-label="Open externally"
          title="Open externally"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>

      {/* Viewport */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6">
        {loading ? (
          <div className="flex min-h-[340px] flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
            <p className="text-sm text-sky-200">Loading inside Preview Chrome…</p>
          </div>
        ) : currentPage.mode === 'newtab' ? (
          <div className="mx-auto flex max-w-xl flex-col items-center py-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-500/10">
              <Globe className="h-7 w-7 text-sky-400" />
            </span>
            <h2 className="font-display mt-4 text-2xl sm:text-3xl font-semibold text-white">
              Preview Chrome
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-400">
              Built-in browser inside JARVIS AI. Search any topic or enter a URL right here.
            </p>

            <form
              onSubmit={handleSubmitAddress}
              className="mt-6 flex w-full items-center gap-2 rounded-2xl border border-sky-400/25 bg-[#0a1220] px-4 h-12"
            >
              <Search className="h-4 w-4 text-sky-400 shrink-0" />
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Search anything on the web…"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[34px] rounded-xl bg-sky-500 px-4 text-xs font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
              >
                Search
              </button>
            </form>

            <div className="mt-8 grid w-full grid-cols-2 sm:grid-cols-3 gap-2.5">
              {BOOKMARKS.map((bm) => (
                <button
                  key={bm.label}
                  type="button"
                  onClick={() => void runBrowse(bm.query)}
                  className="rounded-xl border border-sky-400/15 bg-[#0a1220] p-3.5 text-left hover:border-sky-400/40 hover:bg-[#0e1a2f] transition-colors"
                >
                  <p className="text-xs font-semibold text-white truncate">{bm.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{bm.tag}</p>
                </button>
              ))}
            </div>
          </div>
        ) : currentPage.error ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
            <p className="text-sm font-medium text-red-200">{currentPage.error}</p>
            <button
              type="button"
              onClick={() => void runBrowse(currentPage.query)}
              className="mt-4 min-h-[40px] rounded-xl bg-sky-500 px-5 text-xs font-semibold text-[#03060c]"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            <div>
              <p className="text-xs text-sky-300">
                {currentPage.mode === 'url' ? 'Web Reader' : 'Live Search Results'} · {currentPage.query}
              </p>
              <h3 className="font-display mt-1 text-xl sm:text-2xl font-semibold text-white">
                {currentPage.title}
              </h3>
            </div>

            <div className="rounded-2xl border border-sky-400/15 bg-[#0a1220] p-5 text-sm sm:text-[15px] leading-relaxed text-slate-100 whitespace-pre-line">
              {currentPage.summary}
            </div>

            {currentPage.sources && currentPage.sources.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-display text-sm font-semibold text-slate-200">Sources & Pages</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentPage.sources.map((src) => (
                    <div
                      key={src.url}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-sky-400/15 bg-[#0a1220] p-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white line-clamp-2">
                          {src.title || hostnameOf(src.url)}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-sky-300/80">{hostnameOf(src.url)}</p>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void runBrowse(src.url)}
                          className="min-h-[36px] flex-1 rounded-lg bg-sky-500/15 border border-sky-400/30 px-3 text-xs font-medium text-sky-200 hover:bg-sky-500/25 transition-colors"
                        >
                          Read Here
                        </button>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex min-h-[36px] items-center justify-center rounded-lg border border-white/12 px-3 text-xs text-slate-300 hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
