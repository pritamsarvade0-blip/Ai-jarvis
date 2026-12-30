import { useState } from 'react';
import { Check, ExternalLink, Loader2, MessageSquare, Plus, Send, Volume2, X } from 'lucide-react';
import { buildMessagingDeepLink } from '../lib/appLaunchers';
import { IncomingNotification, PendingReply } from '../types/jarvis';

interface MessagesViewProps {
  notifications: IncomingNotification[];
  notificationsAllowed: boolean;
  pendingReply: PendingReply | null;
  onEnableNotifications: () => void;
  onReadMessage: (msg: IncomingNotification) => void;
  onGenerateSmartReplies: (msg: IncomingNotification) => Promise<void>;
  onPrepareReply: (msg: IncomingNotification, draftText: string) => void;
  onConfirmSend: () => void;
  onCancelPending: () => void;
  onAddIncoming: (app: 'WhatsApp' | 'SMS', sender: string, text: string, phone?: string) => void;
  loadingReplyId: string | null;
}

export function MessagesView({
  notifications,
  notificationsAllowed,
  pendingReply,
  onEnableNotifications,
  onReadMessage,
  onGenerateSmartReplies,
  onPrepareReply,
  onConfirmSend,
  onCancelPending,
  onAddIncoming,
  loadingReplyId,
}: MessagesViewProps) {
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const [simOpen, setSimOpen] = useState(false);
  const [simApp, setSimApp] = useState<'WhatsApp' | 'SMS'>('WhatsApp');
  const [simSender, setSimSender] = useState('');
  const [simPhone, setSimPhone] = useState('');
  const [simText, setSimText] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simSender.trim() || !simText.trim()) return;
    onAddIncoming(simApp, simSender.trim(), simText.trim(), simPhone.trim() || undefined);
    setSimSender('');
    setSimPhone('');
    setSimText('');
    setSimOpen(false);
  };

  if (!notificationsAllowed) {
    return (
      <div className="space-y-6 pb-6">
        <div className="border-b border-sky-400/12 pb-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Smart Messages
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Notification access is currently paused for your privacy.
          </p>
        </div>

        <div className="rounded-2xl border border-sky-400/20 bg-[#070d18] p-8 text-center">
          <MessageSquare className="mx-auto h-8 w-8 text-sky-400" />
          <h3 className="font-display mt-4 text-lg font-semibold text-white">Notification Access Off</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            JARVIS never reads incoming messages without your permission. Turn on notification access to read messages aloud and prepare Hindi or English replies.
          </p>
          <button
            type="button"
            onClick={onEnableNotifications}
            className="mt-6 min-h-[44px] rounded-xl bg-sky-500 px-6 py-2.5 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
          >
            Allow Notification Access
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sky-400/12 pb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Smart Messages
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Hindi and English smart replies. JARVIS always asks before sending.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSimOpen((v) => !v)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-400/25 px-4 py-2 text-sm font-medium text-sky-200 hover:bg-sky-500/10 transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add Test Message
        </button>
      </div>

      {/* Confirmation banner when a reply is staged */}
      {pendingReply && (
        <div className="rounded-2xl border border-sky-400 bg-sky-500/10 p-5">
          <p className="text-xs font-medium text-sky-300">
            Confirmation Required · {pendingReply.app} to {pendingReply.sender}
          </p>
          <p className="mt-2 text-base text-white">"{pendingReply.draftReply}"</p>
          <p className="mt-1 text-xs text-slate-300">
            Reply prepared. Say "Yes, send it" or confirm below to open {pendingReply.app}.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onConfirmSend}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
            >
              <Check className="h-4 w-4" />
              Confirm & Send
            </button>
            {buildMessagingDeepLink(pendingReply.app, pendingReply.draftReply, pendingReply.phone) && (
              <a
                href={buildMessagingDeepLink(pendingReply.app, pendingReply.draftReply, pendingReply.phone) || '#'}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-400/35 px-4 py-2 text-sm font-medium text-sky-100 hover:bg-sky-500/10 transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
                Open in {pendingReply.app}
              </a>
            )}
            <button
              type="button"
              onClick={onCancelPending}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-600/60 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Optional incoming message composer for testing Hindi/English assistant */}
      {simOpen && (
        <form onSubmit={handleAdd} className="rounded-2xl border border-sky-400/20 bg-[#070d18] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">Add Incoming Message (Preview)</h3>
            <button
              type="button"
              onClick={() => setSimOpen(false)}
              className="text-slate-400 hover:text-white"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={simApp}
              onChange={(e) => setSimApp(e.target.value as 'WhatsApp' | 'SMS')}
              className="min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1220] px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="WhatsApp">WhatsApp</option>
              <option value="SMS">SMS</option>
            </select>
            <input
              type="text"
              value={simSender}
              onChange={(e) => setSimSender(e.target.value)}
              placeholder="Sender name"
              required
              className="min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1220] px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <input
              type="tel"
              value={simPhone}
              onChange={(e) => setSimPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1220] px-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <textarea
            value={simText}
            onChange={(e) => setSimText(e.target.value)}
            rows={2}
            required
            placeholder="Message in English or Hindi (e.g. Bhai kab mil rahe ho?)"
            className="w-full rounded-xl border border-sky-400/20 bg-[#0a1220] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-sky-500 px-5 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
          >
            Add to Inbox
          </button>
        </form>
      )}

      {/* Notification list */}
      <div className="space-y-4">
        {notifications.map((msg) => {
          const draft = customDrafts[msg.id] ?? '';
          const isGenerating = loadingReplyId === msg.id;

          return (
            <article key={msg.id} className="rounded-2xl border border-sky-400/15 bg-[#070d18] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">{msg.sender}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {msg.app} · {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {msg.isDemo ? ' · Sample' : ''}
                    {msg.repliedText ? ' · Replied' : msg.read ? ' · Read' : ' · Unread'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReadMessage(msg)}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-400/20 px-3 text-xs font-medium text-sky-200 hover:bg-sky-500/10 transition-colors whitespace-nowrap"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Read Aloud
                  </button>
                  <button
                    type="button"
                    onClick={() => onGenerateSmartReplies(msg)}
                    disabled={isGenerating}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-500/10 px-3 text-xs font-medium text-sky-200 hover:bg-sky-500/20 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Suggest Replies
                  </button>
                </div>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-slate-100">{msg.text}</p>

              {msg.summary && (
                <p className="text-xs text-sky-300/90">Summary: {msg.summary}</p>
              )}

              {msg.repliedText && (
                <p className="text-xs text-emerald-300">Prepared & authorized reply: "{msg.repliedText}"</p>
              )}

              {msg.smartReplies && msg.smartReplies.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {msg.smartReplies.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onPrepareReply(msg, s)}
                      className="min-h-[40px] rounded-xl border border-sky-400/25 bg-[#0a1220] px-3.5 py-2 text-left text-xs text-sky-100 hover:border-sky-400 hover:bg-sky-500/15 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setCustomDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))}
                  placeholder="Type reply in English or Hindi…"
                  className="min-h-[44px] flex-1 rounded-xl border border-sky-400/18 bg-[#0a1220] px-4 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!draft.trim()) return;
                    onPrepareReply(msg, draft.trim());
                    setCustomDrafts((prev) => ({ ...prev, [msg.id]: '' }));
                  }}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors whitespace-nowrap"
                >
                  <Send className="h-4 w-4" />
                  Prepare
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
