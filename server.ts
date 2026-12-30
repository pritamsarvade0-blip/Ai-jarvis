import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

let sharedAiClient: GoogleGenAI | null = null;
let sharedAiKey: string | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  if (!sharedAiClient || sharedAiKey !== apiKey) {
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    sharedAiKey = apiKey;
  }
  return sharedAiClient;
}

function getFriendlyError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/GEMINI_API_KEY is not configured/i.test(raw)) {
    return { status: 500, message: 'Server API key is not configured. Please check Settings > Secrets.' };
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|403/i.test(raw)) {
    return { status: 403, message: 'API key was rejected. Please verify it in Settings > Secrets.' };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return { status: 429, message: 'Rate limit reached. Please try again shortly.' };
  }
  return { status: 502, message: raw || 'Unable to reach JARVIS AI service.' };
}

const COMMAND_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Natural, very concise spoken response as JARVIS (1-2 short sentences max for fast TTS) in the user language or preferred language.',
    },
    language: {
      type: 'string',
      description: 'ISO/BCP-47 response language code (e.g. en, hi, mr, gu, ta, te, bn, es, fr, ar, ja, or any language used).',
    },
    action: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: [
            'none',
            'wake',
            'open_app',
            'search_google',
            'go_home',
            'set_brightness',
            'set_volume',
            'flashlight',
            'check_battery',
            'check_network',
            'read_notifications',
            'set_alarm',
            'set_reminder',
            'music_control',
            'screen_sleep',
            'toggle_setting',
            'prepare_reply',
            'confirm_send_reply',
            'cancel_reply',
            'save_memory',
          ],
        },
        app: {
          type: 'string',
          description: 'For open_app: whatsapp, youtube, camera, phone, maps, gmail, spotify, calculator, google.',
        },
        query: {
          type: 'string',
          description: 'For search_google: the search query.',
        },
        value: {
          type: 'number',
          description: 'For set_brightness or set_volume: target percentage 0 to 100.',
        },
        enabled: {
          type: 'boolean',
          description: 'For flashlight or toggle_setting: target on/off boolean.',
        },
        setting: {
          type: 'string',
          description: 'For toggle_setting: wifi, bluetooth, dnd, autoRotate.',
        },
        time: {
          type: 'string',
          description: 'For set_alarm: 24-hour time string HH:MM.',
        },
        label: {
          type: 'string',
          description: 'For set_alarm or set_reminder: short human label.',
        },
        minutesFromNow: {
          type: 'number',
          description: 'For set_reminder: delay in minutes.',
        },
        command: {
          type: 'string',
          description: 'For music_control: play, pause, next, prev.',
        },
        messageId: {
          type: 'string',
          description: 'For prepare_reply: ID of the target incoming message if known.',
        },
        draftReply: {
          type: 'string',
          description: 'For prepare_reply: exact text of the reply prepared for confirmation.',
        },
        memoryKey: {
          type: 'string',
          description: 'For save_memory: concise preference label.',
        },
        memoryValue: {
          type: 'string',
          description: 'For save_memory: concise preference value.',
        },
      },
      required: ['type'],
    },
  },
  required: ['reply', 'language', 'action'],
};

