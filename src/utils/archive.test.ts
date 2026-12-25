import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHIVE_STORAGE_KEY,
  buildComparisonSummary,
  buildHistoricalContext,
  exportArchiveToCsv,
  exportArchiveToJson,
  extractUniqueRoles,
  filterPeopleArchive,
  formatHistoricalPromptBlock,
  getPersonInitials,
  getPersonSector,
  loadArchiveFromStorage,
  parseArchiveImportJson,
  saveArchiveToStorage,
} from './archive';
import type { SimpleStorage } from './peopleLens';
import type {
  PersonAnalysisRecord,
  PersonRecord,
  RelationalAnalysis,
} from '../types/peopleLens';

const SAMPLE_ANALYSIS: RelationalAnalysis = {
  titoloSuggerito: 'Allineamento rilascio',
  fattiRilevati: ['Fatto osservato'],
  domandeMancanti: [],
  profiloInterlocutore: {
    stileProbabile: 'Pragmatico diretto',
    premessa: 'Ipotesi da verificare.',
    leveDiFiducia: ['Dati chiari'],
    aspettiBoost: [{ ambito: 'Per te', leva: 'Sintesi' }],
  },
  previsioneMetodo: {
    rischioAttrito: 'Alto',
    sintesiRischio: 'Call lunga senza scaletta.',
    perchePuoFallire: [
      { attrito: 'Poca sintesi', segnaleAnticipo: 'Risposte corte', aggiustamento: 'Usa 1 pagina' },
    ],
    metodoConsigliato: 'Invia brief scritto prima.',
  },
  positivoERisorse: {
    sintesi: 'Grande affidabilità sui tempi.',
    punti: ['Precisione tecnica', 'Responsabilità'],
  },
  bisogniEProspettiva: {
    premessa: 'Ipotesi',
    ipotesi: [{ bisogno: 'Chiarezza', spiegazione: 'Riduce gli errori.' }],
  },
  opportunitaMiglioramento: {
    sintesi: 'Ridurre le rilavorazioni.',
    impatti: ['Rilasci puntuali'],
  },
  azioniEDomande: [{ tipo: 'Domanda', testo: 'Quale vincolo vedi?', obiettivo: 'Capire priorità' }],
  bozzaMessaggio: {
    canaleSuggerito: 'Email',
    collaborativa: { testo: 'Ciao, ci sentiamo?' },
    diretta: { testo: 'Allineiamoci oggi.' },
  },
  segnaleSuccesso: { indicatore: 'Lista condivisa', orizzonte: '1 settimana' },
};

