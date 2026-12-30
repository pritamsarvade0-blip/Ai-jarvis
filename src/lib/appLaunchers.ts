export interface AppShortcut {
  id: string;
  label: string;
  androidPackage: string;
  url: string;
  description: string;
}

export const APP_SHORTCUTS: AppShortcut[] = [
  {
    id: 'chrome',
    label: 'Chrome',
    androidPackage: 'com.android.chrome',
    url: 'https://www.google.com/chrome/',
    description: 'Browser',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    androidPackage: 'com.whatsapp',
    url: 'https://web.whatsapp.com/',
    description: 'Messaging',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    androidPackage: 'com.google.android.youtube',
    url: 'https://www.youtube.com/',
    description: 'Video',
  },
  {
    id: 'google',
    label: 'Google',
    androidPackage: 'com.google.android.googlequicksearchbox',
    url: 'https://www.google.com/',
    description: 'Web Search',
  },
  {
    id: 'maps',
    label: 'Maps',
    androidPackage: 'com.google.android.apps.maps',
    url: 'https://maps.google.com/',
    description: 'Navigation',
  },
  {
    id: 'gmail',
    label: 'Gmail',
    androidPackage: 'com.google.android.gm',
    url: 'https://mail.google.com/',
    description: 'Email',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    androidPackage: 'com.spotify.music',
    url: 'https://open.spotify.com/',
    description: 'Audio',
  },
  {
    id: 'phone',
    label: 'Phone',
    androidPackage: 'com.android.dialer',
    url: 'tel:',
    description: 'Dialer',
  },
  {
    id: 'calculator',
    label: 'Calculator',
    androidPackage: 'com.google.android.calculator',
    url: 'https://www.google.com/search?q=calculator',
    description: 'Utility',
  },
];

export function buildMessagingDeepLink(app: 'WhatsApp' | 'SMS' | 'System', text: string, phone?: string): string | null {
  const cleanPhone = (phone || '').replace(/[^\d+]/g, '');
  const encoded = encodeURIComponent(text);
  if (app === 'WhatsApp') {
    return cleanPhone ? `https://wa.me/${cleanPhone.replace('+', '')}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  }
  if (app === 'SMS') {
    return cleanPhone ? `sms:${cleanPhone}?body=${encoded}` : `sms:?body=${encoded}`;
  }
  return null;
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent);
}

export function launchAppTarget(appId: string, onCamera: () => void): { launched: boolean; label: string; url?: string } {
  const normalized = appId.toLowerCase().trim();
  if (normalized === 'camera') {
    onCamera();
    return { launched: true, label: 'Camera' };
  }
  const shortcut = APP_SHORTCUTS.find((s) => s.id === normalized || s.label.toLowerCase() === normalized);
  if (!shortcut) {
    return { launched: false, label: appId };
  }

  return {
    launched: true,
    label: shortcut.label,
    url: shortcut.url,
  };
}