const SMART_REPLY_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Brief one-sentence understanding of the incoming message.',
    },
    suggestions: {
      type: 'array',
      items: { type: 'string' },
      description: 'Three concise, natural reply options matching the language of the message (or preferred language).',
    },
  },
  required: ['summary', 'suggestions'],
};

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/jarvis/command', async (req, res) => {
  try {
    const {
      message,
      language = 'auto',
      history = [],
      memories = [],
      deviceState = {},
      notifications = [],
      pendingReply = null,
      awaitingReplyFor = null,
    } = req.body ?? {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    const ai = getGeminiClient();

    const memoryText = Array.isArray(memories) && memories.length > 0
      ? memories.map((m: { key: string; value: string }) => `- ${m.key}: ${m.value}`).join('\n')
      : 'No saved preferences yet.';

    const notifText = Array.isArray(notifications) && notifications.length > 0
      ? notifications.slice(0, 6).map((n: { id: string; app: string; sender: string; text: string }) =>
          `[${n.id}] ${n.app} from ${n.sender}: "${n.text}"`
        ).join('\n')
      : 'No unread notifications.';

    const recentHistory = Array.isArray(history)
      ? history.slice(-5).map((h: { role: string; text: string }) => `${h.role === 'user' ? 'User' : 'JARVIS'}: ${h.text}`).join('\n')
      : '';

    const systemInstruction = `You are JARVIS AI, an advanced, calm, respectful personal voice assistant created and founded by Pritam Sarvade (Co-Founder: Pritam Sarvade). Tagline: "Your Phone. Your Commands. Your JARVIS."
Respond naturally in 1 to 2 very short spoken-friendly sentences for maximum speed. Never use markdown symbols, bullet points, or emojis in your reply text because it is read aloud via Text-to-Speech.
Address the user respectfully (e.g. "Sir" in English, "सर" in Hindi/Marathi, or natural equivalent in the chosen language) unless saved preferences request another name.
MULTILINGUAL RULE: You support ALL world languages (English, Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu, Bengali, Spanish, French, Arabic, Japanese, and any other language). Always reply in the preferred language hint if it is not "auto" (currently: "${language}"). If the hint is "auto", automatically detect and reply in the exact language the user spoke or typed. Set the JSON "language" field to the matching ISO language code (e.g. en, hi, mr, gu, ta, te, bn, es, fr, ar, ja).

Current device state:
- Battery: ${deviceState.battery ?? 'unknown'}%${deviceState.charging ? ' (charging)' : ''}
- Network: ${deviceState.online ? `Online (${deviceState.networkType || 'connected'})` : 'Offline'}
- Brightness: ${deviceState.brightness ?? 85}%
- Volume: ${deviceState.volume ?? 75}%
- Flashlight: ${deviceState.flashlight ? 'ON' : 'OFF'}
- Music: ${deviceState.musicPlaying ? `Playing "${deviceState.musicTrack || 'track'}"` : 'Paused'}
- Settings: Wi-Fi ${deviceState.wifi ? 'ON' : 'OFF'}, Bluetooth ${deviceState.bluetooth ? 'ON' : 'OFF'}, Do Not Disturb ${deviceState.dnd ? 'ON' : 'OFF'}, Auto-Rotate ${deviceState.autoRotate ? 'ON' : 'OFF'}
- Current local time: ${deviceState.localTime || new Date().toLocaleTimeString()}

User-approved saved memories:
${memoryText}

Unread notifications:
${notifText}

Message reply workflow state:
- Awaiting reply text for message: ${awaitingReplyFor ? `${awaitingReplyFor.id} from ${awaitingReplyFor.sender} ("${awaitingReplyFor.text}")` : 'None'}
- Pending reply awaiting explicit send confirmation: ${pendingReply ? `To ${pendingReply.sender} via ${pendingReply.app}: "${pendingReply.draftReply}"` : 'None'}

CRITICAL SECURITY RULES:
- Never send a message automatically without user confirmation.
- When the user asks "reply to this message" without giving the reply text, respond "Sir, what would you like me to reply?" (or Hindi equivalent) with action.type = "none".
- When the user provides the reply text while awaitingReplyFor is set (or explicitly says "reply X to Y"), use action.type = "prepare_reply" with draftReply and messageId, and say "Reply prepared. Should I send it?" (or Hindi equivalent).
- Only use action.type = "confirm_send_reply" when pendingReply exists AND the user clearly confirms sending (e.g., "Yes", "Send it", "Confirm", "हाँ भेज दो").
- If the user says "Cancel" / "No" / "Don't send" while pendingReply exists, use action.type = "cancel_reply".
- For "Jarvis wake up" / "Wake up Jarvis", respond "Yes Sir, I am online. How may I assist you?" (or Hindi equivalent) with action.type = "wake".
- For brightness/volume adjustments like "increase volume" or "dim screen", compute a sensible absolute value (0-100) relative to the current device state (e.g. +15 or -20).
- If the user asks you to remember a preference (e.g. "Remember I like dark coffee" or "My name is Pritam"), use action.type = "save_memory".`;

    const promptInput = recentHistory
      ? `Recent conversation:\n${recentHistory}\n\nLatest user command: ${message.trim()}`
      : `User command: ${message.trim()}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: COMMAND_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from JARVIS AI.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    const { status, message } = getFriendlyError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/jarvis/reply', async (req, res) => {
  try {
    const { sender, app: sourceApp, text, preferredLanguage = 'auto' } = req.body ?? {};
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Incoming message text is required.' });
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Incoming ${sourceApp || 'message'} from ${sender || 'contact'}:\n"${text}"\n\nLanguage preference: ${preferredLanguage}`,
      system_instruction:
        'You are JARVIS AI smart message assistant. Understand the incoming message in ANY world language (English, Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu, Bengali, Spanish, French, Arabic, Japanese, etc.) and produce a brief one-line summary plus exactly 3 natural, ready-to-send reply suggestions matching the message tone and language (or preferredLanguage if not "auto"). Do not include emojis or quotation marks around suggestions.',
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SMART_REPLY_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Unable to generate smart replies.' });
      return;
    }

    res.json(JSON.parse(rawText));
  } catch (err) {
    const { status, message } = getFriendlyError(err);
    res.status(status).json({ error: message });
  }
});

