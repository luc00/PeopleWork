import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JOURNAL_STORAGE_KEY,
  buildUserPrompt,
  computeJournalStats,
  filterJournalEntries,
  formatScriptForCopy,
  loadJournalFromStorage,
  normalizeAnalysisResult,
  saveJournalToStorage,
  validateAnalysisInput,
  type SimpleStorage,
} from './peopleLens';
import type { JournalEntry, RelationalAnalysis } from '../types/peopleLens';

const VALID_RAW_ANALYSIS: RelationalAnalysis = {
  titoloSuggerito: 'Allineamento priorità con Marco',
  fattiRilevati: ['In review ha detto che le modifiche UI non sono prioritarie.'],
  domandeMancanti: ['Avete già concordato i criteri di priorità dello sprint?', 'Q2', 'Q3', 'Q4'],
  positivoERisorse: {
    sintesi: 'Entrambi tenete alla stabilità del rilascio.',
    punti: ['Attenzione tecnica di Marco', 'Impegno sulla qualità utente'],
  },
  bisogniEProspettiva: {
    premessa: 'Sono ipotesi da verificare, non certezze.',
    ipotesi: [
      {
        bisogno: 'Riduzione del rischio',
        spiegazione: 'Potrebbe voler evitare regressioni a ridosso del rilascio.',
      },
    ],
  },
  opportunitaMiglioramento: {
    sintesi: 'Definire criteri condivisi evita frizioni future.',
    impatti: ['Meno rilavorazioni', 'Review più brevi'],
  },
  azioniEDomande: [
    {
      tipo: 'Domanda',
      testo: 'Quali rischi principali vedi nell’inserire questo fix ora?',
      obiettivo: 'Far emergere i vincoli tecnici reali.',
    },
    {
      tipo: 'Azione',
      testo: 'Proporre una call di 15 minuti per dividere il lavoro in due tranche.',
      obiettivo: 'Trovare un compromesso equo.',
    },
  ],
  bozzaMessaggio: {
    canaleSuggerito: 'Slack / Teams',
    collaborativa: {
      oggetto: 'Priorità UI sprint',
      testo: 'Ciao Marco, grazie per la franchezza in review. Ci sentiamo 15 minuti?',
    },
    diretta: {
      testo: 'Ciao Marco, allineiamoci oggi 15 minuti su cosa entra in questo sprint.',
    },
  },
  segnaleSuccesso: {
    indicatore: 'Criteri di priorità condivisi e calendario chiaro per entrambe le tranche.',
    orizzonte: 'Entro la fine dello sprint',
  },
};

function createMemoryStorage(initial: Record<string, string> = {}): SimpleStorage {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

test('validateAnalysisInput rejects empty or invalid fields', () => {
  const result = validateAnalysisInput({
    scenario: 'Sconosciuto',
    roleContext: '   ',
    whatHappened: 'breve',
    desiredImprovement: '',
  });
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.ok(result.errors.scenario);
    assert.ok(result.errors.roleContext);
    assert.ok(result.errors.whatHappened);
    assert.ok(result.errors.desiredImprovement);
  }
});

test('validateAnalysisInput accepts new stakeholder scenarios and optional currentMethod', () => {
  const ceoResult = validateAnalysisInput({
    scenario: 'CEO / Partnership',
    roleContext: 'Fondatore di una SaaS B2B in dialogo con il CEO di un partner.',
    whatHappened: 'Dopo la prima call ha chiesto un executive summary di una pagina.',
    desiredImprovement: 'Avviare una partnership pilota entro 30 giorni.',
    currentMethod: '  Invio deck da 25 slide prima delle riunioni.  ',
  });
  assert.equal(ceoResult.valid, true);
  if (ceoResult.valid) {
    assert.equal(ceoResult.sanitized.currentMethod, 'Invio deck da 25 slide prima delle riunioni.');
    const prompt = buildUserPrompt(ceoResult.sanitized);
    assert.match(prompt, /Il mio metodo \/ approccio attuale:/);
    assert.match(prompt, /deck da 25 slide/);
  }

  for (const scenario of ['Business / Partner', 'Commercialista / Contabile', 'Notaio / Legale']) {
    const res = validateAnalysisInput({
      scenario,
      roleContext: 'Contesto professionale',
      whatHappened: 'Scambio di email formale per la chiusura pratica.',
      desiredImprovement: 'Velocizzare i passaggi senza errori.',
    });
    assert.equal(res.valid, true);
  }
});

