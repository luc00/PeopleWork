import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveTab,
  AnalysisInput,
  GuidedExample,
  HistoricalContext,
  JournalEntry,
  JournalStatus,
  PersonAnalysisRecord,
  PersonRecord,
  RelationalAnalysis,
  ValidationErrors,
} from './types/peopleLens.ts';
import {
  loadJournalFromStorage,
  saveJournalToStorage,
  validateAnalysisInput,
} from './utils/peopleLens.ts';
import {
  buildHistoricalContext,
  loadArchiveFromStorage,
  saveArchiveToStorage,
} from './utils/archive.ts';
import { GUIDED_EXAMPLES, INITIAL_JOURNAL_ENTRIES } from './data/seedData.ts';
import { SEED_ARCHIVE_ANALYSES, SEED_ARCHIVE_PEOPLE } from './data/archiveSeed.ts';
import { Header } from './components/Header.tsx';
import { WalkingPeopleBackground } from './components/WalkingPeopleBackground.tsx';
import { PersonSelector, type NewPersonDraft } from './components/PersonSelector.tsx';
import { AnalysisComposer } from './components/AnalysisComposer.tsx';
import { AnalysisOutput } from './components/AnalysisOutput.tsx';
import { ArchiveView } from './components/ArchiveView.tsx';
import { JournalView } from './components/JournalView.tsx';
import { PrinciplesView } from './components/PrinciplesView.tsx';
import { LoadingScreen } from './components/LoadingScreen.tsx';

