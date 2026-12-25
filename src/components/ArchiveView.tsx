import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  SCENARIOS,
  type ArchiveFilters,
  type DateRangeFilter,
  type PersonAnalysisRecord,
  type PersonRecord,
  type Scenario,
} from '../types/peopleLens.ts';
import {
  exportArchiveToCsv,
  exportArchiveToJson,
  extractUniqueRoles,
  filterPeopleArchive,
  formatItalianTime,
  getPersonAnalysesSorted,
  getPersonInitials,
  getPersonSector,
  parseArchiveImportJson,
} from '../utils/archive.ts';
import { processCollaboratorPhoto } from '../utils/imageUpload.ts';
import { formatItalianDate } from '../utils/peopleLens.ts';
import type { NewPersonDraft } from './PersonSelector.tsx';
import { ComparePanel } from './ComparePanel.tsx';

interface ArchiveViewProps {
  people: PersonRecord[];
  analyses: PersonAnalysisRecord[];
  lastSavedAt: string | null;
  onCreatePerson: (draft: NewPersonDraft) => PersonRecord;
  onUpdatePerson: (
    id: string,
    patch: Partial<
      Pick<PersonRecord, 'name' | 'role' | 'team' | 'label' | 'notes' | 'photoDataUrl'>
    >
  ) => void;
  onDeletePerson: (id: string) => void;
  onUpdateOutcomeNote: (analysisId: string, outcomeNote: string) => void;
  onDeleteAnalysis: (analysisId: string) => void;
  onOpenAnalysis: (record: PersonAnalysisRecord, person: PersonRecord) => void;
  onReanalyzeWithHistory: (
    person: PersonRecord,
    latestAnalysis: PersonAnalysisRecord | null
  ) => void;
  onImportDatabase: (
    people: PersonRecord[],
    analyses: PersonAnalysisRecord[]
  ) => void;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ArchiveView({
  people,
  analyses,
  lastSavedAt,
  onCreatePerson,
  onUpdatePerson,
  onDeletePerson,
  onUpdateOutcomeNote,
  onDeleteAnalysis,
  onOpenAnalysis,
  onReanalyzeWithHistory,
  onImportDatabase,
}: ArchiveViewProps) {
  const [filters, setFilters] = useState<ArchiveFilters>({
    query: '',
    role: 'Tutti',
    scenario: 'Tutti',
    dateRange: 'Tutte',
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openPersonId, setOpenPersonId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedAnalysisIds, setExpandedAnalysisIds] = useState<Record<string, boolean>>({});
  const [isComparing, setIsComparing] = useState(false);
  const [compareSeeds, setCompareSeeds] = useState<{ left?: string; right?: string }>({});
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const importFileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const photoUploadTargetRef = useRef<string | 'NEW_DRAFT' | null>(null);

  const [newPersonDraft, setNewPersonDraft] = useState<NewPersonDraft>({
    name: '',
    role: '',
    team: '',
    label: '',
  });
  const [createError, setCreateError] = useState<string | null>(null);

  const roles = useMemo(() => extractUniqueRoles(people), [people]);
  const hasActiveFilter =
    filters.role !== 'Tutti' ||
    filters.scenario !== 'Tutti' ||
    filters.dateRange !== 'Tutte';
  const showFiltersRow = filtersOpen || hasActiveFilter;

  const filteredPeople = useMemo(
    () => filterPeopleArchive(people, analyses, filters),
    [people, analyses, filters]
  );

  const openPerson = openPersonId
    ? people.find((p) => p.id === openPersonId) ?? null
    : null;
  const openAnalyses = useMemo(
    () => (openPerson ? getPersonAnalysesSorted(analyses, openPerson.id) : []),
    [analyses, openPerson]
  );

  useEffect(() => {
    if (!openPersonId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPersonId(null);
        setIsEditingMeta(false);
        setConfirmDeleteId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openPersonId]);

  const handleOpenPhotoPicker = (target: string | 'NEW_DRAFT') => {
    photoUploadTargetRef.current = target;
    photoInputRef.current?.click();
  };

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = photoUploadTargetRef.current;
    e.target.value = '';
    photoUploadTargetRef.current = null;
    if (!file || !target) return;

    try {
      const dataUrl = await processCollaboratorPhoto(file);
      if (target === 'NEW_DRAFT') {
        setNewPersonDraft((prev) => ({ ...prev, photoDataUrl: dataUrl }));
      } else {
        onUpdatePerson(target, { photoDataUrl: dataUrl });
        setFeedback({ type: 'ok', text: 'Foto collaboratore aggiornata.' });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Errore nel caricamento della foto.',
      });
    }
  };

  const handleCreateSubmit = () => {
    const cleanName = newPersonDraft.name.trim();
    if (!cleanName) {
      setCreateError('Inserisci almeno nome e cognome.');
      return;
    }
    const created = onCreatePerson({
      name: cleanName,
      role: newPersonDraft.role.trim(),
      team: newPersonDraft.team.trim(),
      label: newPersonDraft.label.trim(),
      photoDataUrl: newPersonDraft.photoDataUrl,
    });
    setNewPersonDraft({ name: '', role: '', team: '', label: '', photoDataUrl: undefined });
    setCreateError(null);
    setIsCreating(false);
    setOpenPersonId(created.id);
    setFeedback({ type: 'ok', text: `Cartella creata per ${created.name}.` });
  };

  const handleExportJson = () => {
    const json = exportArchiveToJson(people, analyses);
    triggerDownload('peoplework-archivio.json', json, 'application/json;charset=utf-8');
    setDataMenuOpen(false);
  };

  const handleExportCsv = () => {
    const csv = exportArchiveToCsv(people, analyses);
    triggerDownload('peoplework-archivio.csv', csv, 'text/csv;charset=utf-8');
    setDataMenuOpen(false);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setDataMenuOpen(false);
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseArchiveImportJson(text);
      if (!parsed.ok) {
        setFeedback({ type: 'err', text: parsed.error });
        return;
      }
      onImportDatabase(parsed.people, parsed.analyses);
      setOpenPersonId(null);
      setFeedback({
        type: 'ok',
        text: `Backup importato: ${parsed.people.length} collaboratori e ${parsed.analyses.length} analisi.`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Impossibile leggere il file selezionato.' });
    }
  };

  const handleOpenCompare = (person?: PersonRecord) => {
    if (person) {
      const personItems = getPersonAnalysesSorted(analyses, person.id);
      if (personItems.length >= 2) {
        setCompareSeeds({ left: personItems[1].id, right: personItems[0].id });
      } else if (personItems.length === 1) {
        const other = analyses.find((a) => a.personId !== person.id);
        setCompareSeeds({ left: personItems[0].id, right: other?.id });
      } else {
        setCompareSeeds({});
      }
    } else {
      setCompareSeeds({});
    }
    setOpenPersonId(null);
    setIsComparing(true);
  };

  if (isComparing) {
    return (
      <ComparePanel
        people={people}
        analyses={analyses}
        initialLeftId={compareSeeds.left}
        initialRightId={compareSeeds.right}
        onClose={() => setIsComparing(false)}
      />
    );
  }

  return (
    <div className="space-y-7">
      {/* Hidden file inputs */}
      <input
        ref={importFileInputRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label="Importa backup JSON"
        onChange={handleImportFile}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Carica foto collaboratore"
        data-testid="collaborator-photo-input"
        onChange={handlePhotoSelected}
      />

      {/* Header bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[30px] font-bold tracking-[-0.025em] text-black">
            Cartelle Collaboratori
          </h1>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {people.length} {people.length === 1 ? 'collaboratore' : 'collaboratori'}
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            {analyses.length} analisi
            {lastSavedAt && (
              <>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span>Salvato alle {formatItalianTime(lastSavedAt)}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={analyses.length < 2}
            onClick={() => handleOpenCompare()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-black bg-white border border-black/20 hover:border-black rounded-lg disabled:opacity-40 whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Confronta
          </button>

          <div className="relative">
            <button
              type="button"
              aria-expanded={dataMenuOpen}
              onClick={() => setDataMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-black bg-white border border-black/20 hover:border-black rounded-lg whitespace-nowrap"
            >
              Backup
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {dataMenuOpen && (
              <div className="absolute right-0 z-20 mt-1.5 w-48 bg-white border border-black/20 rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="w-full px-3.5 py-2 text-left text-xs text-black hover:bg-neutral-100 flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Esporta JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="w-full px-3.5 py-2 text-left text-xs text-black hover:bg-neutral-100 flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Esporta CSV
                </button>
                <div className="my-1 border-t border-black/10" />
                <button
                  type="button"
                  onClick={() => importFileInputRef.current?.click()}
                  className="w-full px-3.5 py-2 text-left text-xs text-black font-semibold hover:bg-neutral-100 flex items-center gap-2"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Importa JSON
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsCreating((prev) => !prev);
              setCreateError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Nuova cartella
          </button>
        </div>
      </div>

      {/* Feedback notice */}
      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs ${
            feedback.type === 'err'
              ? 'bg-neutral-50 border-black text-black font-medium'
              : 'bg-neutral-50 border-black/20 text-black'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="underline underline-offset-2 shrink-0"
          >
            Chiudi
          </button>
        </div>
      )}

      {/* Inline new collaborator folder creator */}
      {isCreating && (
        <section className="bg-white border border-black/25 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-black">Nuova cartella collaboratore</h2>
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenPhotoPicker('NEW_DRAFT')}
                className="w-20 h-20 rounded-xl border border-dashed border-black/40 bg-neutral-50 hover:bg-neutral-100 flex flex-col items-center justify-center overflow-hidden text-neutral-600 transition-colors"
                aria-label="Carica foto del collaboratore"
              >
                {newPersonDraft.photoDataUrl ? (
                  <img
                    src={newPersonDraft.photoDataUrl}
                    alt="Anteprima foto collaboratore"
                    className="w-full h-full object-cover grayscale"
                  />
                ) : (
                  <>
                    <Camera className="w-5 h-5" aria-hidden="true" />
                    <span className="mt-1 text-[10px] font-medium">Foto</span>
                  </>
                )}
              </button>
              {newPersonDraft.photoDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setNewPersonDraft((prev) => ({ ...prev, photoDataUrl: undefined }))
                  }
                  className="text-[11px] text-neutral-500 hover:text-black underline underline-offset-2"
                >
                  Rimuovi
                </button>
              )}
            </div>

            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="arch-new-name" className="block text-xs text-neutral-600 mb-1">
                  Nome e cognome *
                </label>
                <input
                  id="arch-new-name"
                  type="text"
                  value={newPersonDraft.name}
                  onChange={(e) => {
                    setNewPersonDraft({ ...newPersonDraft, name: e.target.value });
                    setCreateError(null);
                  }}
                  placeholder="Es. Laura Bianchi"
                  className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black bg-white placeholder:text-neutral-400 focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label htmlFor="arch-new-team" className="block text-xs text-neutral-600 mb-1">
                  Settore di lavoro
                </label>
                <input
                  id="arch-new-team"
                  type="text"
                  value={newPersonDraft.team}
                  onChange={(e) => setNewPersonDraft({ ...newPersonDraft, team: e.target.value })}
                  placeholder="Es. Prodotto, Finanza"
                  className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black bg-white placeholder:text-neutral-400 focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label htmlFor="arch-new-role" className="block text-xs text-neutral-600 mb-1">
                  Ruolo
                </label>
                <input
                  id="arch-new-role"
                  type="text"
                  value={newPersonDraft.role}
                  onChange={(e) => setNewPersonDraft({ ...newPersonDraft, role: e.target.value })}
                  placeholder="Es. CEO, Tech Lead"
                  className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black bg-white placeholder:text-neutral-400 focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label htmlFor="arch-new-label" className="block text-xs text-neutral-600 mb-1">
                  Nota breve
                </label>
                <input
                  id="arch-new-label"
                  type="text"
                  value={newPersonDraft.label}
                  onChange={(e) => setNewPersonDraft({ ...newPersonDraft, label: e.target.value })}
                  placeholder="Es. Team chiave"
                  className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black bg-white placeholder:text-neutral-400 focus:outline-none focus:border-black"
                />
              </div>
            </div>
          </div>

          {createError && (
            <p className="text-xs font-medium text-black" role="alert">
              {createError}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setCreateError(null);
              }}
              className="px-3 py-1.5 text-xs text-neutral-500 hover:text-black"
            >
              Annulla
            </button>
            <button
              type="button"
              onClick={handleCreateSubmit}
              className="px-4 py-1.5 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg"
            >
              Crea cartella
            </button>
          </div>
        </section>
      )}

