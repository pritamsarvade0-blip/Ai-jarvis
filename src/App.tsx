import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Box,
  ChevronLeft,
  Circle,
  Cpu,
  ExternalLink,
  Flashlight,
  Globe,
  Home,
  MessageSquare,
  OctagonX,
  Power,
  Shield,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { ArcCore } from './components/ArcCore';
import { AssistantView } from './components/AssistantView';
import { CameraModal } from './components/CameraModal';
import { ControlsView } from './components/ControlsView';
import { HomeScreenView } from './components/HomeScreenView';
import { InAppChromeView } from './components/InAppChromeView';
import { MessagesView } from './components/MessagesView';
import { OrbCustomizer } from './components/OrbCustomizer';
import { SecurityView } from './components/SecurityView';
import { Studio3DView } from './components/Studio3DView';
import { useDeviceStatus } from './hooks/useDeviceStatus';
import { buildMessagingDeepLink, launchAppTarget } from './lib/appLaunchers';
import { matchFastCommand } from './lib/fastCommands';
import {
  playActivationChime,
  playAlarmChime,
  playConfirmChime,
  playStopChime,
  setAudioVolume,
  startSynthMusic,
  stopSynthMusic,
  SYNTH_TRACKS,
} from './lib/audioEngine';
import {
  cancelSpeech,
  getSpeechRecognitionCtor,
  isWakePhrase,
  SpeechRecognitionLike,
  speakText,
  stripWakePhrase,
} from './lib/voiceUtils';
import { getUiStrings } from './lib/i18n';
import {
  AlarmItem,
  AssistantPhase,
  AssistantTab,
  ChatMessage,
  DEFAULT_ORB_CONFIG,
  DeviceState,
  IncomingNotification,
  JarvisAction,
  JarvisApiResponse,
  LANGUAGE_OPTIONS,
  MemoryItem,
  OrbConfig,
  PendingReply,
  PrivacySettings,
} from './types/jarvis';

const STORAGE_KEYS = {
  history: 'jarvis_history_v1',
  alarms: 'jarvis_alarms_v1',
  memories: 'jarvis_memories_v1',
  privacy: 'jarvis_privacy_v1',
  notifications: 'jarvis_notifications_v1',
  orb: 'jarvis_orb_v1',
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    text: 'Yes Sir, I am online. Say "Jarvis Wake Up" or tap the core to speak in English or Hindi.',
    timestamp: Date.now(),
    language: 'en',
  },
];

const INITIAL_NOTIFICATIONS: IncomingNotification[] = [
  {
    id: 'msg-sample-1',
    app: 'WhatsApp',
    sender: 'Rohan',
    text: 'Are we still meeting at 5 PM today?',
    timestamp: Date.now() - 1000 * 60 * 6,
    read: false,
    isDemo: true,
  },
  {
    id: 'msg-sample-2',
    app: 'SMS',
    sender: 'Aarav',
    text: 'Bhai ghar kab tak aaoge? Dinner ready hai.',
    timestamp: Date.now() - 1000 * 60 * 18,
    read: false,
    isDemo: true,
  },
];

const INITIAL_PRIVACY: PrivacySettings = {
  micAllowed: true,
  wakeWordEnabled: false,
  notificationsAllowed: true,
  browserAlertsEnabled: false,
  autoSpeak: true,
  languageMode: 'auto',
};

const INITIAL_DEVICE: DeviceState = {
  brightness: 95,
  volume: 80,
  flashlight: false,
  wifi: true,
  bluetooth: false,
  dnd: false,
  autoRotate: true,
  musicPlaying: false,
  musicTrackIndex: 0,
  screenSleep: false,
};

