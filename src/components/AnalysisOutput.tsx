import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  FolderCheck,
  FolderPlus,
  RefreshCw,
} from 'lucide-react';
import type {
  FrictionRisk,
  PersonRecord,
  RelationalAnalysis,
  Scenario,
  ScriptTone,
} from '../types/peopleLens.ts';
import { formatScriptForCopy } from '../utils/peopleLens.ts';

type ReadingTab = 'profilo' | 'schede' | 'bozza' | 'tutto';

function riskTextClass(risk: FrictionRisk): string {
  if (risk === 'Alto') return 'text-black font-semibold font-semibold';
  if (risk === 'Medio') return 'text-neutral-700 font-semibold';
  return 'text-neutral-600 font-semibold';
}

interface AnalysisOutputProps {
  analysis: RelationalAnalysis;
  scenario: Scenario;
  isLoading: boolean;
  errorMessage: string | null;
  isSaved: boolean;
  hasJournalEntries: boolean;
  selectedPerson: PersonRecord | null;
  people: PersonRecord[];
  isSavedInArchive: boolean;
  usedHistoricalContext: boolean;
  onEditInput: () => void;
  onRetry: () => void;
  onSaveToJournal: (title: string, initialNote: string) => void;
  onSaveToArchive: (personId: string) => void;
  onOpenJournal: () => void;
  onOpenArchive: () => void;
  onOpenSampleReading: () => void;
}