const EMPTY_INPUT: AnalysisInput = {
  scenario: 'Collega/Team',
  roleContext: '',
  whatHappened: '',
  desiredImprovement: '',
  currentMethod: '',
};

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [showLoader, setShowLoader] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('analisi');
  const [input, setInput] = useState<AnalysisInput>(EMPTY_INPUT);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [currentAnalysis, setCurrentAnalysis] = useState<RelationalAnalysis | null>(null);
  const handleLoaderComplete = useCallback(() => setShowLoader(false), []);
  const [analysisKey, setAnalysisKey] = useState(0);
  const [activeJournalEntryId, setActiveJournalEntryId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    loadJournalFromStorage(
      typeof window !== 'undefined' ? window.localStorage : null,
      INITIAL_JOURNAL_ENTRIES
    )
  );

  const initialArchiveRef = useRef<ReturnType<typeof loadArchiveFromStorage> | null>(null);
  if (initialArchiveRef.current === null) {
    initialArchiveRef.current = loadArchiveFromStorage(
      typeof window !== 'undefined' ? window.localStorage : null,
      SEED_ARCHIVE_PEOPLE,
      SEED_ARCHIVE_ANALYSES
    );
  }
  const [archivePeople, setArchivePeople] = useState<PersonRecord[]>(
    () => initialArchiveRef.current?.people ?? []
  );
  const [archiveAnalyses, setArchiveAnalyses] = useState<PersonAnalysisRecord[]>(
    () => initialArchiveRef.current?.analyses ?? []
  );
  const [archiveLastSavedAt, setArchiveLastSavedAt] = useState<string | null>(
    () => initialArchiveRef.current?.lastSavedAt ?? null
  );
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [autoSaveToArchive, setAutoSaveToArchive] = useState(true);
  const [activeArchiveAnalysisId, setActiveArchiveAnalysisId] = useState<string | null>(null);
  const [pendingHistoricalContext, setPendingHistoricalContext] =
    useState<HistoricalContext | null>(null);
  const [lastAnalysisUsedHistory, setLastAnalysisUsedHistory] = useState(false);
  const archiveMountedRef = useRef(false);

  useEffect(() => {
    saveJournalToStorage(
      typeof window !== 'undefined' ? window.localStorage : null,
      journalEntries
    );
  }, [journalEntries]);

  useEffect(() => {
    if (!archiveMountedRef.current) {
      archiveMountedRef.current = true;
      return;
    }
    const savedAt = saveArchiveToStorage(
      typeof window !== 'undefined' ? window.localStorage : null,
      archivePeople,
      archiveAnalyses
    );
    setArchiveLastSavedAt(savedAt);
  }, [archivePeople, archiveAnalyses]);

  const handleClearFieldError = (field: keyof ValidationErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSaveToArchive = (
    personId: string,
    analysisObj?: RelationalAnalysis,
    inputObj?: AnalysisInput,
    usedHistory?: boolean
  ) => {
    const analysisToSave = analysisObj ?? currentAnalysis;
    if (!analysisToSave) return;
    const sourceInput = inputObj ?? input;
    const now = new Date().toISOString();
    const cleanedMethod = sourceInput.currentMethod?.trim();
    const record: PersonAnalysisRecord = {
      id: createId('arch'),
      personId,
      createdAt: now,
      scenario: sourceInput.scenario,
      input: {
        scenario: sourceInput.scenario,
        roleContext: sourceInput.roleContext.trim(),
        whatHappened: sourceInput.whatHappened.trim(),
        desiredImprovement: sourceInput.desiredImprovement.trim(),
        ...(cleanedMethod ? { currentMethod: cleanedMethod } : {}),
      },
      analysis: analysisToSave,
      outcomeNote: '',
      ...(usedHistory ? { basedOnHistory: true } : {}),
    };
    setArchiveAnalyses((prev) => [record, ...prev]);
    setArchivePeople((prev) =>
      prev.map((p) => (p.id === personId ? { ...p, updatedAt: now } : p))
    );
    setSelectedPersonId(personId);
    setActiveArchiveAnalysisId(record.id);
  };

  const handleAnalyze = async () => {
    const validation = validateAnalysisInput(input);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const usedHistory = Boolean(pendingHistoricalContext);
    setErrors({});
    setApiError(null);
    setIsLoading(true);
    setActiveJournalEntryId(null);
    setActiveArchiveAnalysisId(null);

    try {
      const requestBody = pendingHistoricalContext
        ? { ...validation.sanitized, historicalContext: pendingHistoricalContext }
        : validation.sanitized;

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        analysis?: RelationalAnalysis;
        error?: string;
        errors?: ValidationErrors;
      };

      if (!response.ok || !payload.analysis) {
        if (payload.errors) {
          setErrors(payload.errors);
        }
        setApiError(
          payload.error ||
            'Non è stato possibile generare l’analisi in questo momento. Riprova tra poco.'
        );
        return;
      }

      setCurrentAnalysis(payload.analysis);
      setLastAnalysisUsedHistory(usedHistory);
      setPendingHistoricalContext(null);
      if (autoSaveToArchive && selectedPersonId) {
        handleSaveToArchive(
          selectedPersonId,
          payload.analysis,
          validation.sanitized,
          usedHistory
        );
      }
      setAnalysisKey((prev) => prev + 1);
      window.scrollTo({ top: 0 });
    } catch {
      setApiError(
        'Errore di connessione con il server. Verifica che la sessione sia attiva e riprova.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setInput(EMPTY_INPUT);
    setErrors({});
    setApiError(null);
    setCurrentAnalysis(null);
    setActiveJournalEntryId(null);
    setActiveArchiveAnalysisId(null);
    setPendingHistoricalContext(null);
    setLastAnalysisUsedHistory(false);
  };

  const handleEditInput = () => {
    setCurrentAnalysis(null);
    setApiError(null);
    window.scrollTo({ top: 0 });
  };

  const handleNewAnalysis = () => {
    handleReset();
    setActiveTab('analisi');
    window.scrollTo({ top: 0 });
  };

  const handleSelectExample = (example: GuidedExample) => {
    setInput({ ...example.input, currentMethod: example.input.currentMethod ?? '' });
    setErrors({});
    setApiError(null);
    setActiveJournalEntryId(null);
  };

  const handleOpenSampleReading = () => {
    const first = journalEntries[0];
    if (!first) return;
    handleOpenEntryInAnalysis(first);
  };

  const handleOpenEntryInAnalysis = (entry: JournalEntry) => {
    setInput({ ...entry.input, currentMethod: entry.input.currentMethod ?? '' });
    setCurrentAnalysis(entry.analysis);
    setAnalysisKey((prev) => prev + 1);
    setActiveJournalEntryId(entry.id);
    setErrors({});
    setApiError(null);
    setActiveTab('analisi');
    window.scrollTo({ top: 0 });
  };

  const handleSaveToJournal = (title: string, initialNote: string) => {
    if (!currentAnalysis) return;
    const now = new Date().toISOString();
    const cleanedMethod = input.currentMethod?.trim();
    const newEntry: JournalEntry = {
      id: createId('entry'),
      title,
      createdAt: now,
      updatedAt: now,
      status: 'Da iniziare',
      input: {
        scenario: input.scenario,
        roleContext: input.roleContext.trim(),
        whatHappened: input.whatHappened.trim(),
        desiredImprovement: input.desiredImprovement.trim(),
        ...(cleanedMethod ? { currentMethod: cleanedMethod } : {}),
      },
      analysis: currentAnalysis,
      notes: initialNote
        ? [{ id: createId('note'), createdAt: now, text: initialNote }]
        : [],
    };
    setJournalEntries((prev) => [newEntry, ...prev]);
    setActiveJournalEntryId(newEntry.id);
  };

  const handleUpdateJournalStatus = (id: string, status: JournalStatus) => {
    const now = new Date().toISOString();
    setJournalEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, status, updatedAt: now } : entry
      )
    );
  };

  const handleAddJournalNote = (id: string, text: string) => {
    const now = new Date().toISOString();
    setJournalEntries((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              updatedAt: now,
              notes: [{ id: createId('note'), createdAt: now, text }, ...entry.notes],
            }
          : entry
      )
    );
  };

  const handleDeleteJournalEntry = (id: string) => {
    setJournalEntries((prev) => prev.filter((entry) => entry.id !== id));
    if (activeJournalEntryId === id) {
      setActiveJournalEntryId(null);
    }
  };

  const handleSelectPerson = (personId: string | null) => {
    setSelectedPersonId(personId);
    setPendingHistoricalContext(null);
  };

  const handleCreatePerson = (draft: NewPersonDraft): PersonRecord => {
    const now = new Date().toISOString();
    const record: PersonRecord = {
      id: createId('pers'),
      name: draft.name.trim(),
      role: draft.role.trim(),
      team: draft.team.trim(),
      label: draft.label.trim(),
      notes: '',
      ...(draft.photoDataUrl ? { photoDataUrl: draft.photoDataUrl } : {}),
      createdAt: now,
      updatedAt: now,
    };
    setArchivePeople((prev) => [record, ...prev]);
    return record;
  };

  const handleUpdatePerson = (
    id: string,
    patch: Partial<
      Pick<PersonRecord, 'name' | 'role' | 'team' | 'label' | 'notes' | 'photoDataUrl'>
    >
  ) => {
    const now = new Date().toISOString();
    setArchivePeople((prev) =>
      prev.map((person) =>
        person.id === id ? { ...person, ...patch, updatedAt: now } : person
      )
    );
  };

  const handleDeletePerson = (id: string) => {
    setArchivePeople((prev) => prev.filter((person) => person.id !== id));
    setArchiveAnalyses((prev) => {
      const removedIds = new Set(prev.filter((a) => a.personId === id).map((a) => a.id));
      if (activeArchiveAnalysisId && removedIds.has(activeArchiveAnalysisId)) {
        setActiveArchiveAnalysisId(null);
      }
      return prev.filter((a) => a.personId !== id);
    });
    if (selectedPersonId === id) {
      setSelectedPersonId(null);
      setPendingHistoricalContext(null);
    }
  };

  const handleUpdateOutcomeNote = (analysisId: string, outcomeNote: string) => {
    setArchiveAnalyses((prev) =>
      prev.map((record) =>
        record.id === analysisId ? { ...record, outcomeNote } : record
      )
    );
  };

  const handleDeleteArchiveAnalysis = (analysisId: string) => {
    setArchiveAnalyses((prev) => prev.filter((record) => record.id !== analysisId));
    if (activeArchiveAnalysisId === analysisId) {
      setActiveArchiveAnalysisId(null);
    }
  };

  const handleOpenArchiveAnalysis = (
    record: PersonAnalysisRecord,
    person: PersonRecord
  ) => {
    setInput({ ...record.input, currentMethod: record.input.currentMethod ?? '' });
    setCurrentAnalysis(record.analysis);
    setAnalysisKey((prev) => prev + 1);
    setSelectedPersonId(person.id);
    setActiveArchiveAnalysisId(record.id);
    setLastAnalysisUsedHistory(Boolean(record.basedOnHistory));
    setPendingHistoricalContext(null);
    setActiveJournalEntryId(null);
    setErrors({});
    setApiError(null);
    setActiveTab('analisi');
    window.scrollTo({ top: 0 });
  };

  const handleReanalyzeWithHistory = (
    person: PersonRecord,
    latestAnalysis: PersonAnalysisRecord | null
  ) => {
    const context = buildHistoricalContext(person, latestAnalysis);
    setSelectedPersonId(person.id);
    setPendingHistoricalContext(context);
    setInput(
      latestAnalysis
        ? {
            ...latestAnalysis.input,
            currentMethod: latestAnalysis.input.currentMethod ?? '',
          }
        : {
            ...EMPTY_INPUT,
            roleContext: [person.role, person.team].filter(Boolean).join(' — '),
          }
    );
    setCurrentAnalysis(null);
    setActiveJournalEntryId(null);
    setActiveArchiveAnalysisId(null);
    setLastAnalysisUsedHistory(false);
    setErrors({});
    setApiError(null);
    setActiveTab('analisi');
    window.scrollTo({ top: 0 });
  };

  const handleImportDatabase = (
    importedPeople: PersonRecord[],
    importedAnalyses: PersonAnalysisRecord[]
  ) => {
    setArchivePeople(importedPeople);
    setArchiveAnalyses(importedAnalyses);
    if (selectedPersonId && !importedPeople.some((p) => p.id === selectedPersonId)) {
      setSelectedPersonId(null);
      setPendingHistoricalContext(null);
    }
    if (
      activeArchiveAnalysisId &&
      !importedAnalyses.some((a) => a.id === activeArchiveAnalysisId)
    ) {
      setActiveArchiveAnalysisId(null);
    }
  };

  const isCurrentSaved =
    activeJournalEntryId !== null &&
    journalEntries.some((entry) => entry.id === activeJournalEntryId);

  const isCurrentSavedInArchive =
    activeArchiveAnalysisId !== null &&
    archiveAnalyses.some((record) => record.id === activeArchiveAnalysisId);

  const selectedPerson =
    selectedPersonId !== null
      ? archivePeople.find((p) => p.id === selectedPersonId) ?? null
      : null;

  const showReadingMode = Boolean(currentAnalysis || isLoading || apiError);

  const showHomeBackground = activeTab === 'analisi' && !showReadingMode;

  return (
    <div className="min-h-screen flex flex-col bg-white text-black relative">
      {showLoader && <LoadingScreen onComplete={handleLoaderComplete} />}
      {showHomeBackground && <WalkingPeopleBackground />}

      <Header
        activeTab={activeTab}
        archiveCount={archivePeople.length}
        journalCount={journalEntries.length}
        onSelectTab={setActiveTab}
        onNewAnalysis={handleNewAnalysis}
      />

      <main className="relative z-10 flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-7 sm:py-9">
        {activeTab === 'analisi' && !showReadingMode && (
          <div className="space-y-8">
            <h1 className="font-[var(--font-display)] text-center text-[23px] sm:text-[34px] lg:text-[40px] leading-[1.24] sm:leading-[1.2] font-bold tracking-[-0.015em] sm:tracking-[-0.025em] text-black max-w-[920px] mx-auto text-balance pt-2 [text-shadow:0_0_24px_rgba(255,255,255,0.96),0_0_10px_rgba(255,255,255,0.92)]">
              Spesso ai giorni d’oggi molte aziende trascurano o non danno molta importanza
              all’aspetto relazionale o allo sfruttamento delle potenzialità dei collaboratori,
              ma sono l’elemento principale per poter raggiungere un obiettivo fissato:
              <span className="block mt-2 text-black underline decoration-2 underline-offset-8">
                non essere come loro, passa a PeopleWork.
              </span>
            </h1>

            <PersonSelector
              people={archivePeople}
              selectedPersonId={selectedPersonId}
              autoSaveEnabled={autoSaveToArchive}
              disabled={isLoading}
              onSelectPerson={handleSelectPerson}
              onToggleAutoSave={setAutoSaveToArchive}
              onCreatePerson={handleCreatePerson}
            />

            {pendingHistoricalContext && (
              <div
                role="status"
                className="w-full max-w-[680px] mx-auto px-4 py-2.5 bg-transparent border border-black/25 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-800 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
              >
                <span>
                  Ri-analisi con storico attivo per{' '}
                  <strong className="font-semibold text-black">
                    {pendingHistoricalContext.personName}
                  </strong>
                  : include note personali e sintesi dell’ultima analisi.
                </span>
                <button
                  type="button"
                  onClick={() => setPendingHistoricalContext(null)}
                  className="font-semibold text-black underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap"
                >
                  Disattiva
                </button>
              </div>
            )}

            <AnalysisComposer
              input={input}
              errors={errors}
              isLoading={isLoading}
              examples={GUIDED_EXAMPLES}
              hasJournalEntries={journalEntries.length > 0}
              onChange={setInput}
              onClearFieldError={handleClearFieldError}
              onSubmit={handleAnalyze}
              onReset={handleReset}
              onSelectExample={handleSelectExample}
              onOpenSampleReading={handleOpenSampleReading}
            />
          </div>
        )}

        {activeTab === 'analisi' && showReadingMode && (
          <AnalysisOutput
            key={analysisKey}
            analysis={
              currentAnalysis ?? {
                titoloSuggerito: '',
                fattiRilevati: [],
                domandeMancanti: [],
                positivoERisorse: { sintesi: '', punti: [] },
                bisogniEProspettiva: { premessa: '', ipotesi: [] },
                opportunitaMiglioramento: { sintesi: '', impatti: [] },
                azioniEDomande: [],
                bozzaMessaggio: {
                  canaleSuggerito: '',
                  collaborativa: { testo: '' },
                  diretta: { testo: '' },
                },
                segnaleSuccesso: { indicatore: '', orizzonte: '' },
              }
            }
            scenario={input.scenario}
            isLoading={isLoading}
            errorMessage={apiError}
            isSaved={isCurrentSaved}
            hasJournalEntries={journalEntries.length > 0}
            selectedPerson={selectedPerson}
            people={archivePeople}
            isSavedInArchive={isCurrentSavedInArchive}
            usedHistoricalContext={lastAnalysisUsedHistory}
            onEditInput={handleEditInput}
            onRetry={handleAnalyze}
            onSaveToJournal={handleSaveToJournal}
            onSaveToArchive={(personId) =>
              handleSaveToArchive(personId, undefined, undefined, lastAnalysisUsedHistory)
            }
            onOpenJournal={() => setActiveTab('diario')}
            onOpenArchive={() => setActiveTab('archivio')}
            onOpenSampleReading={handleOpenSampleReading}
          />
        )}

        {activeTab === 'archivio' && (
          <ArchiveView
            people={archivePeople}
            analyses={archiveAnalyses}
            lastSavedAt={archiveLastSavedAt}
            onCreatePerson={handleCreatePerson}
            onUpdatePerson={handleUpdatePerson}
            onDeletePerson={handleDeletePerson}
            onUpdateOutcomeNote={handleUpdateOutcomeNote}
            onDeleteAnalysis={handleDeleteArchiveAnalysis}
            onOpenAnalysis={handleOpenArchiveAnalysis}
            onReanalyzeWithHistory={handleReanalyzeWithHistory}
            onImportDatabase={handleImportDatabase}
          />
        )}

        {activeTab === 'diario' && (
          <JournalView
            entries={journalEntries}
            onUpdateStatus={handleUpdateJournalStatus}
            onAddNote={handleAddJournalNote}
            onDeleteEntry={handleDeleteJournalEntry}
            onOpenInAnalysis={handleOpenEntryInAnalysis}
            onStartNewAnalysis={handleNewAnalysis}
          />
        )}

        {activeTab === 'principi' && (
          <PrinciplesView onBackToAnalysis={() => setActiveTab('analisi')} />
        )}
      </main>
    </div>
  );
}
