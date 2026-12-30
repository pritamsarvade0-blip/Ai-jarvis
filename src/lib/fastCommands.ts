import { DeviceState, JarvisApiResponse, LanguageMode, RealBatteryState, RealNetworkState } from '../types/jarvis';

export function matchFastCommand(
  raw: string,
  device: DeviceState,
  battery: RealBatteryState,
  network: RealNetworkState,
  hasPendingReply: boolean,
  preferredLang: LanguageMode
): JarvisApiResponse | null {
  if (preferredLang !== 'auto' && preferredLang !== 'en' && preferredLang !== 'hi') {
    return null;
  }
  const t = raw.trim().toLowerCase();
  const isHindi = preferredLang === 'hi' || /[\u0900-\u097F]/.test(raw) || /\b(kholo|karo|batao|dikhao|chalu|band|kitni|hai|haan|bhej)\b/i.test(t);

  // Confirm / Cancel staged reply
  if (hasPendingReply) {
    if (/^(yes|yes send|send it|send|confirm|ok send|okay send|haan|haan bhej do|bhej do|हाँ|भेज दो)$/i.test(t)) {
      return {
        reply: isHindi ? 'जी सर, रिप्लाई भेजने के लिए तैयार कर दिया है।' : 'Reply authorized, Sir.',
        language: isHindi ? 'hi' : 'en',
        action: { type: 'confirm_send_reply' },
      };
    }
    if (/^(no|cancel|don't send|stop|nahi|cancel karo|मत भेजो|नहीं)$/i.test(t)) {
      return {
        reply: isHindi ? 'ठीक है सर, रिप्लाई रद्द कर दिया।' : 'Reply cancelled, Sir.',
        language: isHindi ? 'hi' : 'en',
        action: { type: 'cancel_reply' },
      };
    }
  }

  // Wake up
  if (/^(hey |ok |okay |hello )?(jarvis )?(wake up|utho|online|आओ|वेक अप)( jarvis)?$/i.test(t) || t === 'jarvis') {
    return {
      reply: isHindi ? 'जी सर, मैं ऑनलाइन हूँ। बताइए, क्या मदद करूँ?' : 'Yes Sir, I am online. How may I assist you?',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'wake' },
    };
  }

  // Home screen
  if (/\b(go to home|home screen|open home|show home|show apps|home per|home par)\b/i.test(t)) {
    return {
      reply: isHindi ? 'होम स्क्रीन खोल रहा हूँ, सर।' : 'Opening home screen, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'go_home' },
    };
  }

  // Search Google / Chrome
  const searchMatch = raw.match(/^(?:search(?: google| chrome| for)?|google search|find)\s+(.+)$/i);
  if (searchMatch && searchMatch[1].trim().length >= 2) {
    const q = searchMatch[1].trim();
    return {
      reply: isHindi ? `Preview Chrome में "${q}" खोज रहा हूँ, सर।` : `Searching "${q}" in Preview Chrome, Sir.`,
      language: isHindi ? 'hi' : 'en',
      action: { type: 'search_google', query: q },
    };
  }

  // Direct app launches
  const appMap: Array<{ pattern: RegExp; app: string; label: string }> = [
    { pattern: /\b(open|launch|start|kholo)\s+(chrome|browser)\b/i, app: 'chrome', label: 'Chrome' },
    { pattern: /\b(open|launch|start|kholo)\s+(google)\b/i, app: 'google', label: 'Google' },
    { pattern: /\b(open|launch|start|kholo)\s+(youtube)\b/i, app: 'youtube', label: 'YouTube' },
    { pattern: /\b(open|launch|start|kholo)\s+(whatsapp)\b/i, app: 'whatsapp', label: 'WhatsApp' },
    { pattern: /\b(open|launch|start|kholo)\s+(camera)\b/i, app: 'camera', label: 'Camera' },
    { pattern: /\b(open|launch|start|kholo)\s+(maps|map)\b/i, app: 'maps', label: 'Maps' },
    { pattern: /\b(open|launch|start|kholo)\s+(gmail|email|mail)\b/i, app: 'gmail', label: 'Gmail' },
    { pattern: /\b(open|launch|start|kholo)\s+(spotify)\b/i, app: 'spotify', label: 'Spotify' },
    { pattern: /\b(open|launch|start|kholo)\s+(calculator|calc)\b/i, app: 'calculator', label: 'Calculator' },
    { pattern: /\b(open|launch|start|kholo)\s+(phone|dialer)\b/i, app: 'phone', label: 'Phone' },
  ];
  for (const item of appMap) {
    if (item.pattern.test(t)) {
      return {
        reply: isHindi ? `${item.label} खोल रहा हूँ, सर।` : `Opening ${item.label}, Sir.`,
        language: isHindi ? 'hi' : 'en',
        action: { type: 'open_app', app: item.app },
      };
    }
  }

  // Flashlight ON/OFF
  if (/\b(turn on|enable|start|on)\s+(the\s+)?(flashlight|torch|light)\b|\b(flashlight|torch)\s+(on|chalu)\b/i.test(t)) {
    return {
      reply: isHindi ? 'फ्लैशलाइट चालू कर दी है, सर।' : 'Flashlight is now on, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'flashlight', enabled: true },
    };
  }
  if (/\b(turn off|disable|stop|off)\s+(the\s+)?(flashlight|torch|light)\b|\b(flashlight|torch)\s+(off|band)\b/i.test(t)) {
    return {
      reply: isHindi ? 'फ्लैशलाइट बंद कर दी है, सर।' : 'Flashlight is now off, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'flashlight', enabled: false },
    };
  }

  // Battery check
  if (/\b(battery|charge|charging)\b|बैटरी/i.test(t)) {
    const msg =
      battery.supported && battery.level !== null
        ? isHindi
          ? `सर, बैटरी ${battery.level}% है${battery.charging ? ' और चार्ज हो रही है' : ''}।`
          : `Sir, your battery is at ${battery.level}%${battery.charging ? ' and charging' : ''}.`
        : isHindi
          ? 'सर, इस ब्राउज़र से बैटरी प्रतिशत उपलब्ध नहीं है।'
          : 'Sir, battery status is not exposed by this browser.';
    return {
      reply: msg,
      language: isHindi ? 'hi' : 'en',
      action: { type: 'check_battery' },
    };
  }

  // Internet / network check
  if (/\b(internet|network|wifi status|online|connection)\b/i.test(t)) {
    const msg = network.online
      ? isHindi
        ? `इंटरनेट चालू है, सर${network.effectiveType ? ` (${network.effectiveType.toUpperCase()})` : ''}।`
        : `You are connected to the internet, Sir${network.effectiveType ? ` via ${network.effectiveType.toUpperCase()}` : ''}.`
      : isHindi
        ? 'सर, अभी इंटरनेट ऑफलाइन है।'
        : 'You are currently offline, Sir.';
    return {
      reply: msg,
      language: isHindi ? 'hi' : 'en',
      action: { type: 'check_network' },
    };
  }

  // Volume
  if (/\b(increase|raise|up|louder|turn up)\s+(the\s+)?volume\b|\bvolume\s+up\b/i.test(t)) {
    const next = Math.min(100, device.volume + 15);
    return {
      reply: isHindi ? `वॉल्यूम बढ़ाकर ${next}% कर दिया है, सर।` : `Volume increased to ${next} percent, Sir.`,
      language: isHindi ? 'hi' : 'en',
      action: { type: 'set_volume', value: next },
    };
  }
  if (/\b(decrease|lower|down|quieter|turn down)\s+(the\s+)?volume\b|\bvolume\s+down\b/i.test(t)) {
    const next = Math.max(0, device.volume - 15);
    return {
      reply: isHindi ? `वॉल्यूम घटाकर ${next}% कर दिया है, सर।` : `Volume decreased to ${next} percent, Sir.`,
      language: isHindi ? 'hi' : 'en',
      action: { type: 'set_volume', value: next },
    };
  }
  if (/\b(mute|silent)\b/i.test(t)) {
    return {
      reply: isHindi ? 'वॉल्यूम म्यूट कर दिया है, सर।' : 'Audio muted, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'set_volume', value: 0 },
    };
  }

  // Brightness
  if (/\b(increase|raise|up|brighter)\s+(the\s+)?brightness\b|\bbrightness\s+up\b/i.test(t)) {
    const next = Math.min(100, device.brightness + 15);
    return {
      reply: isHindi ? `ब्राइटनेस बढ़ाकर ${next}% कर दी है, सर।` : `Brightness increased to ${next} percent, Sir.`,
      language: isHindi ? 'hi' : 'en',
      action: { type: 'set_brightness', value: next },
    };
  }
  if (/\b(decrease|lower|down|dim)\s+(the\s+)?(brightness|screen)\b|\bbrightness\s+down\b/i.test(t)) {
    const next = Math.max(25, device.brightness - 15);
    return {
      reply: isHindi ? `ब्राइटनेस घटाकर ${next}% कर दी है, सर।` : `Brightness lowered to ${next} percent, Sir.`,
      language: isHindi ? 'hi' : 'en',
      action: { type: 'set_brightness', value: next },
    };
  }

  // Music
  if (/\b(play music|start music|resume music|gaana chalao)\b/i.test(t)) {
    return {
      reply: isHindi ? 'म्यूज़िक चालू कर रहा हूँ, सर।' : 'Playing music now, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'music_control', command: 'play' },
    };
  }
  if (/\b(pause music|stop music|gaana band)\b/i.test(t)) {
    return {
      reply: isHindi ? 'म्यूज़िक रोक दिया है, सर।' : 'Music paused, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'music_control', command: 'pause' },
    };
  }
  if (/\b(next song|next track|skip song)\b/i.test(t)) {
    return {
      reply: isHindi ? 'अगला ट्रैक चला रहा हूँ, सर।' : 'Skipping to next track, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'music_control', command: 'next' },
    };
  }

  // Screen sleep
  if (/\b(turn off the screen|sleep screen|lock screen|screen off)\b/i.test(t)) {
    return {
      reply: isHindi ? 'स्क्रीन स्लीप मोड में कर रहा हूँ, सर।' : 'Entering standby mode, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'screen_sleep' },
    };
  }

  // Notifications
  if (/\b(read my notifications|read notifications|check notifications|show messages)\b/i.test(t)) {
    return {
      reply: isHindi ? 'आपके मैसेज खोल रहा हूँ, सर।' : 'Opening your notifications, Sir.',
      language: isHindi ? 'hi' : 'en',
      action: { type: 'read_notifications' },
    };
  }

  return null;
}
