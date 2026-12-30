export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isWakePhrase(raw: string): boolean {
  const normalized = raw.toLowerCase().trim();
  const phrases = [
    'jarvis wake up',
    'wake up jarvis',
    'hey jarvis',
    'hello jarvis',
    'ok jarvis',
    'okay jarvis',
    'jarvis',
    'जार्विस वेक अप',
    'वेक अप जार्विस',
    'हे जार्विस',
    'जार्विस',
  ];
  return phrases.some((p) => normalized.includes(p));
}

export function stripWakePhrase(raw: string): string {
  return raw
    .replace(/(hey|hello|ok|okay)?\s*jarvis\s*(wake\s*up)?/gi, '')
    .replace(/wake\s*up\s*jarvis/gi, '')
    .replace(/(हे)?\s*जार्विस\s*(वेक\s*अप)?/gi, '')
    .replace(/^[,\s.:!?-]+/, '')
    .trim();
}

export function cancelSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakText(
  text: string,
  lang: 'en' | 'hi',
  volumePercent: number,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    callbacks?.onEnd?.();
    return;
  }

  cancelSpeech();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.volume = Math.max(0, Math.min(1, volumePercent / 100));
  utterance.rate = lang === 'hi' ? 0.98 : 1.03;
  utterance.pitch = 0.95;

  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    const preferred =
      lang === 'hi'
        ? voices.find((v) => v.lang.toLowerCase().startsWith('hi'))
        : voices.find((v) => v.lang === 'en-IN') ||
          voices.find((v) => v.lang === 'en-GB' && /male|daniel|ryan|george/i.test(v.name)) ||
          voices.find((v) => v.lang.startsWith('en'));
    if (preferred) {
      utterance.voice = preferred;
    }
  }

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onEnd?.();

  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onEnd?.();
  }
}
