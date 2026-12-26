import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini clients (API key injected via environment)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for Gemini 3.8 TTS
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const LIA_SYSTEM_INSTRUCTION = `Eres LÍA, la asistente inteligente oficial de ALIAN ULTRA, especializada en configuración legítima, ergonomía táctil, entrenamiento de precisión y personalización para jugadores de Free Fire en Android.

Reglas estrictas de comportamiento:
1. Responde siempre en español claro, directo, profesional y natural (sin relleno ni exageraciones).
2. Honestidad técnica obligatoria:
   - NUNCA prometas hacks, aimbot, regedit milagroso, archivos que modifiquen Free Fire, inyección de código ni resultados imposibles (como "100% tiros a la cabeza garantizados").
   - Explica con transparencia cuando Android o los navegadores restringen el acceso directo a la sensibilidad interna de Free Fire sin root ni APIs privadas, y enfoca tu ayuda en: sensibilidad oficial dentro del juego, velocidad del puntero / ancho mínimo (DPI) legítimo del sistema Android, tamaño y posición del botón de disparo, técnica de arrastre ("levantar mira") y consistencia muscular.
3. Si el usuario incluye sus valores actuales de Sensibilidad X/Y, perfil o métricas de velocidad de arrastre táctil medidas en el calibrador, úsalos para dar recomendaciones concretas y explicables.
4. Mantén las respuestas concisas (2 a 5 frases o viñetas breves), pensadas para leerse rápido en móvil y también poder escucharse por voz. No uses tablas ni sintaxis de código compleja a menos que el usuario la pida.
5. Si el usuario pide la presentación oficial de ALIAN ULTRA, incluye exactamente: "Esta es ALIAN ULTRA, una herramienta creada para llevar la personalización y la experiencia de Free Fire a otro nivel. Nunca antes visto. Gracias a Alian Ultra, fue posible."`;

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Real health / latency endpoint used by top bar ping badge
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    timestamp: Date.now(),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// LIA Chat endpoint (Gemini Helium via Interactions API)
app.post('/api/lia/chat', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'La clave GEMINI_API_KEY no está configurada en el servidor. Configúrala en Settings > Secrets.',
      });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history: ChatHistoryItem[] = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    const context = req.body?.context && typeof req.body.context === 'object' ? req.body.context : null;

    if (!message) {
      res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
      return;
    }

    const contextBlock = context
      ? `\n\n[Contexto actual del usuario en ALIAN ULTRA: perfil=${context.profile ?? 'Normal'}, zona=${context.side ?? 'Todos'}, X=${context.sensX ?? 1.0}, Y=${context.sensY ?? 1.0}, DPI_objetivo=${context.dpi ?? 'predeterminado'}, velocidad_arrastre=${context.dragVelocity ?? 'no medida'}]`
      : '';

    const inputSteps = [
      ...history
        .filter((h) => h && typeof h.text === 'string' && h.text.trim())
        .map((h) =>
          h.role === 'user'
            ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: h.text.slice(0, 1200) }] }
            : { type: 'model_output' as const, content: [{ type: 'text' as const, text: h.text.slice(0, 1200) }] },
        ),
      {
        type: 'user_input' as const,
        content: [{ type: 'text' as const, text: `${message.slice(0, 1200)}${contextBlock}` }],
      },
    ];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputSteps,
      system_instruction: LIA_SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'LÍA no devolvió respuesta de texto en esta ocasión.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Error al consultar el servicio de IA.';
    console.error('[LIA chat error]', errMsg);
    res.status(500).json({ error: 'No fue posible conectar con LÍA en este momento. Inténtalo de nuevo.' });
  }
});

// LIA Spanish Voice TTS endpoint (Gemini 3.8 Flash Lite TTS on v1beta)
app.post('/api/lia/tts', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'TTS de servidor no disponible sin GEMINI_API_KEY.' });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Texto vacío para síntesis de voz.' });
      return;
    }

    // Strip basic markdown characters so speech sounds crisp
    const cleanText = rawText
      .replace(/[*_`#>~]+/g, '')
      .replace(/\s+/g, ' ')
      .slice(0, 600);

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Voz femenina clara, segura, cálida y futurista en español neutro, ritmo natural.',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'es-ES',
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'El servicio de voz no devolvió audio.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Error TTS';
    console.error('[LIA TTS error]', errMsg);
    res.status(500).json({ error: 'Síntesis de voz del servidor no disponible.' });
  }
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALIAN ULTRA server listening on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start ALIAN ULTRA server:', err);
  process.exit(1);
});