const PERSON_A: PersonRecord = {
  id: 'p1',
  name: 'Marco Bellini',
  role: 'Tech Lead',
  team: 'Prodotto',
  label: 'Team interno',
  notes: 'Apprezza ricevere i dettagli prima della riunione.',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

const PERSON_B: PersonRecord = {
  id: 'p2',
  name: 'Chiara Ferretti',
  role: 'CEO',
  team: 'Partner B2B',
  label: 'Partnership',
  notes: 'Preferisce one-pager.',
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-23T10:00:00.000Z',
};

const ANALYSIS_1: PersonAnalysisRecord = {
  id: 'a1',
  personId: 'p1',
  createdAt: '2026-12-10T10:00:00.000Z',
  scenario: 'Collega/Team',
  input: {
    scenario: 'Collega/Team',
    roleContext: 'Marco tech lead',
    whatHappened: 'Commento in sprint review',
    desiredImprovement: 'Allineare priorità',
  },
  analysis: SAMPLE_ANALYSIS,
  outcomeNote: 'Fatta call 1:1',
};

const ANALYSIS_2: PersonAnalysisRecord = {
  ...ANALYSIS_1,
  id: 'a2',
  createdAt: '2026-12-22T10:00:00.000Z',
  analysis: {
    ...SAMPLE_ANALYSIS,
    previsioneMetodo: {
      ...SAMPLE_ANALYSIS.previsioneMetodo!,
      rischioAttrito: 'Basso',
    },
    positivoERisorse: {
      sintesi: 'Ottima sinergia consolidata.',
      punti: ['Confronto aperto', 'Checklist condivisa'],
    },
  },
  outcomeNote: 'Review senza tensioni',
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

test('loadArchiveFromStorage seeds when empty and preserves deliberate empty saves', () => {
  const store = createMemoryStorage();
  const seeded = loadArchiveFromStorage(store, [PERSON_A], [ANALYSIS_1]);
  assert.equal(seeded.people.length, 1);
  assert.equal(seeded.analyses.length, 1);

  saveArchiveToStorage(store, [], [], '2026-12-25T09:00:00.000Z');
  const cleared = loadArchiveFromStorage(store, [PERSON_A], [ANALYSIS_1]);
  assert.equal(cleared.people.length, 0);
  assert.equal(cleared.lastSavedAt, '2026-12-25T09:00:00.000Z');

  const broken = createMemoryStorage({ [ARCHIVE_STORAGE_KEY]: '{broken' });
  assert.equal(loadArchiveFromStorage(broken, [PERSON_A], [ANALYSIS_1]).people.length, 1);
});

test('filterPeopleArchive filters by role, scenario, dateRange, and notes query', () => {
  const now = new Date('2026-12-25T10:00:00.000Z').getTime();
  assert.deepEqual(extractUniqueRoles([PERSON_A, PERSON_B]), ['CEO', 'Tech Lead']);

  const byRole = filterPeopleArchive(
    [PERSON_A, PERSON_B],
    [ANALYSIS_1],
    { query: '', role: 'CEO', scenario: 'Tutti', dateRange: 'Tutte' },
    now
  );
  assert.deepEqual(byRole.map((p) => p.id), ['p2']);

  const byScenario = filterPeopleArchive(
    [PERSON_A, PERSON_B],
    [ANALYSIS_1],
    { query: '', role: 'Tutti', scenario: 'Collega/Team', dateRange: 'Tutte' },
    now
  );
  assert.deepEqual(byScenario.map((p) => p.id), ['p1']);

  const byNotes = filterPeopleArchive(
    [PERSON_A, PERSON_B],
    [ANALYSIS_1],
    { query: 'one-pager', role: 'Tutti', scenario: 'Tutti', dateRange: '7d' },
    now
  );
  assert.deepEqual(byNotes.map((p) => p.id), ['p2']);
});

test('export/import JSON round-trip and CSV export escaping', () => {
  const json = exportArchiveToJson([PERSON_A, PERSON_B], [ANALYSIS_1], '2026-12-25T09:00:00.000Z');
  const parsed = parseArchiveImportJson(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.people.length, 2);
    assert.equal(parsed.analyses.length, 1);
  }

  const bad = parseArchiveImportJson('{"nope":1}');
  assert.equal(bad.ok, false);

  const csv = exportArchiveToCsv([PERSON_A, PERSON_B], [ANALYSIS_1]);
  assert.match(csv, /Marco Bellini/);
  assert.match(csv, /Chiara Ferretti/);
  assert.match(csv, /Collega\/Team/);
});

test('buildHistoricalContext and formatHistoricalPromptBlock include notes and last summary', () => {
  const ctx = buildHistoricalContext(PERSON_A, ANALYSIS_1);
  const block = formatHistoricalPromptBlock(ctx);
  assert.match(block, /Marco Bellini/);
  assert.match(block, /Apprezza ricevere i dettagli prima della riunione/);
  assert.match(block, /Fatta call 1:1/);
});

test('buildComparisonSummary detects risk shift for same person and complementary strengths', () => {
  const same = buildComparisonSummary(PERSON_A, ANALYSIS_1, PERSON_A, ANALYSIS_2);
  assert.equal(same.samePerson, true);
  assert.match(same.riskShift, /Alto → Basso/);
  assert.ok(same.sharedNeeds.includes('Chiarezza'));

  const diff = buildComparisonSummary(PERSON_A, ANALYSIS_1, PERSON_B, {
    ...ANALYSIS_2,
    personId: 'p2',
  });
  assert.equal(diff.samePerson, false);
  assert.ok(diff.complementaryStrengths.some((s) => s.startsWith('Marco Bellini:')));
  assert.ok(diff.complementaryStrengths.some((s) => s.startsWith('Chiara Ferretti:')));
});

test('getPersonInitials, getPersonSector, and photoDataUrl validation', () => {
  assert.equal(getPersonInitials('Marco Bellini'), 'MB');
  assert.equal(getPersonInitials('Dott. Roberto Conti'), 'RC');
  assert.equal(getPersonInitials('Chiara'), 'CH');
  assert.equal(getPersonInitials(''), 'PW');

  assert.equal(getPersonSector({ team: 'Prodotto', role: 'Tech Lead' }), 'Prodotto · Tech Lead');
  assert.equal(getPersonSector({ team: '', role: 'Notaio' }), 'Notaio');
  assert.equal(getPersonSector({ team: '', role: '' }), 'Settore da definire');

  const validPhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  const withValid = parseArchiveImportJson(
    exportArchiveToJson([{ ...PERSON_A, photoDataUrl: validPhoto }], [])
  );
  assert.equal(withValid.ok, true);
  if (withValid.ok) {
    assert.equal(withValid.people.length, 1);
    assert.equal(withValid.people[0].photoDataUrl, validPhoto);
  }

  const withInvalid = parseArchiveImportJson(
    exportArchiveToJson([{ ...PERSON_A, photoDataUrl: 'javascript:alert(1)' }], [])
  );
  assert.equal(withInvalid.ok, false);
});