      {/* Search + collapsible filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="archive-search" className="sr-only">
              Cerca tra i collaboratori
            </label>
            <input
              id="archive-search"
              type="search"
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
              placeholder="Cerca nome, settore o note…"
              className="w-full rounded-lg border border-black/20 bg-white pl-10 pr-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:outline-none focus:border-black"
            />
          </div>
          <button
            type="button"
            aria-expanded={showFiltersRow}
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showFiltersRow
                ? 'bg-black text-white border-black'
                : 'bg-white text-black border-black/20 hover:border-black'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Filtri
          </button>
        </div>

        {showFiltersRow && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <select
              id="archive-role-filter"
              aria-label="Filtra per ruolo"
              value={filters.role}
              onChange={(e) => setFilters({ ...filters, role: e.target.value })}
              className="rounded-lg border border-black/20 px-3 py-1.5 text-xs text-black bg-white focus:outline-none focus:border-black"
            >
              <option value="Tutti">Tutti i ruoli</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>

            <select
              id="archive-scenario-filter"
              aria-label="Filtra per scenario"
              value={filters.scenario}
              onChange={(e) =>
                setFilters({ ...filters, scenario: e.target.value as Scenario | 'Tutti' })
              }
              className="rounded-lg border border-black/20 px-3 py-1.5 text-xs text-black bg-white focus:outline-none focus:border-black"
            >
              <option value="Tutti">Tutti gli scenari</option>
              {SCENARIOS.map((scenario) => (
                <option key={scenario} value={scenario}>
                  {scenario}
                </option>
              ))}
            </select>

            <select
              id="archive-date-filter"
              aria-label="Filtra per data"
              value={filters.dateRange}
              onChange={(e) =>
                setFilters({ ...filters, dateRange: e.target.value as DateRangeFilter })
              }
              className="rounded-lg border border-black/20 px-3 py-1.5 text-xs text-black bg-white focus:outline-none focus:border-black"
            >
              <option value="Tutte">Tutte le date</option>
              <option value="7d">Ultimi 7 giorni</option>
              <option value="30d">Ultimi 30 giorni</option>
              <option value="90d">Ultimi 90 giorni</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() =>
                  setFilters({ ...filters, role: 'Tutti', scenario: 'Tutti', dateRange: 'Tutte' })
                }
                className="text-xs text-neutral-600 hover:text-black underline underline-offset-4"
              >
                Azzera
              </button>
            )}
          </div>
        )}
      </div>

      {/* Floating Collaborator Folders Grid */}
      {people.length === 0 ? (
        <section className="py-16 text-center border-t border-black/10 space-y-4">
          <p className="text-sm text-neutral-600">
            Nessuna cartella collaboratore presente.
          </p>
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-lg"
          >
            Crea la prima cartella
          </button>
        </section>
      ) : filteredPeople.length === 0 ? (
        <section className="py-12 text-center border-t border-black/10">
          <p className="text-sm text-neutral-600">
            Nessun collaboratore corrisponde ai filtri attuali.
          </p>
          <button
            type="button"
            onClick={() =>
              setFilters({ query: '', role: 'Tutti', scenario: 'Tutti', dateRange: 'Tutte' })
            }
            className="mt-3 text-xs font-medium text-black underline underline-offset-4"
          >
            Reimposta filtri
          </button>
        </section>
      ) : (
        <ul
          aria-label="Cartelle fluttuanti collaboratori"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-7 gap-y-10 pt-3"
        >
          {filteredPeople.map((person, index) => {
            const count = analyses.filter((a) => a.personId === person.id).length;
            const sectorLabel = getPersonSector(person);
            const initials = getPersonInitials(person.name);
            const floatDelay = `${(index % 4) * 0.55}s`;

            return (
              <li
                key={person.id}
                className="folder-float h-full"
                style={{ animationDelay: floatDelay }}
              >
                <div className="group relative flex flex-col h-full">
                  {/* Tactile physical folder tab */}
                  <div
                    aria-hidden="true"
                    className="w-24 h-4 shrink-0 rounded-t-xl border border-b-0 border-black/15 bg-neutral-100 group-hover:border-black/40 transition-colors"
                  />

                  {/* Folder body */}
                  <div className="relative flex-1 bg-white border border-black/15 group-hover:border-black rounded-2xl rounded-tl-none p-5 shadow-[0_14px_34px_rgba(0,0,0,0.06)] group-hover:shadow-[0_22px_46px_rgba(0,0,0,0.12)] group-hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center">
                    {/* Collaborator Photo + Upload Trigger */}
                    <div className="relative w-28 h-28 mb-4">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPersonId(person.id);
                          setIsEditingMeta(false);
                          setConfirmDeleteId(null);
                        }}
                        className="w-full h-full rounded-2xl overflow-hidden border border-black/15 bg-neutral-100 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                        aria-label={`Apri cartella di ${person.name}`}
                      >
                        {person.photoDataUrl ? (
                          <img
                            src={person.photoDataUrl}
                            alt={person.name}
                            className="w-full h-full object-cover grayscale contrast-105"
                          />
                        ) : (
                          <span className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-black">
                            {initials}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenPhotoPicker(person.id);
                        }}
                        aria-label={`Carica foto per ${person.name}`}
                        title={person.photoDataUrl ? 'Cambia foto' : 'Carica foto'}
                        className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-black text-white border-2 border-white hover:bg-neutral-800 flex items-center justify-center shadow-sm transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Nome e cognome + Settore di lavoro */}
                    <button
                      type="button"
                      onClick={() => {
                        setOpenPersonId(person.id);
                        setIsEditingMeta(false);
                        setConfirmDeleteId(null);
                      }}
                      className="w-full flex-1 flex flex-col justify-start space-y-1 text-center focus-visible:outline-2 focus-visible:outline-black rounded"
                    >
                      <h2 className="text-[15px] font-bold text-black leading-snug line-clamp-2">
                        {person.name}
                      </h2>
                      <p className="text-xs text-neutral-600 leading-snug line-clamp-2 min-h-[34px]">
                        {sectorLabel}
                      </p>
                    </button>

                    {/* Footer meta row */}
                    <div className="w-full mt-auto pt-3 border-t border-black/10 flex items-center justify-between text-[11px] text-neutral-500 tabular-nums">
                      <span>{count} analisi</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPersonId(person.id);
                          setIsEditingMeta(false);
                          setConfirmDeleteId(null);
                        }}
                        className="inline-flex items-center gap-1 font-medium text-black hover:underline underline-offset-2"
                      >
                        Apri
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Collaborator Folder Detail Sheet Modal */}
      {openPerson && (
        <div
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/50 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="folder-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setOpenPersonId(null);
              setIsEditingMeta(false);
              setConfirmDeleteId(null);
            }
          }}
        >
          <article className="w-full max-w-[780px] my-auto bg-white border border-black rounded-2xl p-6 sm:p-8 space-y-7 max-h-[90vh] overflow-y-auto shadow-[0_24px_64px_rgba(0,0,0,0.28)]">
            {/* Dialog top bar */}
            <div className="flex items-start justify-between gap-4 pb-6 border-b border-black/10">
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0">
                  <div className="w-full h-full rounded-xl overflow-hidden border border-black/20 bg-neutral-100 flex items-center justify-center">
                    {openPerson.photoDataUrl ? (
                      <img
                        src={openPerson.photoDataUrl}
                        alt={openPerson.name}
                        className="w-full h-full object-cover grayscale contrast-105"
                      />
                    ) : (
                      <span className="font-[var(--font-display)] text-lg font-bold text-black">
                        {getPersonInitials(openPerson.name)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="min-w-0">
                  <h2
                    id="folder-dialog-title"
                    className="text-xl sm:text-2xl font-bold text-black truncate"
                  >
                    {openPerson.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    {getPersonSector(openPerson)}
                    {openPerson.label ? ` · ${openPerson.label}` : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => handleOpenPhotoPicker(openPerson.id)}
                      className="inline-flex items-center gap-1 font-medium text-black underline underline-offset-2 hover:text-neutral-600"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      {openPerson.photoDataUrl ? 'Cambia foto' : 'Carica foto'}
                    </button>
                    {openPerson.photoDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePerson(openPerson.id, { photoDataUrl: undefined })
                        }
                        className="text-neutral-500 hover:text-black underline underline-offset-2"
                      >
                        Rimuovi foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditingMeta((prev) => !prev)}
                  className="px-2.5 py-1.5 text-xs text-neutral-600 hover:text-black"
                >
                  {isEditingMeta ? 'Chiudi modifica' : 'Modifica dati'}
                </button>
                <button
                  type="button"
                  aria-label="Chiudi cartella"
                  onClick={() => {
                    setOpenPersonId(null);
                    setIsEditingMeta(false);
                    setConfirmDeleteId(null);
                  }}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-black hover:bg-neutral-100"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Editable metadata */}
            {isEditingMeta && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-6 border-b border-black/10">
                <div>
                  <label htmlFor="edit-person-name" className="block text-xs text-neutral-600 mb-1">
                    Nome e cognome
                  </label>
                  <input
                    id="edit-person-name"
                    type="text"
                    value={openPerson.name}
                    onChange={(e) =>
                      onUpdatePerson(openPerson.id, { name: e.target.value || openPerson.name })
                    }
                    className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="edit-person-team" className="block text-xs text-neutral-600 mb-1">
                    Settore di lavoro
                  </label>
                  <input
                    id="edit-person-team"
                    type="text"
                    value={openPerson.team}
                    onChange={(e) => onUpdatePerson(openPerson.id, { team: e.target.value })}
                    className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="edit-person-role" className="block text-xs text-neutral-600 mb-1">
                    Ruolo
                  </label>
                  <input
                    id="edit-person-role"
                    type="text"
                    value={openPerson.role}
                    onChange={(e) => onUpdatePerson(openPerson.id, { role: e.target.value })}
                    className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="edit-person-label" className="block text-xs text-neutral-600 mb-1">
                    Nota breve
                  </label>
                  <input
                    id="edit-person-label"
                    type="text"
                    value={openPerson.label}
                    onChange={(e) => onUpdatePerson(openPerson.id, { label: e.target.value })}
                    className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black focus:outline-none focus:border-black"
                  />
                </div>
              </div>
            )}

            {/* Primary actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const targetPerson = openPerson;
                    const latest = openAnalyses[0] ?? null;
                    setOpenPersonId(null);
                    onReanalyzeWithHistory(targetPerson, latest);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-black hover:bg-neutral-800 rounded-lg whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Ri-analizza con storico
                </button>
                {openAnalyses.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => handleOpenCompare(openPerson)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-black border border-black/25 hover:border-black rounded-lg whitespace-nowrap"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Confronta prima/dopo
                  </button>
                )}
              </div>

              {confirmDeleteId === openPerson.id ? (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDeletePerson(openPerson.id);
                      setConfirmDeleteId(null);
                      setOpenPersonId(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg"
                  >
                    Elimina cartella
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-1.5 text-xs text-neutral-500 hover:text-black"
                  >
                    Annulla
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  aria-label={`Elimina ${openPerson.name}`}
                  onClick={() => setConfirmDeleteId(openPerson.id)}
                  className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-black"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Elimina
                </button>
              )}
            </div>

            {/* Blocco note personale */}
            <div className="space-y-2">
              <label
                htmlFor="person-notepad"
                className="block text-xs font-semibold text-black"
              >
                Blocco note personale
              </label>
              <textarea
                id="person-notepad"
                rows={4}
                value={openPerson.notes}
                onChange={(e) => onUpdatePerson(openPerson.id, { notes: e.target.value })}
                placeholder="Appunti post-incontro, punti di forza emersi, preferenze di comunicazione…"
                className="w-full rounded-xl border border-black/20 bg-neutral-50 px-4 py-3 text-sm text-black placeholder:text-neutral-400 leading-relaxed resize-y focus:outline-none focus:bg-white focus:border-black"
              />
            </div>

            {/* Cronologia analisi */}
            <div className="pt-6 border-t border-black/10 space-y-4">
              <h3 className="text-xs font-semibold text-black tabular-nums">
                Cronologia analisi ({openAnalyses.length})
              </h3>

              {openAnalyses.length === 0 ? (
                <p className="text-sm text-neutral-600">
                  Nessuna analisi salvata per questo collaboratore. Usa «Ri-analizza con storico» o selezionalo nella pagina Analisi.
                </p>
              ) : (
                <ol className="divide-y divide-black/10">
                  {openAnalyses.map((record) => {
                    const expanded = Boolean(expandedAnalysisIds[record.id]);
                    const risk = record.analysis.previsioneMetodo?.rischioAttrito;
                    return (
                      <li key={record.id} className="py-4 first:pt-0 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-black">
                              {record.analysis.titoloSuggerito}
                            </p>
                            <p className="mt-0.5 text-xs text-neutral-500 flex flex-wrap items-center gap-x-2">
                              <span>{record.scenario}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {formatItalianDate(record.createdAt)}
                              </span>
                              {risk && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    Rischio:{' '}
                                    <span className="font-semibold text-black">{risk}</span>
                                  </span>
                                </>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-expanded={expanded}
                              onClick={() =>
                                setExpandedAnalysisIds((prev) => ({
                                  ...prev,
                                  [record.id]: !prev[record.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-black"
                            >
                              {expanded ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                  Nascondi
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                  Sintesi 6 sezioni
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenPersonId(null);
                                onOpenAnalysis(record, openPerson);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-black hover:underline underline-offset-2"
                            >
                              Apri
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label="Elimina analisi dalla cronologia"
                              onClick={() => onDeleteAnalysis(record.id)}
                              className="text-neutral-400 hover:text-black p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {expanded && (
                          <dl className="bg-neutral-50 border border-black/10 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                            <div>
                              <dt className="font-semibold text-black">01. Positivo / Risorse</dt>
                              <dd className="mt-1 text-neutral-700 leading-relaxed">
                                {record.analysis.positivoERisorse.sintesi}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-black">02. Bisogni (ipotesi)</dt>
                              <dd className="mt-1 text-neutral-700 leading-relaxed">
                                {record.analysis.bisogniEProspettiva.ipotesi
                                  .map((i) => i.bisogno)
                                  .join(', ') || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-black">03. Opportunità</dt>
                              <dd className="mt-1 text-neutral-700 leading-relaxed">
                                {record.analysis.opportunitaMiglioramento.sintesi}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-black">04. Azione chiave</dt>
                              <dd className="mt-1 text-neutral-700 leading-relaxed">
                                {record.analysis.azioniEDomande[0]?.testo || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-black">05. Bozza (collaborativa)</dt>
                              <dd className="mt-1 text-neutral-700 leading-relaxed line-clamp-3">
                                {record.analysis.bozzaMessaggio.collaborativa.testo}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-black">06. Segnale di successo</dt>
                              <dd className="mt-1 text-neutral-700 leading-relaxed">
                                {record.analysis.segnaleSuccesso.indicatore}
                              </dd>
                            </div>
                          </dl>
                        )}

                        <div>
                          <label
                            htmlFor={`outcome-${record.id}`}
                            className="block text-[11px] text-neutral-500 mb-1"
                          >
                            Esito / Note
                          </label>
                          <input
                            id={`outcome-${record.id}`}
                            type="text"
                            value={record.outcomeNote}
                            onChange={(e) => onUpdateOutcomeNote(record.id, e.target.value)}
                            placeholder="Annota come è andata dopo il confronto…"
                            className="w-full rounded-lg border border-black/15 px-3 py-1.5 text-xs text-black placeholder:text-neutral-400 focus:outline-none focus:border-black"
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
