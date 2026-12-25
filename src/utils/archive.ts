import type {
  ArchiveDatabase,
  ArchiveFilters,
  HistoricalContext,
  PersonAnalysisRecord,
  PersonRecord,
  RelationalAnalysis,
} from '../types/peopleLens.ts';
import {
  isValidScenario,
  normalizeAnalysisResult,
  type SimpleStorage,
} from './peopleLens.ts';

export const ARCHIVE_STORAGE_KEY = 'peoplelens_work_archive_v1';

export function loadArchiveFromStorage(
  storage: SimpleStorage | null | undefined,
  seedPeople: PersonRecord[],
  seedAnalyses: PersonAnalysisRecord[]
): { people: PersonRecord[]; analyses: PersonAnalysisRecord[]; lastSavedAt: string | null } {
  if (!storage) {
    return {
      people: [...seedPeople],
      analyses: [...seedAnalyses],
      lastSavedAt: null,
    };
  }

  try {
    const raw = storage.getItem(ARCHIVE_STORAGE_KEY);
    if (raw === null) {
      return {
        people: [...seedPeople],
        analyses: [...seedAnalyses],
        lastSavedAt: new Date().toISOString(),
      };
    }

    const parsed = JSON.parse(raw) as Partial<ArchiveDatabase>;
    if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.analyses)) {
      return {
        people: [...seedPeople],
        analyses: [...seedAnalyses],
        lastSavedAt: null,
      };
    }

    const people = parsed.people.filter(isValidPersonRecord);
    const personIds = new Set(people.map((p) => p.id));
    const analyses = parsed.analyses.filter(
      (item): item is PersonAnalysisRecord =>
        isValidPersonAnalysisRecord(item) && personIds.has(item.personId)
    );

    return {
      people,
      analyses,
      lastSavedAt: typeof parsed.lastSavedAt === 'string' ? parsed.lastSavedAt : null,
    };
  } catch {
    return {
      people: [...seedPeople],
      analyses: [...seedAnalyses],
      lastSavedAt: null,
    };
  }
}

export function saveArchiveToStorage(
  storage: SimpleStorage | null | undefined,
  people: PersonRecord[],
  analyses: PersonAnalysisRecord[],
  timestampIso = new Date().toISOString()
): string {
  if (!storage) return timestampIso;
  try {
    const db: ArchiveDatabase = {
      version: 1,
      lastSavedAt: timestampIso,
      people,
      analyses,
    };
    storage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return timestampIso;
}

function isSafeImageDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 400_000 &&
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)
  );
}

export function getPersonInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0 && !part.endsWith('.'));
  if (parts.length === 0) return 'PW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getPersonSector(person: Pick<PersonRecord, 'team' | 'role'>): string {
  const team = person.team.trim();
  const role = person.role.trim();
  if (team && role) return `${team} · ${role}`;
  if (team) return team;
  if (role) return role;
  return 'Settore da definire';
}

function isValidPersonRecord(item: unknown): item is PersonRecord {
  if (!item || typeof item !== 'object') return false;
  const rec = item as Record<string, unknown>;
  const validPhoto =
    rec.photoDataUrl === undefined || isSafeImageDataUrl(rec.photoDataUrl);
  return (
    validPhoto &&
    typeof rec.id === 'string' &&
    rec.id.trim().length > 0 &&
    typeof rec.name === 'string' &&
    rec.name.trim().length > 0 &&
    typeof rec.role === 'string' &&
    typeof rec.team === 'string' &&
    typeof rec.label === 'string' &&
    typeof rec.notes === 'string' &&
    typeof rec.createdAt === 'string' &&
    typeof rec.updatedAt === 'string'
  );
}

function isValidPersonAnalysisRecord(item: unknown): item is PersonAnalysisRecord {
  if (!item || typeof item !== 'object') return false;
  const rec = item as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    rec.id.trim().length > 0 &&
    typeof rec.personId === 'string' &&
    rec.personId.trim().length > 0 &&
    typeof rec.createdAt === 'string' &&
    isValidScenario(rec.scenario) &&
    Boolean(rec.input) &&
    typeof rec.input === 'object' &&
    Boolean(rec.analysis) &&
    typeof rec.analysis === 'object' &&
    typeof rec.outcomeNote === 'string'
  );
}

