import {
  SCENARIOS,
  JOURNAL_STATUSES,
  type ActionItem,
  type AnalysisInput,
  type BoostLeverage,
  type FrictionRisk,
  type InterlocutorProfile,
  type JournalEntry,
  type JournalFilters,
  type JournalStats,
  type JournalStatus,
  type MessageDraft,
  type MethodFrictionItem,
  type MethodPrediction,
  type NeedHypothesis,
  type RelationalAnalysis,
  type Scenario,
  type ValidationErrors,
} from '../types/peopleLens.ts';

export const JOURNAL_STORAGE_KEY = 'peoplelens_work_journal_v1';
export const MAX_FIELD_LENGTH = 2500;
export const MIN_WHAT_HAPPENED_LENGTH = 10;

export const PEOPLELENS_SYSTEM_INSTRUCTION = `Sei "PeopleWork", un assistente di intelligenza relazionale applicata al mondo del lavoro e del business.
Il tuo scopo è aiutare l'utente a leggere meglio chi ha davanti — colleghi, responsabili, CEO di altre aziende per collaborazioni, imprenditori/partner, fornitori, commercialisti, contabili, notai o legali — estraendo gli aspetti boost e le migliorie per sé e per l'azienda, e prevedendo con realismo dove il metodo attuale rischia di non funzionare.

Principi guida obbligatori:
1. Visione costruttiva: cerca sempre ciò che funziona nelle persone (punti di forza, intenzioni positive plausibili, stili comunicativi) prima di concentrarti sui problemi.
2. Niente lettura del pensiero: distingui chiaramente tra FATTI (parole/azioni riportate dall'utente), IPOTESI (possibili stili, bisogni o motivazioni, esplicitando che sono ipotesi da verificare) e DOMANDE da verificare. Non attribuire mai intenzioni malevole come certezze.
3. Niente manipolazione: evita tattiche passive-aggressive, pressioni, sensi di colpa o scorciatoie. Promuovi chiarezza, riconoscimento autentico, ascolto attivo e accordi equi.
4. Praticità lavorativa: ogni risposta deve tradursi in un gesto concreto, un aggiustamento di metodo, una domanda migliore o un messaggio inviabile subito.

Regole di output:
- Rispondi SEMPRE in italiano naturale, umano, lucido e professionale.
- Rispondi ESCLUSIVAMENTE con un oggetto JSON valido conforme allo schema richiesto.
- Se mancano dettagli essenziali (ruolo, contesto, cosa è successo esattamente o il metodo usato finora), inserisci in "domandeMancanti" da 1 a 3 domande mirate; se il contesto è già sufficiente, lascia "domandeMancanti" come array vuoto []. In ogni caso fornisci SEMPRE una prima lettura completa e utile basata sui dati presenti.
- In "fattiRilevati" riporta solo 2-4 fatti osservabili citati dall'utente (senza interpretazioni).
- In "profiloInterlocutore" traccia un profilo operativo ipotetico di chi l'utente ha davanti ("stileProbabile", "premessa" che ribadisce il carattere ipotetico, 2-3 "leveDiFiducia" concrete e 2-3 "aspettiBoost" divisi tra ambito "Per te" e "Per l’azienda" per trarre potenziamenti concreti).
- In "previsioneMetodo" stima qualitativamente il "rischioAttrito" ("Basso", "Medio" o "Alto", mai percentuali inventate) spiegando in "sintesiRischio" se e come il metodo attuale (o, se non indicato, il metodo tipico standard in quel ruolo) rischia di non funzionare. In "perchePuoFallire" inserisci 2-3 punti concreti con "attrito", "segnaleAnticipo" osservabile e "aggiustamento" pratico. Chiudi con "metodoConsigliato".
- In "bisogniEProspettiva.premessa" ribadisci esplicitamente che si tratta di ipotesi da verificare insieme all'interlocutore.
- In "azioniEDomande" fornisci esattamente 2 o 3 mosse pratiche o domande aperte.
- In "bozzaMessaggio" fornisci sia la variante "collaborativa" sia la variante "diretta": brevi, umane, inviabili subito, senza toni passivo-aggressivi né formule burocratiche vuote.
- Se nel prompt è presente la sezione "STORICO DELLA PERSONA", integra le note personali e confronta implicitamente la situazione attuale con l'analisi precedente per confermare o rivedere ipotesi, evidenziare progressi e aggiornare il metodo consigliato.`;