const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-founder',
    key: 'Founder',
    value: 'Pritam Sarvade',
    createdAt: Date.now(),
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface PendingLinkToast {
  label: string;
  url: string;
  description: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AssistantTab>('assistant');
  const [navHistory, setNavHistory] = useState<AssistantTab[]>(['home']);
  const [recentTabs, setRecentTabs] = useState<AssistantTab[]>(['assistant', 'home']);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const [chromeQuery, setChromeQuery] = useState<string | null>(null);
  const [phase, setPhase] = useState<AssistantPhase>('idle');
  const [transcriptPreview, setTranscriptPreview] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [screenTorch, setScreenTorch] = useState(false);
  const [linkToast, setLinkToast] = useState<PendingLinkToast | null>(null);
  const [alarmToast, setAlarmToast] = useState<string | null>(null);
  const [loadingReplyId, setLoadingReplyId] = useState<string | null>(null);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readStorage(STORAGE_KEYS.history, INITIAL_MESSAGES)
  );
  const [alarms, setAlarms] = useState<AlarmItem[]>(() =>
    readStorage(STORAGE_KEYS.alarms, [])
  );
  const [memories, setMemories] = useState<MemoryItem[]>(() =>
    readStorage(STORAGE_KEYS.memories, INITIAL_MEMORIES)
  );
  const [privacy, setPrivacy] = useState<PrivacySettings>(() =>
    readStorage(STORAGE_KEYS.privacy, INITIAL_PRIVACY)
  );
  const [notifications, setNotifications] = useState<IncomingNotification[]>(() =>
    readStorage(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [device, setDevice] = useState<DeviceState>(INITIAL_DEVICE);
  const [orbOpen, setOrbOpen] = useState(false);
  const [orbConfig, setOrbConfig] = useState<OrbConfig>(() => ({
    ...DEFAULT_ORB_CONFIG,
    ...readStorage<Partial<OrbConfig>>(STORAGE_KEYS.orb, {}),
  }));
  const [pendingReply, setPendingReply] = useState<PendingReply | null>(null);
  const [awaitingReplyFor, setAwaitingReplyFor] = useState<IncomingNotification | null>(null);

  const { battery, network } = useDeviceStatus();
  const micSupported = Boolean(getSpeechRecognitionCtor());

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const torchTrackRef = useRef<MediaStreamTrack | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const phaseRef = useRef<AssistantPhase>(phase);
  const privacyRef = useRef<PrivacySettings>(privacy);
  const deviceRef = useRef<DeviceState>(device);
  const handleCommandRef = useRef<(text: string) => void>(() => undefined);

  phaseRef.current = phase;
  privacyRef.current = privacy;
  deviceRef.current = device;

  // Persist user data locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(messages.slice(-60)));
    } catch {
      // ignore quota
    }
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
    } catch {
      // ignore
    }
  }, [alarms]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.memories, JSON.stringify(memories));
    } catch {
      // ignore
    }
  }, [memories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.privacy, JSON.stringify(privacy));
    } catch {
      // ignore
    }
  }, [privacy]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orb, JSON.stringify(orbConfig));
    } catch {
      // ignore
    }
  }, [orbConfig]);

  // Keep Web Audio output volume synced
  useEffect(() => {
    setAudioVolume(device.volume);
  }, [device.volume]);

  const stopMicTracks = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      setMicStream(null);
    }
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    stopMicTracks();
  }, [stopMicTracks]);

  const speak = useCallback((text: string, lang: string = 'en') => {
    if (!privacyRef.current.autoSpeak || phaseRef.current === 'stopped') {
      if (phaseRef.current !== 'stopped') {
        setPhase(privacyRef.current.wakeWordEnabled && privacyRef.current.micAllowed ? 'wake_listening' : 'idle');
      }
      return;
    }
    const targetLang = lang && lang !== 'auto' ? lang : (privacyRef.current.languageMode !== 'auto' ? privacyRef.current.languageMode : 'en');
    speakText(text, targetLang, deviceRef.current.volume, {
      onStart: () => {
        if (phaseRef.current !== 'stopped') setPhase('speaking');
      },
      onEnd: () => {
        if (phaseRef.current !== 'stopped') {
          setPhase(privacyRef.current.wakeWordEnabled && privacyRef.current.micAllowed ? 'wake_listening' : 'idle');
        }
      },
    });
  }, []);

  const appendMessage = useCallback(
    (role: 'user' | 'assistant', text: string, language?: string, actionSummary?: string) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role,
          text,
          timestamp: Date.now(),
          language,
          actionSummary,
        },
      ]);
    },
    []
  );

  // Flashlight control using hardware torch constraint where supported + screen torch fallback
  const setFlashlight = useCallback(async (enabled: boolean) => {
    if (!enabled) {
      if (torchTrackRef.current) {
        try {
          torchTrackRef.current.stop();
        } catch {
          // ignore
        }
        torchTrackRef.current = null;
      }
      setScreenTorch(false);
      setDevice((d) => ({ ...d, flashlight: false }));
      return;
    }

    setDevice((d) => ({ ...d, flashlight: true }));
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        const track = stream.getVideoTracks()[0];
        const capabilities = (track.getCapabilities?.() ?? {}) as { torch?: boolean };
        if (capabilities.torch) {
          await track.applyConstraints({
            advanced: [{ torch: true } as MediaTrackConstraintSet],
          });
          torchTrackRef.current = track;
          setScreenTorch(false);
          return;
        }
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        // Fallback to high-luminance screen torch
      }
    }
    setScreenTorch(true);
  }, []);

  const handleMusicCommand = useCallback(
    (command: 'play' | 'pause' | 'next' | 'prev') => {
      setDevice((prev) => {
        if (command === 'pause') {
          stopSynthMusic();
          return { ...prev, musicPlaying: false };
        }
        let nextIndex = prev.musicTrackIndex;
        if (command === 'next') {
          nextIndex = (prev.musicTrackIndex + 1) % SYNTH_TRACKS.length;
        } else if (command === 'prev') {
          nextIndex = (prev.musicTrackIndex - 1 + SYNTH_TRACKS.length) % SYNTH_TRACKS.length;
        }
        startSynthMusic(nextIndex, prev.volume);
        return { ...prev, musicTrackIndex: nextIndex, musicPlaying: true };
      });
    },
    []
  );

  const handleAddAlarm = useCallback((time: string, label: string, kind: 'alarm' | 'reminder' = 'alarm', triggerAt?: number) => {
    setAlarms((prev) => [
      {
        id: `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        time,
        label,
        enabled: true,
        kind,
        triggerAt,
        fired: false,
      },
      ...prev,
    ]);
  }, []);

  // Alarm & reminder clock watcher
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setAlarms((prev) => {
        let changed = false;
        const next = prev.map((a) => {
          if (!a.enabled || a.fired) return a;
          const timeHit = a.kind === 'alarm' && a.time === hhmm;
          const reminderHit = a.kind === 'reminder' && typeof a.triggerAt === 'number' && Date.now() >= a.triggerAt;
          if (timeHit || reminderHit) {
            changed = true;
            playAlarmChime();
            const msg = `${a.kind === 'reminder' ? 'Reminder' : 'Alarm'}: ${a.label} (${a.time})`;
            setAlarmToast(msg);
            if (privacyRef.current.browserAlertsEnabled && 'Notification' in window && Notification.permission === 'granted') {
              try {
                new Notification('JARVIS AI', { body: msg });
              } catch {
                // ignore
              }
            }
            speak(a.kind === 'reminder' ? `Sir, reminder: ${a.label}` : `Sir, it is ${a.time}. ${a.label}.`, 'en');
            return { ...a, fired: true, enabled: false };
          }
          return a;
        });
        return changed ? next : prev;
      });
    }, 5000);
    return () => window.clearInterval(interval);
  }, [speak]);

  const handleLaunchApp = useCallback((appId: string, url: string, label: string) => {
    const id = appId.toLowerCase();
    if (id === 'camera') {
      setCameraOpen(true);
      return;
    }
    if (id === 'chrome' || id === 'google') {
      setNavHistory((prev) => [...prev.slice(-15), activeTab]);
      setActiveTab('chrome');
      setRecentTabs((prev) => ['chrome' as AssistantTab, ...prev.filter((t) => t !== 'chrome')].slice(0, 6));
      return;
    }
    setLinkToast({
      label: `Open ${label}`,
      url,
      description: `Ready to launch ${label}. Tap below to open.`,
    });
  }, [activeTab]);

  const handleConfirmSendReply = useCallback(() => {
    if (!pendingReply) return;
    const url = buildMessagingDeepLink(pendingReply.app, pendingReply.draftReply, pendingReply.phone);
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === pendingReply.messageId
          ? { ...n, read: true, repliedText: pendingReply.draftReply }
          : n
      )
    );
    playConfirmChime();
    if (url) {
      setLinkToast({
        label: `Send via ${pendingReply.app}`,
        url,
        description: `Authorized reply to ${pendingReply.sender}: "${pendingReply.draftReply}"`,
      });
    }
    appendMessage('assistant', `Reply authorized for ${pendingReply.sender}. Open ${pendingReply.app} to dispatch it.`, 'en', `Reply confirmed · ${pendingReply.app}`);
    setPendingReply(null);
    setAwaitingReplyFor(null);
  }, [pendingReply, appendMessage]);

  const handleCancelReply = useCallback(() => {
    setPendingReply(null);
    setAwaitingReplyFor(null);
    appendMessage('assistant', 'Reply cancelled, Sir. Nothing was sent.', 'en');
  }, [appendMessage]);

  const executeAction = useCallback(
    (action: JarvisAction): string | undefined => {
      switch (action.type) {
        case 'wake':
          playActivationChime();
          return 'Assistant activated';
        case 'open_app': {
          if (!action.app) return undefined;
          const lower = action.app.toLowerCase();
          if (lower === 'chrome' || lower === 'google') {
            setActiveTab('chrome');
            setRecentTabs((prev) => ['chrome' as AssistantTab, ...prev.filter((t) => t !== 'chrome')].slice(0, 6));
            return 'Opened Preview Chrome';
          }
          const result = launchAppTarget(action.app, () => setCameraOpen(true));
          if (result.launched && result.url) {
            setLinkToast({
              label: `Open ${result.label}`,
              url: result.url,
              description: `Tap to open ${result.label}.`,
            });
          }
          return result.launched ? `Prepared ${result.label}` : undefined;
        }
        case 'search_google': {
          if (!action.query) return undefined;
          setChromeQuery(action.query);
          setActiveTab('chrome');
          setRecentTabs((prev) => ['chrome' as AssistantTab, ...prev.filter((t) => t !== 'chrome')].slice(0, 6));
          return `Searching in Preview Chrome · "${action.query}"`;
        }
        case 'go_home':
          setActiveTab('home');
          setRecentTabs((prev) => ['home' as AssistantTab, ...prev.filter((t) => t !== 'home')].slice(0, 6));
          setRecentsOpen(false);
          setOrbOpen(false);
          setCameraOpen(false);
          setDevice((d) => ({ ...d, screenSleep: false }));
          return 'Opened Home Screen';
        case 'set_brightness':
          if (typeof action.value === 'number') {
            const clamped = Math.max(25, Math.min(100, Math.round(action.value)));
            setDevice((d) => ({ ...d, brightness: clamped }));
            return `Brightness set to ${clamped}%`;
          }
          return undefined;
        case 'set_volume':
          if (typeof action.value === 'number') {
            const clamped = Math.max(0, Math.min(100, Math.round(action.value)));
            setDevice((d) => ({ ...d, volume: clamped }));
            return `Volume set to ${clamped}%`;
          }
          return undefined;
        case 'flashlight': {
          const on = Boolean(action.enabled);
          void setFlashlight(on);
          return `Flashlight turned ${on ? 'ON' : 'OFF'}`;
        }
        case 'toggle_setting': {
          const key = action.setting;
          if (key === 'wifi' || key === 'bluetooth' || key === 'dnd' || key === 'autoRotate') {
            const next = typeof action.enabled === 'boolean' ? action.enabled : !deviceRef.current[key];
            setDevice((d) => ({ ...d, [key]: next }));
            return `${key.toUpperCase()} set to ${next ? 'ON' : 'OFF'}`;
          }
          return undefined;
        }
        case 'set_alarm': {
          const time = action.time || '06:00';
          const label = action.label || 'Alarm';
          handleAddAlarm(time, label, 'alarm');
          playConfirmChime();
          return `Alarm set for ${time}`;
        }
        case 'set_reminder': {
          const mins = Math.max(1, Math.round(action.minutesFromNow || 5));
          const triggerAt = Date.now() + mins * 60_000;
          const dt = new Date(triggerAt);
          const timeStr = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
          const label = action.label || 'Reminder';
          handleAddAlarm(timeStr, label, 'reminder', triggerAt);
          playConfirmChime();
          return `Reminder set for ${timeStr}`;
        }
        case 'music_control': {
          const cmd = (action.command || 'play') as 'play' | 'pause' | 'next' | 'prev';
          handleMusicCommand(cmd);
          return `Music: ${cmd}`;
        }
        case 'screen_sleep':
          setDevice((d) => ({ ...d, screenSleep: true }));
          return 'Screen dimmed to standby';
        case 'read_notifications': {
          if (!privacyRef.current.notificationsAllowed) {
            return 'Notification access is off';
          }
          const unread = notifications.filter((n) => !n.read);
          const target = unread[0] || notifications[0];
          if (target) {
            setAwaitingReplyFor(target);
            setActiveTab('messages');
            setNotifications((prev) => prev.map((n) => (n.id === target.id ? { ...n, read: true } : n)));
            return `Opened message from ${target.sender}`;
          }
          return 'No notifications found';
        }
        case 'prepare_reply': {
          const target =
            notifications.find((n) => n.id === action.messageId) ||
            awaitingReplyFor ||
            notifications[0];
          if (target && action.draftReply) {
            setPendingReply({
              messageId: target.id,
              app: target.app,
              sender: target.sender,
              phone: target.phone,
              draftReply: action.draftReply,
            });
            return `Reply staged for ${target.sender} (awaiting confirmation)`;
          }
          return undefined;
        }
        case 'confirm_send_reply':
          handleConfirmSendReply();
          return 'Reply authorized';
        case 'cancel_reply':
          handleCancelReply();
          return 'Reply cancelled';
        case 'save_memory':
          if (action.memoryKey && action.memoryValue) {
            setMemories((prev) => [
              {
                id: `mem-${Date.now()}`,
                key: action.memoryKey!,
                value: action.memoryValue!,
                createdAt: Date.now(),
              },
              ...prev,
            ]);
            return `Saved preference: ${action.memoryKey}`;
          }
          return undefined;
        default:
          return undefined;
      }
    },
    [
      activeTab,
      awaitingReplyFor,
      handleAddAlarm,
      handleCancelReply,
      handleConfirmSendReply,
      handleMusicCommand,
      notifications,
      setFlashlight,
    ]
  );

  const handleSendCommand = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      setError(null);
      setTranscriptPreview('');
      cancelSpeech();
      appendMessage('user', text);

      // Local check when user says "reply to this message" so waiting context is always ready
      if (/reply\s+to\s+(this|the|last|my)\s+message/i.test(text) && !awaitingReplyFor && notifications.length > 0) {
        setAwaitingReplyFor(notifications[0]);
      }

      // Instant local fast-path (<5ms, no network round-trip)
      const instant = matchFastCommand(
        text,
        deviceRef.current,
        battery,
        network,
        Boolean(pendingReply),
        privacyRef.current.languageMode
      );
      if (instant) {
        const actionSummary = executeAction(instant.action);
        appendMessage('assistant', instant.reply, instant.language, actionSummary);
        speak(instant.reply, instant.language);
        return;
      }

      setPhase('thinking');
      try {
        const res = await fetch('/api/jarvis/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            language: privacyRef.current.languageMode,
            history: messages.slice(-5).map((m) => ({ role: m.role, text: m.text })),
            memories: memories.map((m) => ({ key: m.key, value: m.value })),
            deviceState: {
              battery: battery.level,
              charging: battery.charging,
              online: network.online,
              networkType: network.effectiveType,
              brightness: deviceRef.current.brightness,
              volume: deviceRef.current.volume,
              flashlight: deviceRef.current.flashlight,
              wifi: deviceRef.current.wifi,
              bluetooth: deviceRef.current.bluetooth,
              dnd: deviceRef.current.dnd,
              autoRotate: deviceRef.current.autoRotate,
              musicPlaying: deviceRef.current.musicPlaying,
              musicTrack: SYNTH_TRACKS[deviceRef.current.musicTrackIndex]?.title,
              localTime: new Date().toLocaleTimeString(),
            },
            notifications: privacyRef.current.notificationsAllowed
              ? notifications.map((n) => ({ id: n.id, app: n.app, sender: n.sender, text: n.text }))
              : [],
            pendingReply,
            awaitingReplyFor,
          }),
        });

        const data = (await res.json()) as JarvisApiResponse & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Could not reach JARVIS AI.');
        }

        const actionSummary = data.action ? executeAction(data.action) : undefined;
        appendMessage('assistant', data.reply, data.language, actionSummary);
        speak(data.reply, data.language || 'en');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to process command.';
        setError(message);
        appendMessage('assistant', message, 'en');
        setPhase('idle');
      }
    },
    [
      appendMessage,
      awaitingReplyFor,
      battery.charging,
      battery.level,
      executeAction,
      memories,
      messages,
      network.effectiveType,
      network.online,
      notifications,
      pendingReply,
      speak,
    ]
  );

  handleCommandRef.current = (t: string) => {
    void handleSendCommand(t);
  };

  // Start one-shot voice listening with live mic waveform
  const startActiveListening = useCallback(async () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!privacyRef.current.micAllowed) {
      setError('Microphone is paused in Security settings.');
      setPhase('stopped');
      return;
    }
    if (!Ctor) {
      setError('Voice recognition is not supported in this browser. Type your command instead.');
      return;
    }

    stopRecognition();
    cancelSpeech();
    setError(null);
    setTranscriptPreview('');
    playActivationChime();
    setPhase('listening');

    // Request live stream for Canvas waveform visualizer (non-blocking fallback if busy)
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          micStreamRef.current = stream;
          setMicStream(stream);
        })
        .catch(() => {
          // SpeechRecognition may still run in browsers that restrict simultaneous streams
        });
    }

    const rec = new Ctor();
    rec.lang = LANGUAGE_OPTIONS.find((l) => l.code === privacyRef.current.languageMode)?.speechLang || 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalTranscript = '';
    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const chunk = ev.results[i][0]?.transcript || '';
        if (ev.results[i].isFinal) {
          finalTranscript += ` ${chunk}`;
        } else {
          interim += chunk;
        }
      }
      setTranscriptPreview((finalTranscript + ' ' + interim).trim());
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        setError('Microphone permission denied. Allow mic access in browser settings.');
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        setError(`Voice input stopped (${ev.error || 'unknown'}).`);
      }
    };

    rec.onend = () => {
      stopMicTracks();
      recognitionRef.current = null;
      const clean = finalTranscript.trim();
      if (clean) {
        handleCommandRef.current(clean);
      } else if (phaseRef.current !== 'stopped') {
        setTranscriptPreview('');
        setPhase(privacyRef.current.wakeWordEnabled && privacyRef.current.micAllowed ? 'wake_listening' : 'idle');
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      stopMicTracks();
      setPhase('idle');
    }
  }, [stopMicTracks, stopRecognition]);

  // Continuous wake word listener ("Jarvis Wake Up") when enabled
  useEffect(() => {
    if (!privacy.wakeWordEnabled || !privacy.micAllowed || !micSupported) {
      if (phase === 'wake_listening') setPhase('idle');
      return;
    }
    if (phase !== 'wake_listening' && phase !== 'idle') return;

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    let active = true;
    const rec = new Ctor();
    rec.lang = LANGUAGE_OPTIONS.find((l) => l.code === privacy.languageMode)?.speechLang || 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    setPhase('wake_listening');

    rec.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const transcript = ev.results[i][0]?.transcript || '';
        if (isWakePhrase(transcript)) {
          const remainder = stripWakePhrase(transcript);
          try {
            rec.stop();
          } catch {
            // ignore
          }
          playActivationChime();
          if (remainder.length >= 3 && ev.results[i].isFinal) {
            handleCommandRef.current(remainder);
          } else {
            const greeting =
              privacyRef.current.languageMode === 'hi'
                ? 'जी सर, मैं ऑनलाइन हूँ। बताइए, क्या मदद करूँ?'
                : 'Yes Sir, I am online. How may I assist you?';
            appendMessage('assistant', greeting, privacyRef.current.languageMode === 'hi' ? 'hi' : 'en', 'Wake word detected');
            speak(greeting, privacyRef.current.languageMode === 'hi' ? 'hi' : 'en');
          }
          break;
        }
      }
    };

    rec.onend = () => {
      if (active && privacyRef.current.wakeWordEnabled && privacyRef.current.micAllowed && phaseRef.current === 'wake_listening') {
        window.setTimeout(() => {
          if (active && phaseRef.current === 'wake_listening') {
            try {
              rec.start();
            } catch {
              // ignore
            }
          }
        }, 500);
      }
    };

    try {
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // wait for user click
    }

    return () => {
      active = false;
      try {
        rec.onend = null;
        rec.abort();
      } catch {
        // ignore
      }
    };
  }, [privacy.wakeWordEnabled, privacy.micAllowed, privacy.languageMode, micSupported, appendMessage, speak]);

  const handleActivateCore = () => {
    if (phase === 'stopped') {
      setPrivacy((p) => ({ ...p, micAllowed: true }));
      setPhase('idle');
      setTimeout(() => void startActiveListening(), 60);
      return;
    }
    if (phase === 'listening') {
      try {
        recognitionRef.current?.stop();
      } catch {
        stopRecognition();
        setPhase('idle');
      }
      return;
    }
    if (phase === 'speaking') {
      cancelSpeech();
      setPhase(privacy.wakeWordEnabled ? 'wake_listening' : 'idle');
      return;
    }
    void startActiveListening();
  };

  // Emergency Stop halts speech, mic, camera, music, flashlight immediately
  const handleEmergencyStop = () => {
    if (phase === 'stopped') {
      setPrivacy((p) => ({ ...p, micAllowed: true }));
      setPhase('idle');
      setError(null);
      return;
    }
    playStopChime();
    cancelSpeech();
    stopRecognition();
    stopSynthMusic();
    void setFlashlight(false);
    setCameraOpen(false);
    setPendingReply(null);
    setAwaitingReplyFor(null);
    setTranscriptPreview('');
    setDevice((d) => ({ ...d, musicPlaying: false, screenSleep: false }));
    setPrivacy((p) => ({ ...p, micAllowed: false, wakeWordEnabled: false }));
    setPhase('stopped');
  };

  const handleGenerateSmartReplies = async (msg: IncomingNotification) => {
    setLoadingReplyId(msg.id);
    setError(null);
    try {
      const res = await fetch('/api/jarvis/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: msg.sender,
          app: msg.app,
          text: msg.text,
          preferredLanguage: privacy.languageMode,
        }),
      });
      const data = (await res.json()) as { summary?: string; suggestions?: string[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not generate replies.');
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === msg.id
            ? { ...n, read: true, summary: data.summary, smartReplies: data.suggestions || [] }
            : n
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Smart reply generation failed.');
    } finally {
      setLoadingReplyId(null);
    }
  };

  const handleReadMessage = (msg: IncomingNotification) => {
    setNotifications((prev) => prev.map((n) => (n.id === msg.id ? { ...n, read: true } : n)));
    setAwaitingReplyFor(msg);
    const hasDevanagari = /[\u0900-\u097F]/.test(msg.text);
    speak(`${msg.app} message from ${msg.sender}: ${msg.text}`, hasDevanagari ? 'hi' : 'en');
  };

  const handlePrepareReply = (msg: IncomingNotification, draftText: string) => {
    setPendingReply({
      messageId: msg.id,
      app: msg.app,
      sender: msg.sender,
      phone: msg.phone,
      draftReply: draftText,
    });
    setAwaitingReplyFor(msg);
    speak('Reply prepared. Should I send it?', 'en');
  };

  const handleRequestBrowserNotifications = async () => {
    if (!('Notification' in window)) {
      setError('Browser notifications are not supported on this device.');
      return;
    }
    const permission = await Notification.requestPermission();
    setPrivacy((p) => ({ ...p, browserAlertsEnabled: permission === 'granted' }));
  };

  const navigateTo = useCallback(
    (next: AssistantTab) => {
      setRecentsOpen(false);
      setOrbOpen(false);
      setCameraOpen(false);
      if (next !== activeTab) {
        setNavHistory((prev) => [...prev.slice(-15), activeTab]);
        setActiveTab(next);
      }
      setRecentTabs((prev) => [next, ...prev.filter((t) => t !== next)].slice(0, 6));
    },
    [activeTab]
  );

  const handleBackButton = useCallback(() => {
    if (screenTorch) {
      void setFlashlight(false);
      return;
    }
    if (device.screenSleep) {
      setDevice((d) => ({ ...d, screenSleep: false }));
      return;
    }
    if (cameraOpen) {
      setCameraOpen(false);
      return;
    }
    if (orbOpen) {
      setOrbOpen(false);
      return;
    }
    if (recentsOpen) {
      setRecentsOpen(false);
      return;
    }
    if (navHistory.length > 0) {
      const prevTab = navHistory[navHistory.length - 1];
      setNavHistory((prev) => prev.slice(0, -1));
      setActiveTab(prevTab);
    } else if (activeTab !== 'home') {
      setActiveTab('home');
    }
  }, [activeTab, cameraOpen, device.screenSleep, navHistory, orbOpen, recentsOpen, screenTorch, setFlashlight]);

  const handleHomeButton = useCallback(() => {
    setScreenTorch(false);
    setDevice((d) => ({ ...d, screenSleep: false }));
    setCameraOpen(false);
    setOrbOpen(false);
    setRecentsOpen(false);
    navigateTo('home');
  }, [navigateTo]);

  const ui = getUiStrings(privacy.languageMode);

  const navItems: { id: AssistantTab; label: string; icon: typeof Cpu }[] = [
    { id: 'home', label: ui.home, icon: Home },
    { id: 'assistant', label: ui.assistant, icon: Cpu },
    { id: 'controls', label: ui.controls, icon: SlidersHorizontal },
    { id: 'messages', label: ui.messages, icon: MessageSquare },
    { id: 'studio', label: ui.studio, icon: Box },
  ];

  const tabMeta: Record<AssistantTab, { label: string; subtitle: string; icon: typeof Cpu }> = {
    home: { label: 'Home Screen', subtitle: 'Chrome & all apps', icon: Home },
    chrome: { label: 'Preview Chrome', subtitle: 'In-app web browser', icon: Globe },
    assistant: { label: 'JARVIS AI', subtitle: 'Voice core & chat', icon: Cpu },
    controls: { label: 'Controls', subtitle: 'Battery, camera & alarms', icon: SlidersHorizontal },
    messages: { label: 'Messages', subtitle: 'Smart replies', icon: MessageSquare },
    studio: { label: '3D Studio', subtitle: 'Prompt & 3D model', icon: Box },
    security: { label: 'Security', subtitle: 'Privacy & about', icon: Shield },
  };

  return (
    <div
      className="jarvis-grid-bg min-h-screen flex flex-col text-[#e6f1ff] transition-[filter] duration-200"
      style={{ filter: `brightness(${device.brightness / 100})` }}
    >
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 border-b border-sky-400/12 bg-[#03060c]/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo('assistant')}
            className="font-display text-lg font-bold tracking-wider text-sky-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            JARVIS AI
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'text-sky-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
                {activeTab === item.id && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-sky-400" />
                )}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleEmergencyStop}
            className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              phase === 'stopped'
                ? 'border-sky-400 bg-sky-500 text-[#03060c] hover:bg-sky-400'
                : 'border-red-500/45 bg-red-500/12 text-red-200 hover:bg-red-500/22'
            }`}
          >
            {phase === 'stopped' ? <Power className="h-3.5 w-3.5" /> : <OctagonX className="h-3.5 w-3.5" />}
            <span>{phase === 'stopped' ? ui.resume : ui.emergencyStop}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pt-6 pb-24">
        {activeTab === 'home' && (
          <HomeScreenView
            phase={phase}
            orbConfig={orbConfig}
            battery={battery}
            network={network}
            onNavigate={navigateTo}
            onActivateVoice={() => {
              window.setTimeout(() => void handleActivateCore(), 80);
            }}
            onOpenCamera={() => setCameraOpen(true)}
            onOpenChrome={(q) => {
              if (q) setChromeQuery(q);
              navigateTo('chrome');
            }}
          />
        )}

        {activeTab === 'chrome' && (
          <InAppChromeView
            initialQuery={chromeQuery}
            onConsumeInitialQuery={() => setChromeQuery(null)}
            onGoHome={() => navigateTo('home')}
          />
        )}

        {activeTab === 'assistant' && (
          <AssistantView
            phase={phase}
            transcriptPreview={transcriptPreview}
            micStream={micStream}
            micSupported={micSupported}
            micAllowed={privacy.micAllowed}
            autoSpeak={privacy.autoSpeak}
            orbConfig={orbConfig}
            messages={messages}
            pendingReply={pendingReply}
            battery={battery}
            network={network}
            error={error}
            languageMode={privacy.languageMode}
            onChangeLanguage={(lang) => setPrivacy((p) => ({ ...p, languageMode: lang }))}
            onActivateCore={handleActivateCore}
            onToggleAutoSpeak={() => setPrivacy((p) => ({ ...p, autoSpeak: !p.autoSpeak }))}
            onOpenCustomizer={() => setOrbOpen(true)}
            onSendCommand={handleSendCommand}
            onConfirmSendReply={handleConfirmSendReply}
            onCancelReply={handleCancelReply}
          />
        )}

        {activeTab === 'controls' && (
          <ControlsView
            device={device}
            battery={battery}
            network={network}
            alarms={alarms}
            onUpdateDevice={(patch) => setDevice((d) => ({ ...d, ...patch }))}
            onToggleFlashlight={(on) => void setFlashlight(on)}
            onOpenCamera={() => setCameraOpen(true)}
            onLaunchApp={handleLaunchApp}
            onAddAlarm={(time, label) => handleAddAlarm(time, label, 'alarm')}
            onToggleAlarm={(id) =>
              setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled, fired: false } : a)))
            }
            onDeleteAlarm={(id) => setAlarms((prev) => prev.filter((a) => a.id !== id))}
            onMusicCommand={handleMusicCommand}
          />
        )}

        {activeTab === 'messages' && (
          <MessagesView
            notifications={notifications}
            notificationsAllowed={privacy.notificationsAllowed}
            pendingReply={pendingReply}
            onEnableNotifications={() => setPrivacy((p) => ({ ...p, notificationsAllowed: true }))}
            onReadMessage={handleReadMessage}
            onGenerateSmartReplies={handleGenerateSmartReplies}
            onPrepareReply={handlePrepareReply}
            onConfirmSend={handleConfirmSendReply}
            onCancelPending={handleCancelReply}
            onAddIncoming={(app, sender, text, phone) =>
              setNotifications((prev) => [
                {
                  id: `msg-${Date.now()}`,
                  app,
                  sender,
                  phone,
                  text,
                  timestamp: Date.now(),
                  read: false,
                },
                ...prev,
              ])
            }
            loadingReplyId={loadingReplyId}
          />
        )}

        {activeTab === 'studio' && (
          <Studio3DView
            orbConfig={orbConfig}
            onApplyToOrb={(patch) => {
              setOrbConfig((prev) => ({ ...prev, ...patch }));
              setActiveTab('assistant');
            }}
          />
        )}

        {activeTab === 'security' && (
          <SecurityView
            privacy={privacy}
            memories={memories}
            onUpdatePrivacy={(patch) => {
              setPrivacy((p) => ({ ...p, ...patch }));
              if (patch.micAllowed === true && phase === 'stopped') {
                setPhase('idle');
              }
              if (patch.micAllowed === false) {
                stopRecognition();
                setPhase('stopped');
              }
            }}
            onAddMemory={(key, value) =>
              setMemories((prev) => [{ id: `mem-${Date.now()}`, key, value, createdAt: Date.now() }, ...prev])
            }
            onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
            onRequestBrowserNotifications={() => void handleRequestBrowserNotifications()}
            onClearHistory={() => {
              setMessages(INITIAL_MESSAGES);
              setPendingReply(null);
              setAwaitingReplyFor(null);
            }}
          />
        )}
      </main>

      {/* Android-style Navigation Bar (Back · Home · Recents) visible on both mobile and desktop preview */}
      <nav
        aria-label="System navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-sky-400/18 bg-[#03060c]/95 backdrop-blur-md pb-safe"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 h-14 items-center px-2">
          <button
            type="button"
            onClick={handleBackButton}
            aria-label="Back"
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-slate-300 hover:text-sky-300 active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-[10px] font-medium">{ui.back}</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('assistant')}
            aria-label="Open Assistant"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer ${
              activeTab === 'assistant' ? 'text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="h-4.5 w-4.5" />
            <span className="text-[10px] font-medium">JARVIS</span>
          </button>

          <button
            type="button"
            onClick={handleHomeButton}
            aria-label="Home screen with Chrome and apps"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer ${
              activeTab === 'home' ? 'text-sky-300' : 'text-white hover:text-sky-300'
            }`}
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full border-2"
              style={{ borderColor: activeTab === 'home' ? orbConfig.primaryColor : 'currentColor' }}
            >
              <Circle
                className="h-2.5 w-2.5 fill-current"
                style={{ color: activeTab === 'home' ? orbConfig.primaryColor : 'currentColor' }}
              />
            </span>
            <span className="text-[10px] font-medium">{ui.home}</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('controls')}
            aria-label="Open Controls"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer ${
              activeTab === 'controls' ? 'text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-4.5 w-4.5" />
            <span className="text-[10px] font-medium">{ui.controls}</span>
          </button>

          <button
            type="button"
            onClick={() => setRecentsOpen((v) => !v)}
            aria-label="Recent apps"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 active:scale-95 transition-all cursor-pointer ${
              recentsOpen ? 'text-sky-300' : 'text-slate-300 hover:text-sky-300'
            }`}
          >
            <Square className="h-4.5 w-4.5" />
            <span className="text-[10px] font-medium">{ui.recents}</span>
          </button>
        </div>
      </nav>

      {/* Recent Apps Switcher Modal */}
      {recentsOpen && (
        <div
          className="fixed inset-0 z-45 flex items-end sm:items-center justify-center bg-black/75 p-4 pb-20 backdrop-blur-xs"
          onClick={() => setRecentsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-sky-400/25 bg-[#070d18] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">Recent Screens</h2>
              <button
                type="button"
                onClick={() => {
                  setRecentTabs([activeTab]);
                  setRecentsOpen(false);
                }}
                className="text-xs font-medium text-sky-300 hover:text-white transition-colors"
              >
                Clear Others
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {recentTabs.map((tabId) => {
                const info = tabMeta[tabId];
                const Icon = info.icon;
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => navigateTo(tabId)}
                    className={`flex min-h-[76px] flex-col items-start justify-between rounded-xl border p-3.5 text-left transition-colors ${
                      activeTab === tabId
                        ? 'border-sky-400 bg-sky-500/12'
                        : 'border-white/10 bg-[#0a1220] hover:border-sky-400/35'
                    }`}
                  >
                    <Icon className="h-5 w-5 text-sky-300" />
                    <div>
                      <p className="text-sm font-semibold text-white">{info.label}</p>
                      <p className="text-[11px] text-slate-400">{info.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigateTo('studio')}
                className="flex-1 min-h-[42px] rounded-xl border border-sky-400/20 text-xs font-medium text-sky-100 hover:bg-sky-500/10"
              >
                3D Studio
              </button>
              <button
                type="button"
                onClick={() => navigateTo('security')}
                className="flex-1 min-h-[42px] rounded-xl border border-sky-400/20 text-xs font-medium text-sky-100 hover:bg-sky-500/10"
              >
                Security & About
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Ready toast for external app intents / WhatsApp / SMS links */}
      {linkToast && (
        <div className="fixed top-18 right-4 z-50 w-[min(92vw,340px)] rounded-2xl border border-sky-400/40 bg-[#070d18] p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white">{linkToast.label}</p>
              <p className="mt-1 text-xs text-slate-300">{linkToast.description}</p>
            </div>
            <button
              type="button"
              onClick={() => setLinkToast(null)}
              aria-label="Dismiss"
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <a
            href={linkToast.url}
            target="_blank"
            rel="noreferrer"
            onClick={() => setLinkToast(null)}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-500 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            {linkToast.label}
          </a>
        </div>
      )}

      {/* Alarm / Reminder triggered toast */}
      {alarmToast && (
        <div className="fixed top-18 left-1/2 z-50 -translate-x-1/2 w-[min(92vw,360px)] rounded-2xl border border-sky-400 bg-[#071527] p-4 shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
              <Bell className="h-5 w-5 text-sky-400 shrink-0" />
              <span>{alarmToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setAlarmToast(null)}
              className="min-h-[36px] rounded-lg bg-sky-500 px-3 text-xs font-semibold text-[#03060c]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* High-luminance Screen Flashlight fallback */}
      {screenTorch && (
        <button
          type="button"
          onClick={() => void setFlashlight(false)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-white pb-16 text-slate-900 cursor-pointer"
        >
          <Flashlight className="mb-3 h-8 w-8 text-slate-800" />
          <p className="font-display text-lg font-semibold">Flashlight On</p>
          <p className="mt-1 text-sm text-slate-600">Tap anywhere to turn off</p>
        </button>
      )}

      {/* Screen Sleep / Dim Standby overlay */}
      {device.screenSleep && (
        <button
          type="button"
          onClick={() => setDevice((d) => ({ ...d, screenSleep: false }))}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-sky-200/70 cursor-pointer"
        >
          <p className="font-mono-num text-4xl font-medium text-sky-100/80">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p className="mt-3 text-xs text-slate-500">Tap anywhere to wake JARVIS</p>
        </button>
      )}

      <CameraModal open={cameraOpen} onClose={() => setCameraOpen(false)} />

      {/* Compact floating 3D orb on other tabs */}
      {activeTab !== 'assistant' && activeTab !== 'home' && orbConfig.floatingMiniOrb && (
        <div className="fixed right-4 bottom-20 z-30">
          <ArcCore
            phase={phase}
            config={orbConfig}
            floatingMode
            onActivate={() => {
              navigateTo('assistant');
              handleActivateCore();
            }}
          />
        </div>
      )}

      <OrbCustomizer
        open={orbOpen}
        config={orbConfig}
        onChange={(patch) => setOrbConfig((prev) => ({ ...prev, ...patch }))}
        onReset={() => setOrbConfig(DEFAULT_ORB_CONFIG)}
        onClose={() => setOrbOpen(false)}
      />
    </div>
  );
}
