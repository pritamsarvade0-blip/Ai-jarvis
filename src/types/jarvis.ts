export type AssistantTab = 'home' | 'chrome' | 'assistant' | 'controls' | 'messages' | 'studio' | 'security';

export type AssistantPhase = 'idle' | 'wake_listening' | 'listening' | 'thinking' | 'speaking' | 'stopped';

export type LanguageMode =
  | 'auto'
  | 'en'
  | 'hi'
  | 'mr'
  | 'gu'
  | 'ta'
  | 'te'
  | 'bn'
  | 'es'
  | 'fr'
  | 'ar'
  | 'ja';

export interface LanguageOption {
  code: LanguageMode;
  label: string;
  nativeLabel: string;
  speechLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'auto', label: 'Auto (All)', nativeLabel: 'Auto', speechLang: 'en-IN' },
  { code: 'en', label: 'English', nativeLabel: 'English', speechLang: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिंदी', speechLang: 'hi-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', speechLang: 'mr-IN' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', speechLang: 'gu-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', speechLang: 'bn-IN' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', speechLang: 'es-ES' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', speechLang: 'fr-FR' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', speechLang: 'ar-SA' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', speechLang: 'ja-JP' },
];

export type ActionType =
  | 'none'
  | 'wake'
  | 'open_app'
  | 'search_google'
  | 'go_home'
  | 'set_brightness'
  | 'set_volume'
  | 'flashlight'
  | 'check_battery'
  | 'check_network'
  | 'read_notifications'
  | 'set_alarm'
  | 'set_reminder'
  | 'music_control'
  | 'screen_sleep'
  | 'toggle_setting'
  | 'prepare_reply'
  | 'confirm_send_reply'
  | 'cancel_reply'
  | 'save_memory';

export interface JarvisAction {
  type: ActionType;
  app?: string;
  query?: string;
  value?: number;
  enabled?: boolean;
  setting?: 'wifi' | 'bluetooth' | 'dnd' | 'autoRotate' | string;
  time?: string;
  label?: string;
  minutesFromNow?: number;
  command?: 'play' | 'pause' | 'next' | 'prev' | string;
  messageId?: string;
  draftReply?: string;
  memoryKey?: string;
  memoryValue?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  language?: string;
  actionSummary?: string;
}

export interface IncomingNotification {
  id: string;
  app: 'WhatsApp' | 'SMS' | 'System';
  sender: string;
  phone?: string;
  text: string;
  timestamp: number;
  read: boolean;
  repliedText?: string;
  smartReplies?: string[];
  summary?: string;
  isDemo?: boolean;
}

export interface PendingReply {
  messageId: string;
  app: 'WhatsApp' | 'SMS' | 'System';
  sender: string;
  phone?: string;
  draftReply: string;
}

export interface AlarmItem {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
  kind: 'alarm' | 'reminder';
  triggerAt?: number;
  fired?: boolean;
}

export interface MemoryItem {
  id: string;
  key: string;
  value: string;
  createdAt: number;
}

export interface PrivacySettings {
  micAllowed: boolean;
  wakeWordEnabled: boolean;
  notificationsAllowed: boolean;
  browserAlertsEnabled: boolean;
  autoSpeak: boolean;
  languageMode: LanguageMode;
}

export interface DeviceState {
  brightness: number;
  volume: number;
  flashlight: boolean;
  wifi: boolean;
  bluetooth: boolean;
  dnd: boolean;
  autoRotate: boolean;
  musicPlaying: boolean;
  musicTrackIndex: number;
  screenSleep: boolean;
}

export interface RealBatteryState {
  supported: boolean;
  level: number | null;
  charging: boolean;
}

export interface RealNetworkState {
  online: boolean;
  effectiveType: string;
  downlink: number | null;
}

export interface JarvisApiResponse {
  reply: string;
  language: string;
  action: JarvisAction;
}

export type OrbStyle =
  | 'arc'
  | 'orbital'
  | 'halo'
  | 'hex'
  | 'sphere3d'
  | 'vortex'
  | 'prism'
  | 'radar';

export type OrbSize = 'mini' | 'compact' | 'standard' | 'large';
export type OrbPulse = 'breathe' | 'energetic' | 'steady';

export interface OrbConfig {
  style: OrbStyle;
  primaryColor: string;
  coreColor: string;
  speed: number; // 0.3 to 2.5
  glow: number; // 0 to 100
  ringCount: number; // 1 to 4
  size: OrbSize;
  pulse: OrbPulse;
  showNodes: boolean;
  showTicks: boolean;
  enable3D: boolean;
  floatingMiniOrb: boolean;
}

export const DEFAULT_ORB_CONFIG: OrbConfig = {
  style: 'sphere3d',
  primaryColor: '#38bdf8',
  coreColor: '#e0f2fe',
  speed: 1,
  glow: 75,
  ringCount: 3,
  size: 'compact',
  pulse: 'breathe',
  showNodes: true,
  showTicks: true,
  enable3D: true,
  floatingMiniOrb: true,
};