export function getPersonAnalysesSorted(
  analyses: readonly PersonAnalysisRecord[],
  personId: string
): PersonAnalysisRecord[] {
  return analyses
    .filter((item) => item.personId === personId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function extractUniqueRoles(people: readonly PersonRecord[]): string[] {
  const seen = new Set<string>();
  const roles: string[] = [];
  for (const person of people) {
    const clean = person.role.trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      roles.push(clean);
    }
  }
  return roles.sort((a, b) => a.localeCompare(b, 'it'));
}

export function filterPeopleArchive(
  people: readonly PersonRecord[],
  analyses: readonly PersonAnalysisRecord[],
  filters: ArchiveFilters,
  nowMs = Date.now()
): PersonRecord[] {
  const q = filters.query.trim().toLowerCase();
  const maxAgeMs =
    filters.dateRange === '7d'
      ? 7 * 86400_000
      : filters.dateRange === '30d'
        ? 30 * 86400_000
        : filters.dateRange === '90d'
          ? 90 * 86400_000
          : null;

  return people
    .filter((person) => {
      const personAnalyses = analyses.filter((a) => a.personId === person.id);

      if (
        filters.role !== 'Tutti' &&
        person.role.trim().toLowerCase() !== filters.role.trim().toLowerCase()
      ) {
        return false;
      }

      if (
        filters.scenario !== 'Tutti' &&
        !personAnalyses.some((a) => a.scenario === filters.scenario)
      ) {
        return false;
      }

      if (maxAgeMs !== null) {
        const timestamps = [
          new Date(person.updatedAt).getTime(),
          ...personAnalyses.map((a) => new Date(a.createdAt).getTime()),
        ].filter((t) => !Number.isNaN(t));
        const latest = timestamps.length > 0 ? Math.max(...timestamps) : 0;
        if (nowMs - latest > maxAgeMs) {
          return false;
        }
      }

      if (!q) return true;

      const haystack = [
        person.name,
        person.role,
        person.team,
        person.label,
        person.notes,
        ...personAnalyses.flatMap((a) => [
          a.scenario,
          a.outcomeNote,
          a.analysis.titoloSuggerito,
          a.analysis.positivoERisorse.sintesi,
          a.analysis.opportunitaMiglioramento.sintesi,
          a.analysis.profiloInterlocutore?.stileProbabile ?? '',
        ]),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function summarizeSixSections(analysis: RelationalAnalysis): string {
  const parts = [
    `1. Positivo: ${analysis.positivoERisorse.sintesi}`,
    `2. Bisogni (ipotesi): ${analysis.bisogniEProspettiva.ipotesi.map((i) => i.bisogno).join(', ')}`,
    `3. Opportunità: ${analysis.opportunitaMiglioramento.sintesi}`,
    `4. Azione chiave: ${analysis.azioniEDomande[0]?.testo ?? ''}`,
    `5. Segnale successo: ${analysis.segnaleSuccesso.indicatore}`,
  ];
  return parts.join(' | ');
}

export function buildHistoricalContext(
  person: PersonRecord,
  latestAnalysis: PersonAnalysisRecord | null
): HistoricalContext {
  const ctx: HistoricalContext = {
    personName: person.name.trim(),
  };
  if (person.role.trim()) ctx.personRole = person.role.trim();
  if (person.team.trim()) ctx.personTeam = person.team.trim();
  if (person.notes.trim()) ctx.personNotes = person.notes.trim().slice(0, 2000);
  if (latestAnalysis) {
    ctx.lastAnalysisDate = latestAnalysis.createdAt;
    ctx.lastAnalysisScenario = latestAnalysis.scenario;
    ctx.lastAnalysisSummary = summarizeSixSections(latestAnalysis.analysis).slice(0, 1800);
    if (latestAnalysis.outcomeNote.trim()) {
      ctx.lastOutcomeNote = latestAnalysis.outcomeNote.trim().slice(0, 800);
    }
  }
  return ctx;
}

export function formatHistoricalPromptBlock(ctx: HistoricalContext | undefined): string {
  if (!ctx || !ctx.personName?.trim()) return '';
  const lines = [
    'STORICO DELLA PERSONA (usalo per rilevare evoluzioni, confermare/rivedere ipotesi e affinare il metodo):',
    `Persona: ${ctx.personName}${ctx.personRole ? ` — ${ctx.personRole}` : ''}${ctx.personTeam ? ` (${ctx.personTeam})` : ''}`,
  ];
  if (ctx.personNotes?.trim()) {
    lines.push(`Blocco note personale aggiornato:`, ctx.personNotes.trim());
  }
  if (ctx.lastAnalysisSummary?.trim()) {
    lines.push(
      `Sintesi analisi precedente${ctx.lastAnalysisScenario ? ` (${ctx.lastAnalysisScenario})` : ''}:`,
      ctx.lastAnalysisSummary.trim()
    );
  }
  if (ctx.lastOutcomeNote?.trim()) {
    lines.push(`Esito / note post-analisi precedente:`, ctx.lastOutcomeNote.trim());
  }
  return lines.join('\n');
}

export function exportArchiveToJson(
  people: readonly PersonRecord[],
  analyses: readonly PersonAnalysisRecord[],
  nowIso = new Date().toISOString()
): string {
  const db: ArchiveDatabase = {
    version: 1,
    exportedAt: nowIso,
    lastSavedAt: nowIso,
    people: [...people],
    analyses: [...analyses],
  };
  return JSON.stringify(db, null, 2);
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ');
  if (/[",;]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function exportArchiveToCsv(
  people: readonly PersonRecord[],
  analyses: readonly PersonAnalysisRecord[]
): string {
  const headers = [
    'Persona',
    'Ruolo',
    'Reparto/Team',
    'Etichetta',
    'Data analisi',
    'Scenario',
    'Obiettivo',
    'Stile probabile',
    'Rischio attrito',
    'Cosa c’è di positivo',
    'Opportunità',
    'Segnale di successo',
    'Esito / Note analisi',
    'Blocco note persona',
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const person of people) {
    const personAnalyses = getPersonAnalysesSorted(analyses, person.id);
    if (personAnalyses.length === 0) {
      rows.push(
        [
          person.name,
          person.role,
          person.team,
          person.label,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          person.notes,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
      continue;
    }

    for (const rec of personAnalyses) {
      rows.push(
        [
          person.name,
          person.role,
          person.team,
          person.label,
          rec.createdAt.slice(0, 10),
          rec.scenario,
          rec.input.desiredImprovement,
          rec.analysis.profiloInterlocutore?.stileProbabile ?? '',
          rec.analysis.previsioneMetodo?.rischioAttrito ?? '',
          rec.analysis.positivoERisorse.sintesi,
          rec.analysis.opportunitaMiglioramento.sintesi,
          rec.analysis.segnaleSuccesso.indicatore,
          rec.outcomeNote,
          person.notes,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  return rows.join('\n');
}

export function parseArchiveImportJson(
  rawJson: string
):
  | { ok: true; people: PersonRecord[]; analyses: PersonAnalysisRecord[] }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Il file selezionato non contiene un JSON valido.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Struttura del backup non riconosciuta.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.people) || !Array.isArray(obj.analyses)) {
    return {
      ok: false,
      error: 'Il backup deve contenere gli elenchi "people" e "analyses".',
    };
  }

  const people: PersonRecord[] = [];
  const validPersonIds = new Set<string>();

  for (const item of obj.people) {
    if (!isValidPersonRecord(item)) continue;
    if (validPersonIds.has(item.id)) continue;
    validPersonIds.add(item.id);
    people.push({
      id: item.id.trim(),
      name: item.name.trim(),
      role: item.role.trim(),
      team: item.team.trim(),
      label: item.label.trim(),
      notes: item.notes,
      ...(item.photoDataUrl ? { photoDataUrl: item.photoDataUrl } : {}),
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  }

  if (obj.people.length > 0 && people.length === 0) {
    return { ok: false, error: 'Nessuna scheda persona valida trovata nel file.' };
  }

  const analyses: PersonAnalysisRecord[] = [];
  const seenAnalysisIds = new Set<string>();

  for (const item of obj.analyses) {
    if (!isValidPersonAnalysisRecord(item)) continue;
    if (!validPersonIds.has(item.personId)) continue;
    if (seenAnalysisIds.has(item.id)) continue;
    try {
      const normalized = normalizeAnalysisResult(item.analysis);
      seenAnalysisIds.add(item.id);
      analyses.push({
        id: item.id.trim(),
        personId: item.personId.trim(),
        createdAt: item.createdAt,
        scenario: item.scenario,
        input: item.input,
        analysis: normalized,
        outcomeNote: item.outcomeNote,
      });
    } catch {
      // Skip malformed analysis record without aborting valid backup data
    }
  }

  return { ok: true, people, analyses };
}

export interface ComparisonSummary {
  samePerson: boolean;
  styleComparison: string;
  riskShift: string;
  sharedNeeds: string[];
  complementaryStrengths: string[];
}

export function buildComparisonSummary(
  leftPerson: PersonRecord,
  leftRec: PersonAnalysisRecord,
  rightPerson: PersonRecord,
  rightRec: PersonAnalysisRecord
): ComparisonSummary {
  const samePerson = leftPerson.id === rightPerson.id;
  const leftStyle = leftRec.analysis.profiloInterlocutore?.stileProbabile ?? 'Non definito';
  const rightStyle = rightRec.analysis.profiloInterlocutore?.stileProbabile ?? 'Non definito';

  const styleComparison =
    leftStyle === rightStyle
      ? `Stile coerente in entrambe: ${leftStyle}.`
      : samePerson
        ? `Evoluzione dello stile percepito: da «${leftStyle}» a «${rightStyle}».`
        : `Stili complementari: ${leftPerson.name} («${leftStyle}») e ${rightPerson.name} («${rightStyle}»).`;

  const leftRisk = leftRec.analysis.previsioneMetodo?.rischioAttrito;
  const rightRisk = rightRec.analysis.previsioneMetodo?.rischioAttrito;
  const riskShift =
    leftRisk && rightRisk
      ? leftRisk === rightRisk
        ? `Rischio attrito invariato (${leftRisk}).`
        : samePerson
          ? `Rischio attrito cambiato: ${leftRisk} → ${rightRisk}.`
          : `Rischio attrito a confronto: ${leftRisk} vs ${rightRisk}.`
      : 'Rischio attrito non registrato su una delle due analisi.';

  const leftNeeds = leftRec.analysis.bisogniEProspettiva.ipotesi.map((i) => i.bisogno.trim());
  const rightNeeds = rightRec.analysis.bisogniEProspettiva.ipotesi.map((i) => i.bisogno.trim());
  const rightNeedsLower = new Set(rightNeeds.map((n) => n.toLowerCase()));
  const sharedNeeds = leftNeeds.filter((n) => rightNeedsLower.has(n.toLowerCase()));

  const leftStrengths = leftRec.analysis.positivoERisorse.punti.slice(0, 2);
  const rightStrengths = rightRec.analysis.positivoERisorse.punti.slice(0, 2);
  const complementaryStrengths = [
    ...leftStrengths.map((s) => (samePerson ? `Prima: ${s}` : `${leftPerson.name}: ${s}`)),
    ...rightStrengths.map((s) => (samePerson ? `Dopo: ${s}` : `${rightPerson.name}: ${s}`)),
  ];

  return {
    samePerson,
    styleComparison,
    riskShift,
    sharedNeeds,
    complementaryStrengths,
  };
}

export function formatItalianTime(isoString: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
