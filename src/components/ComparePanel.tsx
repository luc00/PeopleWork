import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { PersonAnalysisRecord, PersonRecord } from '../types/peopleLens.ts';
import { buildComparisonSummary } from '../utils/archive.ts';
import { formatItalianDate } from '../utils/peopleLens.ts';

interface ComparePanelProps {
  people: PersonRecord[];
  analyses: PersonAnalysisRecord[];
  initialLeftId?: string;
  initialRightId?: string;
  onClose: () => void;
}

export function ComparePanel({
  people,
  analyses,
  initialLeftId,
  initialRightId,
  onClose,
}: ComparePanelProps) {
  const sorted = useMemo(
    () =>
      [...analyses].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [analyses]
  );

  const [leftId, setLeftId] = useState<string>(initialLeftId ?? sorted[1]?.id ?? sorted[0]?.id ?? '');
  const [rightId, setRightId] = useState<string>(initialRightId ?? sorted[0]?.id ?? '');

  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const leftRec = sorted.find((r) => r.id === leftId) ?? null;
  const rightRec = sorted.find((r) => r.id === rightId) ?? null;
  const leftPerson = leftRec ? peopleById.get(leftRec.personId) ?? null : null;
  const rightPerson = rightRec ? peopleById.get(rightRec.personId) ?? null : null;

  const summary =
    leftRec && rightRec && leftPerson && rightPerson
      ? buildComparisonSummary(leftPerson, leftRec, rightPerson, rightRec)
      : null;

  const formatOptionLabel = (rec: PersonAnalysisRecord) => {
    const personName = peopleById.get(rec.personId)?.name ?? 'Persona';
    return `${personName} · ${rec.scenario} · ${formatItalianDate(rec.createdAt)} (${rec.analysis.titoloSuggerito})`;
  };

  return (
    <section aria-label="Confronta analisi" className="max-w-[1040px] mx-auto space-y-8">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-black"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Torna all’archivio
        </button>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-black">
          Confronta analisi
        </h1>
        <p className="text-sm text-neutral-600">
          Affianca due analisi della stessa persona (prima e dopo) oppure due persone diverse.
        </p>
      </div>

      {sorted.length < 2 ? (
        <div className="py-12 border-t border-black/20 text-sm text-neutral-600">
          Servono almeno due analisi salvate nello storico per avviare un confronto.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="compare-left" className="block text-xs font-medium text-neutral-500 mb-1.5">
                Analisi A
              </label>
              <select
                id="compare-left"
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
                className="w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-sm text-black focus:outline-none focus:border-black"
              >
                {sorted.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {formatOptionLabel(rec)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="compare-right" className="block text-xs font-medium text-neutral-500 mb-1.5">
                Analisi B
              </label>
              <select
                id="compare-right"
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
                className="w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-sm text-black focus:outline-none focus:border-black"
              >
                {sorted.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {formatOptionLabel(rec)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {summary && leftRec && rightRec && leftPerson && rightPerson && (
            <>
              {/* Synthesis strip */}
              <div className="bg-white border border-black/15 rounded-2xl p-6 space-y-4">
                <h2 className="text-sm font-semibold text-black">
                  {summary.samePerson
                    ? 'Cambiamenti nel tempo'
                    : 'Punti in comune e complementarietà'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-neutral-700">
                  <p>{summary.styleComparison}</p>
                  <p>{summary.riskShift}</p>
                </div>
                {summary.sharedNeeds.length > 0 && (
                  <p className="text-xs text-neutral-600">
                    <span className="font-semibold text-neutral-900">Bisogni condivisi:</span>{' '}
                    {summary.sharedNeeds.join(', ')}
                  </p>
                )}
                {summary.complementaryStrengths.length > 0 && (
                  <div className="pt-3 border-t border-black/10">
                    <p className="text-xs font-semibold text-neutral-500 mb-2">
                      Punti di forza evidenziati
                    </p>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-neutral-700 list-disc pl-5">
                      {summary.complementaryStrengths.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Parallel comparison columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {[
                  { person: leftPerson, rec: leftRec, tag: 'A' },
                  { person: rightPerson, rec: rightRec, tag: 'B' },
                ].map(({ person, rec, tag }) => (
                  <article
                    key={`${tag}-${rec.id}`}
                    className="bg-white border border-black/15 rounded-2xl p-6 divide-y divide-black/10 flex flex-col"
                  >
                    <div className="pb-4">
                      <p className="text-xs text-neutral-500 tabular-nums">
                        {tag} · {rec.scenario} · {formatItalianDate(rec.createdAt)}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-black">
                        {person.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        {rec.analysis.titoloSuggerito}
                      </p>
                    </div>

                    <div className="py-4 text-sm space-y-2">
                      <p className="text-xs font-medium text-neutral-500">Stile e rischio</p>
                      <p className="text-black font-medium">
                        {rec.analysis.profiloInterlocutore?.stileProbabile ?? 'Non registrato'}
                      </p>
                      {rec.analysis.previsioneMetodo && (
                        <p className="text-xs text-neutral-600">
                          Rischio attrito:{' '}
                          <span className="font-semibold text-black">
                            {rec.analysis.previsioneMetodo.rischioAttrito}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="py-4 text-sm space-y-1">
                      <p className="text-xs font-medium text-neutral-500">01. Positivo / Risorse</p>
                      <p className="text-neutral-700 leading-relaxed">
                        {rec.analysis.positivoERisorse.sintesi}
                      </p>
                    </div>

                    <div className="py-4 text-sm space-y-1">
                      <p className="text-xs font-medium text-neutral-500">02. Bisogni (ipotesi)</p>
                      <p className="text-neutral-700 leading-relaxed">
                        {rec.analysis.bisogniEProspettiva.ipotesi.map((i) => i.bisogno).join(', ')}
                      </p>
                    </div>

                    <div className="py-4 text-sm space-y-1">
                      <p className="text-xs font-medium text-neutral-500">03. Opportunità</p>
                      <p className="text-neutral-700 leading-relaxed">
                        {rec.analysis.opportunitaMiglioramento.sintesi}
                      </p>
                    </div>

                    <div className="py-4 text-sm space-y-1">
                      <p className="text-xs font-medium text-neutral-500">06. Segnale di successo</p>
                      <p className="text-neutral-700 leading-relaxed">
                        {rec.analysis.segnaleSuccesso.indicatore}
                      </p>
                    </div>

                    {rec.outcomeNote && (
                      <div className="pt-4 text-sm space-y-1">
                        <p className="text-xs font-medium text-neutral-500">Esito / Note</p>
                        <p className="text-neutral-900 leading-relaxed">{rec.outcomeNote}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