const PROMPT_STUDIO_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Concise 2-4 word title for the 3D model concept.',
    },
    prompt: {
      type: 'string',
      description: 'Rich, detailed English 3D rendering prompt covering subject geometry, surface materials, lighting, camera angle, depth, and background.',
    },
    negativePrompt: {
      type: 'string',
      description: 'Short comma-separated list of artifacts to avoid.',
    },
    modelType: {
      type: 'string',
      enum: ['sphere', 'torus', 'crystal', 'pyramid', 'helix', 'station', 'mech', 'reactor'],
      description: 'Best matching procedural 3D preview geometry.',
    },
    primaryColor: {
      type: 'string',
      description: 'Primary hex accent color like #38bdf8.',
    },
    secondaryColor: {
      type: 'string',
      description: 'Secondary hex accent color like #0284c7.',
    },
    coreColor: {
      type: 'string',
      description: 'Bright highlight core hex color like #e0f2fe.',
    },
    lighting: {
      type: 'string',
      enum: ['studio', 'neon', 'dramatic', 'cosmic'],
      description: 'Lighting mood preset.',
    },
  },
  required: ['title', 'prompt', 'negativePrompt', 'modelType', 'primaryColor', 'secondaryColor', 'coreColor', 'lighting'],
};

app.post('/api/jarvis/prompt', async (req, res) => {
  try {
    const { idea = '', styleHint = 'futuristic 3D render', autoInvent = false } = req.body ?? {};
    const ai = getGeminiClient();

    const userPrompt = autoInvent || !String(idea).trim()
      ? `Invent a striking, original futuristic ${styleHint} 3D model concept inspired by sci-fi hardware, robotics, aerospace, or energy cores. Pick a matching geometry, color palette, and write a ready-to-use high-detail 3D rendering prompt.`
      : `Turn this idea into a high-detail ${styleHint} 3D model rendering prompt (understand English, Hindi, or Hinglish input and write the output prompt in clean English): "${String(idea).trim()}"`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: userPrompt,
      system_instruction:
        'You are JARVIS AI 3D Prompt Architect. Generate crisp, production-grade 3D model prompts suitable for real-time WebGL/Blender/Octane renders. Use valid 6-digit hex colors. Never include emojis or markdown.',
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PROMPT_STUDIO_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Unable to generate 3D prompt.' });
      return;
    }

    res.json(JSON.parse(rawText));
  } catch (err) {
    const { status, message } = getFriendlyError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/jarvis/browse', async (req, res) => {
  try {
    const { query, mode = 'search' } = req.body ?? {};
    const cleanQuery = typeof query === 'string' ? query.trim() : '';
    if (!cleanQuery) {
      res.status(400).json({ error: 'Search query or URL is required.' });
      return;
    }

    const ai = getGeminiClient();
    const isUrlMode = mode === 'url' && /^https?:\/\//i.test(cleanQuery);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: isUrlMode
        ? `Summarize the key information, sections, and useful details from this webpage in clear, concise paragraphs: ${cleanQuery}`
        : `Provide a clear, accurate, concise web search overview (3-5 short paragraphs or key points) for: ${cleanQuery}`,
      system_instruction:
        'You are the in-app browser reader inside JARVIS AI Preview Chrome. Present factual, scannable plain text with no raw HTML or markdown asterisks.',
      generation_config: { thinking_level: 'minimal' },
      tools: isUrlMode ? [{ type: 'url_context' }] : [{ type: 'google_search' }],
      store: false,
    });

    const sources: Array<{ url: string; title?: string }> = [];
    const seen = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (
                ann.type === 'url_citation' &&
                ann.url &&
                /^https?:\/\//i.test(ann.url) &&
                !seen.has(ann.url)
              ) {
                seen.add(ann.url);
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    res.json({
      query: cleanQuery,
      summary: interaction.output_text?.trim() || 'No content returned for this query.',
      sources: sources.slice(0, 8),
    });
  } catch (err) {
    const { status, message } = getFriendlyError(err);
    res.status(status).json({ error: message });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'jarvis-ai' });
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JARVIS AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start JARVIS AI server:', err);
  process.exit(1);
});
