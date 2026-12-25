import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  JOURNAL_STATUSES,
  SCENARIOS,
  type JournalEntry,
  type JournalFilters,
  type JournalStatus,
  type Scenario,
  type ScriptTone,
} from '../types/peopleLens.ts';
import {
  computeJournalStats,
  filterJournalEntries,
  formatItalianDate,
  formatScriptForCopy,
} from '../utils/peopleLens.ts';

interface JournalViewProps {
  entries: JournalEntry[];
  onUpdateStatus: (id: string, status: JournalStatus) => void;
  onAddNote: (id: string, text: string) => void;
  onDeleteEntry: (id: string) => void;
  onOpenInAnalysis: (entry: JournalEntry) => void;
  onStartNewAnalysis: () => void;
}

function statusTextClass(status: JournalStatus): string {
  if (status === 'Migliorato') return 'text-neutral-600 font-medium';
  if (status === 'In corso') return 'text-neutral-700 font-medium';
  return 'text-neutral-600 font-medium';
}

export function JournalView({
  entries,
  onUpdateStatus,
  onAddNote,
  onDeleteEntry,
  onOpenInAnalysis,
  onStartNewAnalysis,
}: JournalViewProps) {
  const [filters, setFilters] = useState<JournalFilters>({
    query: '',
    scenario: 'Tutti',
    status: 'Tutti',
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(entries[0]?.id ?? null);
  const [newNoteText, setNewNoteText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [scriptTone, setScriptTone] = useState<ScriptTone>('collaborativa');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const hasActiveFilter = filters.scenario !== 'Tutti' || filters.status !== 'Tutti';
  const showFiltersRow = filtersOpen || hasActiveFilter;

  const stats = useMemo(() => computeJournalStats(entries), [entries]);
  const filteredEntries = useMemo(
    () => filterJournalEntries(entries, filters),
    [entries, filters]
  );

  const activeEntry =
    filteredEntries.find((entry) => entry.id === selectedId) ??
    filteredEntries[0] ??
    null;

  const handleSelectEntry = (id: string) => {
    setSelectedId(id);
    setConfirmDeleteId(null);
    setNewNoteText('');
    setMobileDetailOpen(true);
  };

  const handleAddNote = () => {
    if (!activeEntry) return;
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    onAddNote(activeEntry.id, trimmed);
    setNewNoteText('');
  };

  const handleConfirmDelete = (id: string) => {
    onDeleteEntry(id);
    setConfirmDeleteId(null);
    setMobileDetailOpen(false);
    if (selectedId === id) {
      const remaining = entries.filter((e) => e.id !== id);
      setSelectedId(remaining[0]?.id ?? null);
    }
  };

  const handleCopyDraft = async (entry: JournalEntry) => {
    const draft =
      scriptTone === 'collaborativa'
        ? entry.analysis.bozzaMessaggio.collaborativa
        : entry.analysis.bozzaMessaggio.diretta;
    const text = formatScriptForCopy(draft);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.className = 'sr-only';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(entry.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-[1040px] mx-auto space-y-8">
      {/* Quiet heading & unboxed summary count */}
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-black">
          Diario relazioni
        </h1>
        <p className="text-xs text-neutral-500 tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-medium text-neutral-900">{stats.total} totali</span>
          <span aria-hidden="true">·</span>
          <span>{stats.inCorso} in corso</span>
          <span aria-hidden="true">·</span>
          <span className="text-neutral-600">{stats.migliorato} migliorate</span>
        </p>
      </div>

      {/* Empty journal state */}
      {entries.length === 0 ? (
        <section className="py-16 text-center space-y-4 border-t border-black/20">
          <p className="text-sm text-neutral-600">
            Nessuna analisi salvata nel diario locale.
          </p>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="px-4 py-2 text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-lg transition-colors"
          >
            Crea la prima analisi
          </button>
        </section>
      ) : (
        <>
          {/* Minimal single-line search + collapsible filters */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="journal-search" className="sr-only">
                  Cerca nel diario
                </label>
                <input
                  id="journal-search"
                  type="search"
                  value={filters.query}
                  onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                  placeholder="Cerca nel diario…"
                  className="w-full rounded-lg border border-black/20 bg-white pl-10 pr-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:outline-none focus:border-black"
                />
              </div>

              <button
                type="button"
                aria-expanded={showFiltersRow}
                onClick={() => setFiltersOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  showFiltersRow
                    ? 'bg-neutral-50 text-black border-black'
                    : 'bg-white text-neutral-600 border-black/20 hover:text-black'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                Filtri
              </button>
            </div>

            {showFiltersRow && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div>
                  <label htmlFor="journal-scenario-filter" className="sr-only">
                    Filtra per scenario
                  </label>
                  <select
                    id="journal-scenario-filter"
                    value={filters.scenario}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        scenario: e.target.value as Scenario | 'Tutti',
                      })
                    }
                    className="rounded-lg border border-black/20 px-3 py-1.5 text-xs text-neutral-700 bg-white focus:outline-none focus:border-black"
                  >
                    <option value="Tutti">Tutti gli scenari</option>
                    {SCENARIOS.map((scenario) => (
                      <option key={scenario} value={scenario}>
                        {scenario}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  className="inline-flex items-center p-0.5 bg-neutral-100 rounded-lg overflow-x-auto max-w-full"
                  role="group"
                  aria-label="Filtra per stato"
                >
                  {(['Tutti', ...JOURNAL_STATUSES] as const).map((status) => {
                    const active = filters.status === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilters({ ...filters, status })}
                        className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-black shadow-xs'
                            : 'text-neutral-600 hover:text-black'
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() =>
                      setFilters({ ...filters, scenario: 'Tutti', status: 'Tutti' })
                    }
                    className="text-xs text-neutral-500 hover:text-black underline underline-offset-4"
                  >
                    Azzera
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Filtered empty state */}
          {filteredEntries.length === 0 ? (
            <section className="py-12 text-center border-t border-black/20">
              <p className="text-sm text-neutral-600">
                Nessuna voce corrisponde ai filtri selezionati.
              </p>
              <button
                type="button"
                onClick={() => setFilters({ query: '', scenario: 'Tutti', status: 'Tutti' })}
                className="mt-3 text-xs font-medium text-black underline underline-offset-4"
              >
                Reimposta filtri
              </button>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2 border-t border-black/15">
              {/* Calm open list */}
              <div
                className={`lg:col-span-4 ${mobileDetailOpen ? 'hidden lg:block' : 'block'}`}
              >
                <ul className="divide-y divide-black/10" aria-label="Elenco voci del diario">
                  {filteredEntries.map((entry) => {
                    const isSelected = activeEntry?.id === entry.id;
                    return (
                      <li key={entry.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectEntry(entry.id)}
                          aria-current={isSelected ? 'true' : undefined}
                          className={`w-full text-left py-4 px-3 -mx-3 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-black ${
                            isSelected ? 'bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]' : 'hover:bg-white/60'
                          }`}
                        >
                          <p
                            className={`text-sm truncate ${
                              isSelected
                                ? 'font-semibold text-black'
                                : 'font-medium text-black'
                            }`}
                          >
                            {entry.title}
                          </p>
                          <p className="mt-1 text-xs text-neutral-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                            <span>{entry.input.scenario}</span>
                            <span aria-hidden="true">·</span>
                            <span className={statusTextClass(entry.status)}>{entry.status}</span>
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Clean open reading detail pane */}
              {activeEntry && (
                <article
                  className={`lg:col-span-8 bg-white border border-black/15 rounded-2xl p-6 sm:p-8 space-y-7 ${
                    mobileDetailOpen ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="space-y-4 pb-6 border-b border-black/10">
                    <button
                      type="button"
                      onClick={() => setMobileDetailOpen(false)}
                      className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-black"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      Elenco
                    </button>

                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-lg font-semibold text-black">
                          {activeEntry.title}
                        </h2>
                        <p className="mt-1 text-xs text-neutral-500 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{activeEntry.input.scenario}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatItalianDate(activeEntry.createdAt)}</span>
                          {activeEntry.isSeeded && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Esempio</span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenInAnalysis(activeEntry)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-black border border-black hover:bg-neutral-50 rounded-lg whitespace-nowrap"
                        >
                          Apri analisi
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        {confirmDeleteId === activeEntry.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(activeEntry.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg whitespace-nowrap"
                            >
                              Conferma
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
                            aria-label={`Elimina ${activeEntry.title}`}
                            onClick={() => setConfirmDeleteId(activeEntry.id)}
                            className="inline-flex items-center justify-center w-8 h-8 text-neutral-400 hover:text-black font-semibold rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs text-neutral-500">Stato</span>
                      <div
                        key={activeEntry.id}
                        className="inline-flex items-center p-0.5 bg-neutral-100 rounded-lg"
                        role="group"
                        aria-label="Aggiorna stato relazione"
                      >
                        {JOURNAL_STATUSES.map((status) => {
                          const isCurrent = activeEntry.status === status;
                          return (
                            <button
                              key={status}
                              type="button"
                              aria-pressed={isCurrent}
                              onClick={() => onUpdateStatus(activeEntry.id, status)}
                              className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                                isCurrent
                                  ? 'bg-white text-black shadow-xs'
                                  : 'text-neutral-600 hover:text-black'
                              }`}
                            >
                              {status}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Quiet 2-column summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                    {activeEntry.analysis.profiloInterlocutore && (
                      <div>
                        <h3 className="text-xs font-medium text-neutral-500 mb-1">
                          Stile probabile (ipotesi)
                        </h3>
                        <p className="text-black font-medium">
                          {activeEntry.analysis.profiloInterlocutore.stileProbabile}
                        </p>
                      </div>
                    )}
                    {activeEntry.analysis.previsioneMetodo && (
                      <div>
                        <h3 className="text-xs font-medium text-neutral-500 mb-1">
                          Rischio attrito metodo
                        </h3>
                        <p
                          className={`font-medium ${
                            activeEntry.analysis.previsioneMetodo.rischioAttrito === 'Alto'
                              ? 'text-black font-semibold'
                              : activeEntry.analysis.previsioneMetodo.rischioAttrito === 'Medio'
                                ? 'text-neutral-700'
                                : 'text-neutral-600'
                          }`}
                        >
                          {activeEntry.analysis.previsioneMetodo.rischioAttrito}
                        </p>
                      </div>
                    )}
                    <div>
                      <h3 className="text-xs font-medium text-neutral-500 mb-1">Obiettivo</h3>
                      <p className="text-neutral-900 leading-relaxed">
                        {activeEntry.input.desiredImprovement}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-medium text-neutral-500 mb-1">
                        Segnale di successo
                      </h3>
                      <p className="text-neutral-900 leading-relaxed">
                        {activeEntry.analysis.segnaleSuccesso.indicatore}
                      </p>
                    </div>
                  </div>

                  {/* Saved draft */}
                  <div className="pt-6 border-t border-black/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-black">Bozza salvata</h3>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center p-0.5 bg-neutral-100 rounded-md">
                          {(['collaborativa', 'diretta'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              aria-pressed={scriptTone === t}
                              onClick={() => setScriptTone(t)}
                              className={`px-2.5 py-1 text-xs font-medium rounded capitalize ${
                                scriptTone === t
                                  ? 'bg-white text-black shadow-xs'
                                  : 'text-neutral-600 hover:text-black'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyDraft(activeEntry)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 border border-black/20 hover:bg-neutral-50 rounded-lg whitespace-nowrap"
                        >
                          {copiedId === activeEntry.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-neutral-600" aria-hidden="true" />
                              Copiata
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              Copia bozza
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="bg-neutral-50 rounded-xl p-4 text-sm text-neutral-900 leading-relaxed whitespace-pre-wrap">
                      {(scriptTone === 'collaborativa'
                        ? activeEntry.analysis.bozzaMessaggio.collaborativa
                        : activeEntry.analysis.bozzaMessaggio.diretta
                      ).testo}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="pt-6 border-t border-black/10 space-y-4">
                    <h3 className="text-sm font-semibold text-black tabular-nums">
                      Note ({activeEntry.notes.length})
                    </h3>

                    {activeEntry.notes.length > 0 && (
                      <ul className="divide-y divide-black/10">
                        {activeEntry.notes.map((note) => (
                          <li key={note.id} className="py-3 first:pt-0">
                            <p className="text-xs text-neutral-400 tabular-nums">
                              {formatItalianDate(note.createdAt)}
                            </p>
                            <p className="mt-1 text-sm text-neutral-900 leading-relaxed">
                              {note.text}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="space-y-2">
                      <label htmlFor="new-journal-note" className="sr-only">
                        Aggiungi un aggiornamento
                      </label>
                      <textarea
                        id="new-journal-note"
                        rows={2}
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        placeholder="Aggiungi una nota sui progressi…"
                        className="w-full rounded-lg border border-black/20 px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 focus:outline-none focus:border-black"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleAddNote}
                          disabled={!newNoteText.trim()}
                          className="px-4 py-1.5 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg disabled:opacity-40"
                        >
                          Aggiungi nota
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
