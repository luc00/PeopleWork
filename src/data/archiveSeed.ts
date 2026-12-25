import type { PersonAnalysisRecord, PersonRecord } from '../types/peopleLens.ts';
import { INITIAL_JOURNAL_ENTRIES } from './seedData.ts';

export const SEED_ARCHIVE_PEOPLE: PersonRecord[] = [
  {
    id: 'person-chiara',
    name: 'Chiara Ferretti',
    role: 'CEO',
    team: 'Partner B2B',
    label: 'Partnership',
    notes:
      'Molto concreta su tempi e metriche. Preferisce ricevere una sintesi di una pagina prima di coinvolgere il suo team operativo.',
    createdAt: '2026-12-23T08:45:00.000Z',
    updatedAt: '2026-12-24T10:10:00.000Z',
    isSeeded: true,
  },
  {
    id: 'person-roberto',
    name: 'Dott. Roberto Conti',
    role: 'Commercialista',
    team: 'Studio fiscale esterno',
    label: 'Consulente chiave',
    notes:
      'Preciso sulla normativa. Evitare vocali sparsi su WhatsApp: raggruppare i dati in un’unica email con 2 settimane di anticipo.',
    createdAt: '2026-12-20T14:20:00.000Z',
    updatedAt: '2026-12-22T11:30:00.000Z',
    isSeeded: true,
  },
  {
    id: 'person-marco',
    name: 'Marco Bellini',
    role: 'Tech Lead',
    team: 'Prodotto',
    label: 'Team interno',
    notes:
      'Ottimo senso di responsabilità sui rilasci. Il confronto privato 24 ore prima della sprint review azzera le difese in pubblico.',
    createdAt: '2026-12-05T09:15:00.000Z',
    updatedAt: '2026-12-21T16:15:00.000Z',
    isSeeded: true,
  },
];

const marcoInitialEntry = INITIAL_JOURNAL_ENTRIES[2];

export const SEED_ARCHIVE_ANALYSES: PersonAnalysisRecord[] = [
  {
    id: 'arch-chiara-1',
    personId: 'person-chiara',
    createdAt: '2026-12-23T08:45:00.000Z',
    scenario: INITIAL_JOURNAL_ENTRIES[0].input.scenario,
    input: INITIAL_JOURNAL_ENTRIES[0].input,
    analysis: INITIAL_JOURNAL_ENTRIES[0].analysis,
    outcomeNote: 'In preparazione one-pager con KPI pilota 60 giorni.',
    isSeeded: true,
  },
  {
    id: 'arch-roberto-1',
    personId: 'person-roberto',
    createdAt: '2026-12-20T14:20:00.000Z',
    scenario: INITIAL_JOURNAL_ENTRIES[1].input.scenario,
    input: INITIAL_JOURNAL_ENTRIES[1].input,
    analysis: INITIAL_JOURNAL_ENTRIES[1].analysis,
    outcomeNote: 'Email strutturata inviata: simulazione assunzione confermata per mercoledì.',
    isSeeded: true,
  },
  {
    id: 'arch-marco-before',
    personId: 'person-marco',
    createdAt: '2026-12-05T09:15:00.000Z',
    scenario: marcoInitialEntry.input.scenario,
    input: marcoInitialEntry.input,
    analysis: {
      ...marcoInitialEntry.analysis,
      titoloSuggerito: 'Marco · Prima analisi (tensione in review)',
      profiloInterlocutore: {
        stileProbabile: 'Difensivo sotto pressione di rilascio',
        premessa: 'Ipotesi iniziale basata sul primo attrito in riunione.',
        leveDiFiducia: ['Chiarezza sui rischi tecnici prima della riunione plenaria'],
        aspettiBoost: [
          { ambito: 'Per te', leva: 'Collegare ogni proposta UX a impatto utente e sforzo tecnico.' },
          { ambito: 'Per l’azienda', leva: 'Ridurre le discussioni improvvisate in sprint review.' },
        ],
      },
      previsioneMetodo: {
        rischioAttrito: 'Alto',
        sintesiRischio: 'Portare rifiniture grafiche direttamente in review plenaria crea attrito immediato.',
        perchePuoFallire: [
          {
            attrito: 'Discussione improvvisata davanti al team',
            segnaleAnticipo: 'Risposte brevi e tagli netti.',
            aggiustamento: 'Spostare la scelta in un 1:1 breve il giorno prima.',
          },
        ],
        metodoConsigliato: 'Confronto preventivo 1:1 di 15 minuti.',
      },
    },
    outcomeNote: 'Deciso di introdurre allineamento preventivo 1:1.',
    isSeeded: true,
  },
  {
    id: 'arch-marco-after',
    personId: 'person-marco',
    createdAt: '2026-12-21T16:15:00.000Z',
    scenario: marcoInitialEntry.input.scenario,
    input: marcoInitialEntry.input,
    analysis: {
      ...marcoInitialEntry.analysis,
      titoloSuggerito: 'Marco · Aggiornamento post-allineamento 1:1',
      profiloInterlocutore: {
        stileProbabile: 'Pragmatico orientato alla stabilità',
        premessa: 'Ipotesi aggiornata dopo il confronto diretto e la checklist condivisa.',
        leveDiFiducia: [
          'Separazione chiara tra bug bloccanti e rifiniture per lo sprint successivo.',
          'Allineamento 24 ore prima della review.',
        ],
        aspettiBoost: [
          { ambito: 'Per te', leva: 'Più credibilità negoziale sulle scelte di qualità prodotto.' },
          { ambito: 'Per l’azienda', leva: 'Rilasci puntuali con maggiore coerenza tra design e codice.' },
        ],
      },
      previsioneMetodo: {
        rischioAttrito: 'Basso',
        sintesiRischio: 'Con la checklist preventiva condivisa il metodo attuale funziona con pochissimo attrito.',
        perchePuoFallire: [
          {
            attrito: 'Saltare il check di 10 minuti nelle settimane piene',
            segnaleAnticipo: 'Riapparire di commenti affrettati in review.',
            aggiustamento: 'Mantenere fisso lo slot il giorno prima del rilascio.',
          },
        ],
        metodoConsigliato: 'Proseguire con mini-checklist 24h prima di ogni sprint review.',
      },
      positivoERisorse: {
        sintesi: 'Collaborazione decisamente più distesa: la checklist ha eliminato gli scambi tesi in pubblico.',
        punti: [
          'Trasparenza reciproca sui vincoli backend.',
          'Checklist condivisa già adottata per lo sprint successivo.',
        ],
      },
    },
    outcomeNote: 'Fatta la call: Marco ha confermato i due bug bloccanti e apprezzato la checklist.',
    isSeeded: true,
  },
];
