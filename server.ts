import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  ANALYSIS_JSON_SCHEMA,
  PEOPLELENS_SYSTEM_INSTRUCTION,
  buildUserPrompt,
  isValidScenario,
  normalizeAnalysisResult,
  validateAnalysisInput,
} from './src/utils/peopleLens.ts';
import { formatHistoricalPromptBlock } from './src/utils/archive.ts';
import type { HistoricalContext } from './src/types/peopleLens.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const status = (err as { status?: number }).status;
  return status === 500 || status === 502 || status === 503 || status === 504;
}

function mapGeminiError(err: unknown): { status: number; code: string; message: string } {
  const rawStatus =
    err && typeof err === 'object' && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 502;
  const rawMessage =
    err && typeof err === 'object' && typeof (err as { message?: unknown }).message === 'string'
      ? (err as { message: string }).message
      : '';

  if (
    rawStatus === 400 ||
    rawStatus === 401 ||
    rawStatus === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)
  ) {
    return {
      status: rawStatus === 400 ? 400 : 403,
      code: 'API_KEY_INVALID',
      message:
        'La chiave API Gemini non è valida o non ha i permessi richiesti. Verifica la chiave in Settings > Secrets.',
    };
  }

  if (rawStatus === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message:
        'Quota Gemini temporaneamente esaurita. Riprova tra qualche istante oppure verifica il piano della chiave in Settings > Secrets.',
    };
  }

  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502,
    code: 'UPSTREAM_ERROR',
    message:
      'Non è stato possibile completare l’analisi con il servizio AI in questo momento. Riprova tra pochi secondi.',
  };
}

async function runAnalysisWithRetry(ai: GoogleGenAI, prompt: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: PEOPLELENS_SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_JSON_SCHEMA as unknown as Record<string, unknown>,
        },
      });
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/analyze', async (req, res) => {
    const validation = validateAnalysisInput({
      scenario: req.body?.scenario,
      roleContext: req.body?.roleContext,
      whatHappened: req.body?.whatHappened,
      desiredImprovement: req.body?.desiredImprovement,
      currentMethod: req.body?.currentMethod,
    });

    if (!validation.valid) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Controlla i campi obbligatori prima di avviare l’analisi.',
        errors: validation.errors,
      });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error:
          'Chiave API Gemini non configurata. Imposta GEMINI_API_KEY in Settings > Secrets per generare nuove analisi.',
      });
      return;
    }

    try {
      const rawHistory = req.body?.historicalContext;
      let historyBlock = '';
      if (rawHistory && typeof rawHistory === 'object') {
        const h = rawHistory as Record<string, unknown>;
        const personName = typeof h.personName === 'string' ? h.personName.trim().slice(0, 120) : '';
        if (personName) {
          const ctx: HistoricalContext = { personName };
          if (typeof h.personRole === 'string' && h.personRole.trim()) {
            ctx.personRole = h.personRole.trim().slice(0, 120);
          }
          if (typeof h.personTeam === 'string' && h.personTeam.trim()) {
            ctx.personTeam = h.personTeam.trim().slice(0, 120);
          }
          if (typeof h.personNotes === 'string' && h.personNotes.trim()) {
            ctx.personNotes = h.personNotes.trim().slice(0, 2000);
          }
          if (typeof h.lastAnalysisScenario === 'string' && isValidScenario(h.lastAnalysisScenario)) {
            ctx.lastAnalysisScenario = h.lastAnalysisScenario;
          }
          if (typeof h.lastAnalysisSummary === 'string' && h.lastAnalysisSummary.trim()) {
            ctx.lastAnalysisSummary = h.lastAnalysisSummary.trim().slice(0, 1800);
          }
          if (typeof h.lastOutcomeNote === 'string' && h.lastOutcomeNote.trim()) {
            ctx.lastOutcomeNote = h.lastOutcomeNote.trim().slice(0, 800);
          }
          historyBlock = formatHistoricalPromptBlock(ctx);
        }
      }

      const prompt = buildUserPrompt(validation.sanitized, historyBlock);
      const interaction = await runAnalysisWithRetry(ai, prompt);
      const rawText = interaction.output_text?.trim();

      if (!rawText) {
        res.status(502).json({
          code: 'EMPTY_RESPONSE',
          error: 'Il modello ha restituito una risposta vuota. Riprova a inviare la richiesta.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          code: 'PARSE_ERROR',
          error: 'Il formato della risposta non è leggibile. Riprova a rigenerare l’analisi.',
        });
        return;
      }

      const analysis = normalizeAnalysisResult(parsed);
      res.json({ analysis });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({
        code: mapped.code,
        error: mapped.message,
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // HMR is disabled in this environment; Vite 8's default /@vite/client still attempts
    // a WebSocket connection on port 24678 which fails behind the preview proxy.
    // Serve a minimal compatible client stub that preserves CSS style injection with no WebSocket.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url) return url;
  return url.includes('?') ? url + '&' + queryToInject : url + '?' + queryToInject;
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PeopleWork server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PeopleWork server:', err);
  process.exit(1);
});
