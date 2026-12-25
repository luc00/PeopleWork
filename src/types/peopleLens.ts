export const SCENARIOS = [
  'Collega/Team',
  'Responsabile/Capo',
  'Cliente/Fornitore',
  'Feedback difficile',
  'Collaborazione/Onboarding',
  'CEO / Partnership',
  'Business / Partner',
  'Commercialista / Contabile',
  'Notaio / Legale',
] as const;

export const TEAM_SCENARIOS = [
  'Collega/Team',
  'Responsabile/Capo',
  'Cliente/Fornitore',
  'Feedback difficile',
  'Collaborazione/Onboarding',
] as const;

export const STAKEHOLDER_SCENARIOS = [
  'CEO / Partnership',
  'Business / Partner',
  'Commercialista / Contabile',
  'Notaio / Legale',
] as const;

export type Scenario = (typeof SCENARIOS)[number];

export const JOURNAL_STATUSES = [
  'Da iniziare',
  'In corso',
  'Migliorato',
] as const;

export type JournalStatus = (typeof JOURNAL_STATUSES)[number];

export type ScriptTone = 'collaborativa' | 'diretta';

export type ActiveTab = 'analisi' | 'archivio' | 'diario' | 'principi';

export interface AnalysisInput {
  scenario: Scenario;
  roleContext: string;
  whatHappened: string;
  desiredImprovement: string;
  currentMethod?: string;
}

export interface ValidationErrors {
  scenario?: string;
  roleContext?: string;
  whatHappened?: string;
  desiredImprovement?: string;
  currentMethod?: string;
}

export type FrictionRisk = 'Basso' | 'Medio' | 'Alto';

export interface BoostLeverage {
  ambito: 'Per te' | 'Per l’azienda';
  leva: string;
}

export interface InterlocutorProfile {
  stileProbabile: string;
  premessa: string;
  leveDiFiducia: string[];
  aspettiBoost: BoostLeverage[];
}

export interface MethodFrictionItem {
  attrito: string;
  segnaleAnticipo: string;
  aggiustamento: string;
}

export interface MethodPrediction {
  rischioAttrito: FrictionRisk;
  sintesiRischio: string;
  perchePuoFallire: MethodFrictionItem[];
  metodoConsigliato: string;
}

export interface NeedHypothesis {
  bisogno: string;
  spiegazione: string;
}

export interface ActionItem {
  tipo: 'Azione' | 'Domanda';
  testo: string;
  obiettivo: string;
}

export interface MessageDraft {
  oggetto?: string;
  testo: string;
}

export interface RelationalAnalysis {
  titoloSuggerito: string;
  fattiRilevati: string[];
  domandeMancanti: string[];
  profiloInterlocutore?: InterlocutorProfile;
  previsioneMetodo?: MethodPrediction;
  positivoERisorse: {
    sintesi: string;
    punti: string[];
  };
  bisogniEProspettiva: {
    premessa: string;
    ipotesi: NeedHypothesis[];
  };
  opportunitaMiglioramento: {
    sintesi: string;
    impatti: string[];
  };
  azioniEDomande: ActionItem[];
  bozzaMessaggio: {
    canaleSuggerito: string;
    collaborativa: MessageDraft;
    diretta: MessageDraft;
  };
  segnaleSuccesso: {
    indicatore: string;
    orizzonte: string;
  };
}

export interface JournalNote {
  id: string;
  createdAt: string;
  text: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: JournalStatus;
  input: AnalysisInput;
  analysis: RelationalAnalysis;
  notes: JournalNote[];
  isSeeded?: boolean;
}

export interface GuidedExample {
  id: string;
  label: string;
  input: AnalysisInput;
}

export interface JournalFilters {
  query: string;
  scenario: Scenario | 'Tutti';
  status: JournalStatus | 'Tutti';
}

export interface JournalStats {
  total: number;
  daIniziare: number;
  inCorso: number;
  migliorato: number;
}

export interface PersonRecord {
  id: string;
  name: string;
  role: string;
  team: string;
  label: string;
  notes: string;
  photoDataUrl?: string;
  createdAt: string;
  updatedAt: string;
  isSeeded?: boolean;
}

export interface PersonAnalysisRecord {
  id: string;
  personId: string;
  createdAt: string;
  scenario: Scenario;
  input: AnalysisInput;
  analysis: RelationalAnalysis;
  outcomeNote: string;
  basedOnHistory?: boolean;
  isSeeded?: boolean;
}

export interface HistoricalContext {
  personName: string;
  personRole?: string;
  personTeam?: string;
  personNotes?: string;
  lastAnalysisDate?: string;
  lastAnalysisScenario?: Scenario;
  lastAnalysisSummary?: string;
  lastOutcomeNote?: string;
}

export type DateRangeFilter = 'Tutte' | '7d' | '30d' | '90d';

export interface ArchiveFilters {
  query: string;
  role: string;
  scenario: Scenario | 'Tutti';
  dateRange: DateRangeFilter;
}

export interface ArchiveDatabase {
  version: 1;
  exportedAt?: string;
  lastSavedAt: string;
  people: PersonRecord[];
  analyses: PersonAnalysisRecord[];
}