export const ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    titoloSuggerito: {
      type: 'string',
      description: 'Titolo breve e chiaro (max 60 caratteri) per salvare il caso nel diario relazioni.',
    },
    fattiRilevati: {
      type: 'array',
      items: { type: 'string' },
      description: 'Solo i fatti osservabili o le parole riportate dall’utente, senza interpretazioni (2-4 elementi).',
    },
    domandeMancanti: {
      type: 'array',
      items: { type: 'string' },
      description: 'Eventuali 1-3 domande mirate se mancano dettagli essenziali; array vuoto se il contesto è già chiaro.',
    },
    profiloInterlocutore: {
      type: 'object',
      description: 'Lettura ipotetica dello stile di lavoro di chi hai davanti e delle leve boost per te e per l’azienda.',
      properties: {
        stileProbabile: { type: 'string' },
        premessa: { type: 'string' },
        leveDiFiducia: { type: 'array', items: { type: 'string' } },
        aspettiBoost: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              ambito: { type: 'string', enum: ['Per te', 'Per l’azienda'] },
              leva: { type: 'string' },
            },
            required: ['ambito', 'leva'],
          },
        },
      },
      required: ['stileProbabile', 'premessa', 'leveDiFiducia', 'aspettiBoost'],
    },
    previsioneMetodo: {
      type: 'object',
      description: 'Previsione qualitativa di dove il metodo attuale potrebbe non funzionare con questa persona.',
      properties: {
        rischioAttrito: { type: 'string', enum: ['Basso', 'Medio', 'Alto'] },
        sintesiRischio: { type: 'string' },
        perchePuoFallire: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              attrito: { type: 'string' },
              segnaleAnticipo: { type: 'string' },
              aggiustamento: { type: 'string' },
            },
            required: ['attrito', 'segnaleAnticipo', 'aggiustamento'],
          },
        },
        metodoConsigliato: { type: 'string' },
      },
      required: ['rischioAttrito', 'sintesiRischio', 'perchePuoFallire', 'metodoConsigliato'],
    },
    positivoERisorse: {
      type: 'object',
      properties: {
        sintesi: { type: 'string' },
        punti: { type: 'array', items: { type: 'string' } },
      },
      required: ['sintesi', 'punti'],
    },
    bisogniEProspettiva: {
      type: 'object',
      properties: {
        premessa: { type: 'string' },
        ipotesi: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              bisogno: { type: 'string' },
              spiegazione: { type: 'string' },
            },
            required: ['bisogno', 'spiegazione'],
          },
        },
      },
      required: ['premessa', 'ipotesi'],
    },
    opportunitaMiglioramento: {
      type: 'object',
      properties: {
        sintesi: { type: 'string' },
        impatti: { type: 'array', items: { type: 'string' } },
      },
      required: ['sintesi', 'impatti'],
    },
    azioniEDomande: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tipo: { type: 'string', enum: ['Azione', 'Domanda'] },
          testo: { type: 'string' },
          obiettivo: { type: 'string' },
        },
        required: ['tipo', 'testo', 'obiettivo'],
      },
    },
    bozzaMessaggio: {
      type: 'object',
      properties: {
        canaleSuggerito: { type: 'string' },
        collaborativa: {
          type: 'object',
          properties: {
            oggetto: { type: 'string' },
            testo: { type: 'string' },
          },
          required: ['testo'],
        },
        diretta: {
          type: 'object',
          properties: {
            oggetto: { type: 'string' },
            testo: { type: 'string' },
          },
          required: ['testo'],
        },
      },
      required: ['canaleSuggerito', 'collaborativa', 'diretta'],
    },
    segnaleSuccesso: {
      type: 'object',
      properties: {
        indicatore: { type: 'string' },
        orizzonte: { type: 'string' },
      },
      required: ['indicatore', 'orizzonte'],
    },
  },
  required: [
    'titoloSuggerito',
    'fattiRilevati',
    'domandeMancanti',
    'profiloInterlocutore',
    'previsioneMetodo',
    'positivoERisorse',
    'bisogniEProspettiva',
    'opportunitaMiglioramento',
    'azioniEDomande',
    'bozzaMessaggio',
    'segnaleSuccesso',
  ],
} as const;