export function AnalysisOutput({
  analysis,
  scenario,
  isLoading,
  errorMessage,
  isSaved,
  hasJournalEntries,
  selectedPerson,
  people,
  isSavedInArchive,
  usedHistoricalContext,
  onEditInput,
  onRetry,
  onSaveToJournal,
  onSaveToArchive,
  onOpenJournal,
  onOpenArchive,
  onOpenSampleReading,
}: AnalysisOutputProps) {
  const hasStrategicInsights = Boolean(
    analysis.profiloInterlocutore || analysis.previsioneMetodo
  );
  const [activeTab, setActiveTab] = useState<ReadingTab>(
    hasStrategicInsights ? 'profilo' : 'schede'
  );
  const [tone, setTone] = useState<ScriptTone>('collaborativa');
  const [copied, setCopied] = useState(false);
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [showArchivePicker, setShowArchivePicker] = useState(false);
  const [archivePersonChoice, setArchivePersonChoice] = useState(
    selectedPerson?.id ?? people[0]?.id ?? ''
  );
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNote, setDraftNote] = useState('');

  const handleCopy = async () => {
    const activeDraft =
      tone === 'collaborativa'
        ? analysis.bozzaMessaggio.collaborativa
        : analysis.bozzaMessaggio.diretta;
    const text = formatScriptForCopy(activeDraft);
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
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmSave = () => {
    const cleanTitle = draftTitle.trim();
    if (!cleanTitle) return;
    onSaveToJournal(cleanTitle, draftNote.trim());
    setShowSaveBar(false);
    setDraftNote('');
  };

  if (isLoading) {
    return (
      <section aria-live="polite" aria-busy="true" className="max-w-[740px] mx-auto py-10 space-y-6">
        <p className="text-sm text-neutral-600 text-center">
          Lettura in corso: separazione di fatti, ipotesi e metodo consigliato…
        </p>
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-white border border-black/15 rounded-xl" />
          <div className="h-36 bg-white border border-black/15 rounded-xl" />
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section
        role="alert"
        className="max-w-[680px] mx-auto bg-white border border-black rounded-2xl p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-black font-semibold shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-3 flex-1 min-w-0">
            <h2 className="text-base font-semibold text-black">
              Impossibile completare l’analisi
            </h2>
            <p className="text-sm text-neutral-700 leading-relaxed">{errorMessage}</p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Riprova
              </button>
              <button
                type="button"
                onClick={onEditInput}
                className="px-4 py-2 text-sm font-medium text-neutral-700 border border-black/20 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Modifica dati
              </button>
              {hasJournalEntries && (
                <button
                  type="button"
                  onClick={onOpenSampleReading}
                  className="text-sm font-medium text-black hover:text-neutral-600 whitespace-nowrap"
                >
                  Apri lettura salvata
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeDraft =
    tone === 'collaborativa'
      ? analysis.bozzaMessaggio.collaborativa
      : analysis.bozzaMessaggio.diretta;

  const tabs: { id: ReadingTab; label: string }[] = [
    ...(hasStrategicInsights ? [{ id: 'profilo' as const, label: 'Profilo e metodo' }] : []),
    { id: 'schede', label: 'Le 6 schede' },
    { id: 'bozza', label: 'Bozza' },
    { id: 'tutto', label: 'Tutto' },
  ];

  const showProfileSection = activeTab === 'profilo' || activeTab === 'tutto';
  const showSixCards = activeTab === 'schede' || activeTab === 'tutto';
  const showDraftStandalone = activeTab === 'bozza';

  return (
    <section aria-label="Risultato analisi relazionale" className="max-w-[780px] mx-auto space-y-8">
      {/* Quiet top reading bar */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onEditInput}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Modifica dati
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isSavedInArchive ? (
              <button
                type="button"
                onClick={onOpenArchive}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-black hover:text-neutral-600 transition-colors whitespace-nowrap"
              >
                <FolderCheck className="w-4 h-4" aria-hidden="true" />
                Salvato nello storico
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (selectedPerson) {
                    onSaveToArchive(selectedPerson.id);
                    return;
                  }
                  setArchivePersonChoice(people[0]?.id ?? '');
                  setShowArchivePicker((prev) => !prev);
                  setShowSaveBar(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-neutral-900 border border-black/20 hover:bg-white rounded-lg transition-colors whitespace-nowrap"
              >
                <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Salva nello storico
              </button>
            )}

            {isSaved ? (
              <button
                type="button"
                onClick={onOpenJournal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-black hover:text-neutral-600 transition-colors whitespace-nowrap"
              >
                <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                Salvato nel diario
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(analysis.titoloSuggerito);
                  setDraftNote('');
                  setShowSaveBar(true);
                  setShowArchivePicker(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-neutral-900 border border-black/20 hover:bg-white rounded-lg transition-colors whitespace-nowrap"
              >
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                Salva nel diario
              </button>
            )}
          </div>
        </div>

        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-black">
            {analysis.titoloSuggerito}
          </h1>
          <p className="mt-1.5 text-xs text-neutral-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{scenario}</span>
            {selectedPerson && (
              <>
                <span aria-hidden="true">·</span>
                <span>{selectedPerson.name}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Canale: {analysis.bozzaMessaggio.canaleSuggerito}</span>
            {analysis.previsioneMetodo && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Rischio attrito:{' '}
                  <span className={riskTextClass(analysis.previsioneMetodo.rischioAttrito)}>
                    {analysis.previsioneMetodo.rischioAttrito}
                  </span>
                </span>
              </>
            )}
            {usedHistoricalContext && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-black font-medium">Aggiornata con storico</span>
              </>
            )}
          </p>
        </div>

        {/* Inline archive person picker (only when no person was pre-selected) */}
        {showArchivePicker && !isSavedInArchive && (
          <div className="bg-white border border-black/20 rounded-xl p-4 sm:p-5 flex flex-wrap items-end justify-between gap-3">
            {people.length > 0 ? (
              <>
                <div className="flex-1 min-w-[200px]">
                  <label
                    htmlFor="archive-save-person"
                    className="block text-xs font-medium text-neutral-600 mb-1"
                  >
                    Collega a una persona in archivio
                  </label>
                  <select
                    id="archive-save-person"
                    value={archivePersonChoice}
                    onChange={(e) => setArchivePersonChoice(e.target.value)}
                    className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black bg-white focus:outline-none focus:border-black"
                  >
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.role ? ` — ${p.role}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowArchivePicker(false)}
                    className="px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-black"
                  >
                    Annulla
                  </button>
                  <button
                    type="button"
                    disabled={!archivePersonChoice}
                    onClick={() => {
                      if (!archivePersonChoice) return;
                      onSaveToArchive(archivePersonChoice);
                      setShowArchivePicker(false);
                    }}
                    className="px-4 py-1.5 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg disabled:opacity-50"
                  >
                    Salva
                  </button>
                </div>
              </>
            ) : (
              <div className="w-full flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-600">
                <span>Nessuna persona in archivio. Creane una per salvare lo storico.</span>
                <button
                  type="button"
                  onClick={onOpenArchive}
                  className="font-medium text-black hover:text-neutral-600"
                >
                  Apri archivio
                </button>
              </div>
            )}
          </div>
        )}

        {/* Inline save panel */}
        {showSaveBar && !isSaved && (
          <div className="bg-white border border-black/20 rounded-xl p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="journal-save-title"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Titolo nel diario
                </label>
                <input
                  id="journal-save-title"
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black focus:outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="journal-save-note"
                  className="block text-xs font-medium text-neutral-600 mb-1"
                >
                  Nota iniziale (opzionale)
                </label>
                <input
                  id="journal-save-note"
                  type="text"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Es. Invio domani mattina"
                  className="w-full rounded-lg border border-black/20 px-3 py-2 text-sm text-black placeholder:text-neutral-400 focus:outline-none focus:border-black"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveBar(false)}
                className="px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-black"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={!draftTitle.trim()}
                className="px-4 py-1.5 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg disabled:opacity-50"
              >
                Conferma
              </button>
            </div>
          </div>
        )}

        {/* Calm underline focus tabs */}
        <div
          role="tablist"
          aria-label="Sezioni dell’analisi"
          className="flex items-center gap-6 border-b border-black/20 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black ${
                  selected ? 'text-black' : 'text-neutral-500 hover:text-black'
                }`}
              >
                {tab.label}
                {selected && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-black"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused View: Profilo e metodo */}
      {showProfileSection && (
        <div className="bg-white border border-black/15 rounded-2xl p-6 sm:p-9 space-y-8">
          {analysis.domandeMancanti.length > 0 && (
            <div className="pb-7 border-b border-black/10">
              <h2 className="text-xs font-semibold text-neutral-700 font-medium">
                Dettagli utili da chiarire
              </h2>
              <ul className="mt-2.5 space-y-1.5 list-disc pl-5 text-sm text-neutral-900">
                {analysis.domandeMancanti.map((question, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {question}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.fattiRilevati.length > 0 && (
            <div className="pb-7 border-b border-black/10">
              <h2 className="text-xs font-semibold text-neutral-500">
                Fatti riportati (senza interpretazioni)
              </h2>
              <ul className="mt-2.5 space-y-1.5 list-disc pl-5 text-sm text-neutral-700">
                {analysis.fattiRilevati.map((fact, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.profiloInterlocutore && (
            <article className="space-y-5">
              <div>
                <h2 className="text-base font-semibold text-black">
                  Chi hai davanti e leve boost (ipotesi)
                </h2>
                <p className="mt-1 text-sm font-medium text-black">
                  {analysis.profiloInterlocutore.stileProbabile}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {analysis.profiloInterlocutore.premessa}
                </p>
              </div>

              {analysis.profiloInterlocutore.leveDiFiducia.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-neutral-500 mb-2">
                    Cosa costruisce fiducia subito
                  </h3>
                  <ul className="space-y-1.5 text-sm text-neutral-700 list-disc pl-5">
                    {analysis.profiloInterlocutore.leveDiFiducia.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.profiloInterlocutore.aspettiBoost.length > 0 && (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  {analysis.profiloInterlocutore.aspettiBoost.map((boost, idx) => (
                    <div key={idx}>
                      <dt className="text-xs font-semibold text-black">{boost.ambito}</dt>
                      <dd className="mt-1 text-sm text-neutral-700 leading-relaxed">
                        {boost.leva}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </article>
          )}

          {analysis.previsioneMetodo && (
            <article className="pt-8 border-t border-black/10 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-black">
                  Previsione sul metodo attuale
                </h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Rischio attrito:{' '}
                  <span className={riskTextClass(analysis.previsioneMetodo.rischioAttrito)}>
                    {analysis.previsioneMetodo.rischioAttrito}
                  </span>
                </p>
                <p className="mt-2.5 text-sm text-neutral-700 leading-relaxed">
                  {analysis.previsioneMetodo.sintesiRischio}
                </p>
              </div>

              {analysis.previsioneMetodo.perchePuoFallire.length > 0 && (
                <ol className="divide-y divide-black/10">
                  {analysis.previsioneMetodo.perchePuoFallire.map((item, idx) => (
                    <li key={idx} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                      <p className="text-sm font-semibold text-black">{item.attrito}</p>
                      {item.segnaleAnticipo && (
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          <span className="font-medium text-neutral-900">Segnale:</span>{' '}
                          {item.segnaleAnticipo}
                        </p>
                      )}
                      {item.aggiustamento && (
                        <p className="text-xs text-black leading-relaxed">
                          <span className="font-semibold">Aggiustamento:</span>{' '}
                          {item.aggiustamento}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}

              <div className="pt-4 border-t border-black/10">
                <p className="text-xs font-semibold text-neutral-500">Metodo consigliato</p>
                <p className="mt-1 text-sm text-black leading-relaxed">
                  {analysis.previsioneMetodo.metodoConsigliato}
                </p>
              </div>
            </article>
          )}
        </div>
      )}

      {/* Focused View: Le 6 schede (clean hairline editorial flow) */}
      {showSixCards && (
        <div className="bg-white border border-black/15 rounded-2xl p-6 sm:p-9 divide-y divide-black/10">
          {/* 01 */}
          <article className="pb-8">
            <h3 className="text-[15px] font-semibold text-black">
              <span className="text-black tabular-nums mr-1">01.</span>{' '}
              Cosa c’è di positivo / Risorse in gioco
            </h3>
            <p className="mt-3 text-sm text-neutral-700 leading-relaxed">
              {analysis.positivoERisorse.sintesi}
            </p>
            {analysis.positivoERisorse.punti.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-sm text-neutral-700 list-disc pl-5">
                {analysis.positivoERisorse.punti.map((point, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {point}
                  </li>
                ))}
              </ul>
            )}
          </article>

          {/* 02 */}
          <article className="py-8">
            <h3 className="text-[15px] font-semibold text-black">
              <span className="text-black tabular-nums mr-1">02.</span>{' '}
              Bisogni e prospettiva dell’altro (ipotesi)
            </h3>
            <p className="mt-2 text-xs text-neutral-700 font-medium">{analysis.bisogniEProspettiva.premessa}</p>
            <dl className="mt-4 space-y-3.5">
              {analysis.bisogniEProspettiva.ipotesi.map((item, idx) => (
                <div key={idx}>
                  <dt className="text-sm font-semibold text-black">{item.bisogno}</dt>
                  <dd className="mt-0.5 text-sm text-neutral-600 leading-relaxed">
                    {item.spiegazione}
                  </dd>
                </div>
              ))}
            </dl>
          </article>

          {/* 03 */}
          <article className="py-8">
            <h3 className="text-[15px] font-semibold text-black">
              <span className="text-black tabular-nums mr-1">03.</span>{' '}
              Opportunità di miglioramento per il lavoro
            </h3>
            <p className="mt-3 text-sm text-neutral-700 leading-relaxed">
              {analysis.opportunitaMiglioramento.sintesi}
            </p>
            {analysis.opportunitaMiglioramento.impatti.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-sm text-neutral-700 list-disc pl-5">
                {analysis.opportunitaMiglioramento.impatti.map((impact, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {impact}
                  </li>
                ))}
              </ul>
            )}
          </article>

          {/* 04 */}
          <article className="py-8">
            <h3 className="text-[15px] font-semibold text-black">
              <span className="text-black tabular-nums mr-1">04.</span>{' '}
              Azione concreta / Domande da fare
            </h3>
            <ol className="mt-4 space-y-4">
              {analysis.azioniEDomande.map((item, idx) => (
                <li key={idx}>
                  <p className="text-xs text-neutral-500">
                    <span className="tabular-nums">{idx + 1}</span>
                    <span aria-hidden="true" className="mx-1.5">
                      ·
                    </span>
                    <span className="font-semibold text-black">{item.tipo}</span>
                  </p>
                  <p className="mt-1 text-sm font-medium text-black leading-relaxed">
                    {item.testo}
                  </p>
                  {item.obiettivo && (
                    <p className="mt-0.5 text-xs text-neutral-500">Scopo: {item.obiettivo}</p>
                  )}
                </li>
              ))}
            </ol>
          </article>

          {/* 05 */}
          <article className="py-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-black">
                <span className="text-black tabular-nums mr-1">05.</span>{' '}
                Bozza di messaggio / script
              </h3>
              <div className="flex items-center gap-2.5">
                <div
                  className="inline-flex items-center p-0.5 bg-neutral-100 rounded-lg"
                  role="group"
                  aria-label="Tono della bozza"
                >
                  {(['collaborativa', 'diretta'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={tone === t}
                      onClick={() => {
                        setTone(t);
                        setCopied(false);
                      }}
                      className={`px-3 py-1 text-xs font-medium rounded-md capitalize whitespace-nowrap ${
                        tone === t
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
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-black hover:bg-neutral-800 rounded-lg whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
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

            <div className="mt-4 bg-neutral-50 rounded-xl p-5 space-y-2">
              {activeDraft.oggetto && (
                <p className="text-xs text-neutral-600 pb-2 border-b border-black/10">
                  <span className="font-semibold text-neutral-900">Oggetto:</span>{' '}
                  {activeDraft.oggetto}
                </p>
              )}
              <p className="text-sm text-black leading-relaxed whitespace-pre-wrap">
                {activeDraft.testo}
              </p>
            </div>
          </article>

          {/* 06 */}
          <article className="pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-black">
                <span className="text-black tabular-nums mr-1">06.</span>{' '}
                Segnale di successo
              </h3>
              <span className="text-xs text-neutral-500">{analysis.segnaleSuccesso.orizzonte}</span>
            </div>
            <p className="mt-2.5 text-sm text-neutral-700 leading-relaxed">
              {analysis.segnaleSuccesso.indicatore}
            </p>
          </article>
        </div>
      )}

      {/* Focused Standalone View: Bozza pronta */}
      {showDraftStandalone && (
        <div className="bg-white border border-black/15 rounded-2xl p-6 sm:p-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center p-0.5 bg-neutral-100 rounded-lg"
              role="group"
              aria-label="Tono della bozza"
            >
              {(['collaborativa', 'diretta'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tone === t}
                  onClick={() => {
                    setTone(t);
                    setCopied(false);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap ${
                    tone === t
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
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-black hover:bg-neutral-800 rounded-lg whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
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

          <div className="bg-neutral-50 rounded-xl p-6 space-y-3">
            {activeDraft.oggetto && (
              <p className="text-xs text-neutral-600 pb-2.5 border-b border-black/10">
                <span className="font-semibold text-neutral-900">Oggetto:</span>{' '}
                {activeDraft.oggetto}
              </p>
            )}
            <p className="text-[15px] text-black leading-relaxed whitespace-pre-wrap">
              {activeDraft.testo}
            </p>
          </div>

          <div className="pt-4 border-t border-black/10">
            <p className="text-xs text-neutral-500">
              Segnale di successo · {analysis.segnaleSuccesso.orizzonte}
            </p>
            <p className="mt-1 text-sm text-neutral-700 leading-relaxed">
              {analysis.segnaleSuccesso.indicatore}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