test('normalizeAnalysisResult handles profile, method prediction, and legacy entries', () => {
  const legacy = normalizeAnalysisResult(VALID_RAW_ANALYSIS);
  assert.equal(legacy.domandeMancanti.length, 3);
  assert.equal(legacy.profiloInterlocutore, undefined);
  assert.equal(legacy.previsioneMetodo, undefined);

  const enriched = normalizeAnalysisResult({
    ...VALID_RAW_ANALYSIS,
    profiloInterlocutore: {
      stileProbabile: 'Decisionista sintetico',
      premessa: 'Ipotesi di lavoro da verificare.',
      leveDiFiducia: ['Dati verificabili', 'Tempi certi'],
      aspettiBoost: [
        { ambito: 'Per te', leva: 'Sintesi esecutiva più incisiva' },
        { ambito: 'Per l’azienda', leva: 'Partnership ad alto margine' },
      ],
    },
    previsioneMetodo: {
      rischioAttrito: 'Alto',
      sintesiRischio: 'Il deck lungo rallenta la decisione.',
      perchePuoFallire: [
        {
          attrito: 'Troppe slide introduttive',
          segnaleAnticipo: 'Risposte brevi che chiedono i numeri chiave',
          aggiustamento: 'Invia un riepilogo di 1 pagina',
        },
      ],
      metodoConsigliato: 'Apri con obiettivo, numeri e prossimo passo.',
    },
  });

  assert.equal(enriched.profiloInterlocutore?.stileProbabile, 'Decisionista sintetico');
  assert.equal(enriched.profiloInterlocutore?.aspettiBoost.length, 2);
  assert.equal(enriched.previsioneMetodo?.rischioAttrito, 'Alto');
  assert.equal(enriched.previsioneMetodo?.perchePuoFallire.length, 1);

  assert.throws(() => normalizeAnalysisResult({ titoloSuggerito: 'solo titolo' }));
});

test('formatScriptForCopy includes subject line only when present', () => {
  assert.equal(
    formatScriptForCopy({ oggetto: 'Aggiornamento', testo: 'Ciao team!' }),
    'Oggetto: Aggiornamento\n\nCiao team!'
  );
  assert.equal(formatScriptForCopy({ testo: 'Ciao Marco!' }), 'Ciao Marco!');
});

test('filterJournalEntries and computeJournalStats work accurately', () => {
  const baseEntry = (overrides: Partial<JournalEntry>): JournalEntry => ({
    id: '1',
    title: 'Caso uno',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    status: 'Da iniziare',
    input: {
      scenario: 'Collega/Team',
      roleContext: 'Marco tech lead',
      whatHappened: 'Discussione in review',
      desiredImprovement: 'Allineamento',
    },
    analysis: VALID_RAW_ANALYSIS,
    notes: [],
    ...overrides,
  });

  const entries: JournalEntry[] = [
    baseEntry({ id: 'a', title: 'Marco review', status: 'In corso', updatedAt: '2026-12-05T10:00:00.000Z' }),
    baseEntry({
      id: 'b',
      title: 'Elena cliente',
      status: 'Migliorato',
      updatedAt: '2026-12-10T10:00:00.000Z',
      input: {
        scenario: 'Cliente/Fornitore',
        roleContext: 'Elena PM cliente',
        whatHappened: 'Richiesta extra fuori scope',
        desiredImprovement: 'Perimetro chiaro',
      },
    }),
    baseEntry({ id: 'c', title: 'Luca capo', status: 'Da iniziare', updatedAt: '2026-12-02T10:00:00.000Z' }),
  ];

  const stats = computeJournalStats(entries);
  assert.deepEqual(stats, { total: 3, daIniziare: 1, inCorso: 1, migliorato: 1 });

  const byStatus = filterJournalEntries(entries, { query: '', scenario: 'Tutti', status: 'Migliorato' });
  assert.deepEqual(
    byStatus.map((e) => e.id),
    ['b']
  );

  const byQuery = filterJournalEntries(entries, { query: 'SCOPE', scenario: 'Tutti', status: 'Tutti' });
  assert.deepEqual(
    byQuery.map((e) => e.id),
    ['b']
  );

  const sorted = filterJournalEntries(entries, { query: '', scenario: 'Tutti', status: 'Tutti' });
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['b', 'a', 'c']
  );
});

test('loadJournalFromStorage seeds when missing but respects saved empty array', () => {
  const seed: JournalEntry[] = [
    {
      id: 'seed-1',
      title: 'Esempio',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      status: 'In corso',
      input: {
        scenario: 'Collega/Team',
        roleContext: 'Team prodotto',
        whatHappened: 'Fatto di esempio',
        desiredImprovement: 'Obiettivo di esempio',
      },
      analysis: VALID_RAW_ANALYSIS,
      notes: [],
    },
  ];

  const emptyStorage = createMemoryStorage();
  assert.equal(loadJournalFromStorage(emptyStorage, seed).length, 1);

  saveJournalToStorage(emptyStorage, []);
  assert.equal(loadJournalFromStorage(emptyStorage, seed).length, 0);

  const brokenStorage = createMemoryStorage({ [JOURNAL_STORAGE_KEY]: '{not-json' });
  assert.equal(loadJournalFromStorage(brokenStorage, seed).length, 1);
});