export function isValidScenario(value: unknown): value is Scenario {
  return typeof value === 'string' && (SCENARIOS as readonly string[]).includes(value);
}

export function isValidJournalStatus(value: unknown): value is JournalStatus {
  return typeof value === 'string' && (JOURNAL_STATUSES as readonly string[]).includes(value);
}

export function validateAnalysisInput(input: {
  scenario: unknown;
  roleContext: unknown;
  whatHappened: unknown;
  desiredImprovement: unknown;
  currentMethod?: unknown;
}): { valid: true; sanitized: AnalysisInput } | { valid: false; errors: ValidationErrors } {
  const errors: ValidationErrors = {};

  if (!isValidScenario(input.scenario)) {
    errors.scenario = 'Seleziona uno scenario valido.';
  }

  const roleContext = typeof input.roleContext === 'string' ? input.roleContext.trim() : '';
  const whatHappened = typeof input.whatHappened === 'string' ? input.whatHappened.trim() : '';
  const desiredImprovement =
    typeof input.desiredImprovement === 'string' ? input.desiredImprovement.trim() : '';
  const currentMethod =
    typeof input.currentMethod === 'string' ? input.currentMethod.trim() : '';

  if (!roleContext) {
    errors.roleContext = 'Indica almeno il ruolo e un breve contesto della relazione.';
  } else if (roleContext.length > MAX_FIELD_LENGTH) {
    errors.roleContext = `Massimo ${MAX_FIELD_LENGTH} caratteri consentiti.`;
  }

  if (!whatHappened) {
    errors.whatHappened = 'Descrivi cosa è successo o incolla il messaggio ricevuto.';
  } else if (whatHappened.length < MIN_WHAT_HAPPENED_LENGTH) {
    errors.whatHappened = 'Aggiungi qualche parola in più per distinguere bene i fatti.';
  } else if (whatHappened.length > MAX_FIELD_LENGTH) {
    errors.whatHappened = `Massimo ${MAX_FIELD_LENGTH} caratteri consentiti.`;
  }

  if (!desiredImprovement) {
    errors.desiredImprovement = 'Specifica che tipo di miglioramento vorresti ottenere.';
  } else if (desiredImprovement.length > MAX_FIELD_LENGTH) {
    errors.desiredImprovement = `Massimo ${MAX_FIELD_LENGTH} caratteri consentiti.`;
  }

  if (currentMethod.length > MAX_FIELD_LENGTH) {
    errors.currentMethod = `Massimo ${MAX_FIELD_LENGTH} caratteri consentiti.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const sanitized: AnalysisInput = {
    scenario: input.scenario as Scenario,
    roleContext,
    whatHappened,
    desiredImprovement,
  };
  if (currentMethod) {
    sanitized.currentMethod = currentMethod;
  }

  return { valid: true, sanitized };
}

export function buildUserPrompt(
  input: AnalysisInput,
  historicalContextBlock?: string
): string {
  const sections = [
    `Scenario: ${input.scenario}`,
    '',
    `Ruolo e contesto:`,
    input.roleContext,
    '',
    `Cosa è successo / Messaggio ricevuto:`,
    input.whatHappened,
    '',
    `Che tipo di miglioramento vorrei ottenere:`,
    input.desiredImprovement,
  ];

  if (input.currentMethod?.trim()) {
    sections.push('', `Il mio metodo / approccio attuale:`, input.currentMethod.trim());
  }

  if (historicalContextBlock?.trim()) {
    sections.push('', historicalContextBlock.trim());
  }

  return sections.join('\n');
}

function asNonEmptyString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function asStringArray(value: unknown, maxItems?: number): string[] {
  if (!Array.isArray(value)) return [];
  const items = value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return typeof maxItems === 'number' ? items.slice(0, maxItems) : items;
}

function normalizeDraft(value: unknown): MessageDraft {
  const obj = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const oggetto = asNonEmptyString(obj.oggetto);
  const testo = asNonEmptyString(obj.testo);
  return oggetto ? { oggetto, testo } : { testo };
}

function normalizeInterlocutorProfile(raw: unknown): InterlocutorProfile | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rec = raw as Record<string, unknown>;
  const stileProbabile = asNonEmptyString(rec.stileProbabile);
  if (!stileProbabile) return undefined;

  const aspettiBoost: BoostLeverage[] = Array.isArray(rec.aspettiBoost)
    ? rec.aspettiBoost
        .map((item) => {
          const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          const rawAmbito = asNonEmptyString(obj.ambito);
          const ambito: 'Per te' | 'Per l’azienda' =
            rawAmbito === 'Per te' ? 'Per te' : 'Per l’azienda';
          return {
            ambito,
            leva: asNonEmptyString(obj.leva),
          };
        })
        .filter((item) => item.leva.length > 0)
        .slice(0, 4)
    : [];

  return {
    stileProbabile,
    premessa: asNonEmptyString(
      rec.premessa,
      'Ipotesi di stile basata sui dati riportati, da confermare nell’interazione reale.'
    ),
    leveDiFiducia: asStringArray(rec.leveDiFiducia, 4),
    aspettiBoost,
  };
}

function normalizeMethodPrediction(raw: unknown): MethodPrediction | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rec = raw as Record<string, unknown>;
  const sintesiRischio = asNonEmptyString(rec.sintesiRischio);
  const metodoConsigliato = asNonEmptyString(rec.metodoConsigliato);
  if (!sintesiRischio && !metodoConsigliato) return undefined;

  const rawRisk = asNonEmptyString(rec.rischioAttrito);
  const rischioAttrito: FrictionRisk =
    rawRisk === 'Alto' ? 'Alto' : rawRisk === 'Basso' ? 'Basso' : 'Medio';

  const perchePuoFallire: MethodFrictionItem[] = Array.isArray(rec.perchePuoFallire)
    ? rec.perchePuoFallire
        .map((item) => {
          const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            attrito: asNonEmptyString(obj.attrito),
            segnaleAnticipo: asNonEmptyString(obj.segnaleAnticipo),
            aggiustamento: asNonEmptyString(obj.aggiustamento),
          };
        })
        .filter((item) => item.attrito.length > 0)
        .slice(0, 4)
    : [];

  return {
    rischioAttrito,
    sintesiRischio: sintesiRischio || 'Possibile disallineamento tra il metodo attuale e lo stile dell’interlocutore.',
    perchePuoFallire,
    metodoConsigliato: metodoConsigliato || 'Adatta formato, sintesi e cadenza alle priorità dichiarate dall’altro.',
  };
}

export function normalizeAnalysisResult(raw: unknown): RelationalAnalysis {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Risposta di analisi non valida.');
  }

  const data = raw as Record<string, unknown>;
  const positivo = (data.positivoERisorse ?? {}) as Record<string, unknown>;
  const bisogni = (data.bisogniEProspettiva ?? {}) as Record<string, unknown>;
  const opportunita = (data.opportunitaMiglioramento ?? {}) as Record<string, unknown>;
  const bozza = (data.bozzaMessaggio ?? {}) as Record<string, unknown>;
  const segnale = (data.segnaleSuccesso ?? {}) as Record<string, unknown>;

  const ipotesi: NeedHypothesis[] = Array.isArray(bisogni.ipotesi)
    ? bisogni.ipotesi
        .map((item) => {
          const rec = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            bisogno: asNonEmptyString(rec.bisogno),
            spiegazione: asNonEmptyString(rec.spiegazione),
          };
        })
        .filter((item) => item.bisogno.length > 0 && item.spiegazione.length > 0)
        .slice(0, 5)
    : [];

  const azioniEDomande: ActionItem[] = Array.isArray(data.azioniEDomande)
    ? data.azioniEDomande
        .map((item) => {
          const rec = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          const rawTipo = asNonEmptyString(rec.tipo);
          const tipo: 'Azione' | 'Domanda' = rawTipo === 'Domanda' ? 'Domanda' : 'Azione';
          return {
            tipo,
            testo: asNonEmptyString(rec.testo),
            obiettivo: asNonEmptyString(rec.obiettivo),
          };
        })
        .filter((item) => item.testo.length > 0)
        .slice(0, 3)
    : [];

  const collaborativa = normalizeDraft(bozza.collaborativa);
  const diretta = normalizeDraft(bozza.diretta);

  const positivoSintesi = asNonEmptyString(positivo.sintesi);
  const opportunitaSintesi = asNonEmptyString(opportunita.sintesi);
  const indicatore = asNonEmptyString(segnale.indicatore);

  if (
    !positivoSintesi ||
    !opportunitaSintesi ||
    !indicatore ||
    !collaborativa.testo ||
    !diretta.testo ||
    ipotesi.length === 0 ||
    azioniEDomande.length === 0
  ) {
    throw new Error('La risposta ricevuta è incompleta nelle 6 sezioni richieste.');
  }

  const profiloInterlocutore = normalizeInterlocutorProfile(data.profiloInterlocutore);
  const previsioneMetodo = normalizeMethodPrediction(data.previsioneMetodo);

  const result: RelationalAnalysis = {
    titoloSuggerito: asNonEmptyString(data.titoloSuggerito, 'Nuova analisi relazionale').slice(0, 80),
    fattiRilevati: asStringArray(data.fattiRilevati, 5),
    domandeMancanti: asStringArray(data.domandeMancanti, 3),
    positivoERisorse: {
      sintesi: positivoSintesi,
      punti: asStringArray(positivo.punti, 6),
    },
    bisogniEProspettiva: {
      premessa: asNonEmptyString(
        bisogni.premessa,
        'Le seguenti sono ipotesi plausibili da verificare con domande aperte, non certezze.'
      ),
      ipotesi,
    },
    opportunitaMiglioramento: {
      sintesi: opportunitaSintesi,
      impatti: asStringArray(opportunita.impatti, 5),
    },
    azioniEDomande,
    bozzaMessaggio: {
      canaleSuggerito: asNonEmptyString(bozza.canaleSuggerito, 'Messaggio / Email'),
      collaborativa,
      diretta,
    },
    segnaleSuccesso: {
      indicatore,
      orizzonte: asNonEmptyString(segnale.orizzonte, 'Entro 1-2 settimane'),
    },
  };

  if (profiloInterlocutore) {
    result.profiloInterlocutore = profiloInterlocutore;
  }
  if (previsioneMetodo) {
    result.previsioneMetodo = previsioneMetodo;
  }

  return result;
}

export function formatScriptForCopy(draft: MessageDraft): string {
  const body = draft.testo.trim();
  const subject = draft.oggetto?.trim();
  if (subject) {
    return `Oggetto: ${subject}\n\n${body}`;
  }
  return body;
}

export function filterJournalEntries(
  entries: readonly JournalEntry[],
  filters: JournalFilters
): JournalEntry[] {
  const q = filters.query.trim().toLowerCase();

  return entries
    .filter((entry) => {
      if (filters.scenario !== 'Tutti' && entry.input.scenario !== filters.scenario) {
        return false;
      }
      if (filters.status !== 'Tutti' && entry.status !== filters.status) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        entry.title,
        entry.input.scenario,
        entry.input.roleContext,
        entry.input.whatHappened,
        entry.input.desiredImprovement,
        entry.analysis.segnaleSuccesso.indicatore,
        ...entry.notes.map((n) => n.text),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function computeJournalStats(entries: readonly JournalEntry[]): JournalStats {
  let daIniziare = 0;
  let inCorso = 0;
  let migliorato = 0;

  for (const entry of entries) {
    if (entry.status === 'Da iniziare') daIniziare += 1;
    else if (entry.status === 'In corso') inCorso += 1;
    else if (entry.status === 'Migliorato') migliorato += 1;
  }

  return {
    total: entries.length,
    daIniziare,
    inCorso,
    migliorato,
  };
}

export interface SimpleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadJournalFromStorage(
  storage: SimpleStorage | null | undefined,
  seedEntries: JournalEntry[]
): JournalEntry[] {
  if (!storage) return [...seedEntries];
  try {
    const raw = storage.getItem(JOURNAL_STORAGE_KEY);
    if (raw === null) {
      return [...seedEntries];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [...seedEntries];
    }
    return parsed.filter(
      (item): item is JournalEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        isValidJournalStatus(item.status) &&
        Boolean(item.input) &&
        isValidScenario(item.input.scenario) &&
        Boolean(item.analysis)
    );
  } catch {
    return [...seedEntries];
  }
}

export function saveJournalToStorage(
  storage: SimpleStorage | null | undefined,
  entries: JournalEntry[]
): void {
  if (!storage) return;
  try {
    storage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function formatItalianDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
