interface PrinciplesViewProps {
  onBackToAnalysis: () => void;
}

const PRINCIPLES = [
  {
    num: '01',
    title: 'Visione costruttiva',
    body: 'Cerchiamo ciò che funziona nelle persone — punti di forza, intenzioni positive plausibili e stili complementari — prima di concentrarci sui problemi.',
  },
  {
    num: '02',
    title: 'Niente lettura del pensiero',
    body: 'Separiamo con chiarezza i FATTI osservabili, le IPOTESI (da verificare) e le DOMANDE aperte per confrontarle con la realtà.',
  },
  {
    num: '03',
    title: 'Niente manipolazione',
    body: 'Evitiamo pressioni, sensi di colpa o tattiche passive-aggressive. Promuoviamo chiarezza, ascolto attivo e accordi equi.',
  },
  {
    num: '04',
    title: 'Praticità lavorativa',
    body: 'Ogni analisi si traduce in un gesto concreto, un aggiustamento di metodo, una bozza pronta e un segnale osservabile di miglioramento.',
  },
];

export function PrinciplesView({ onBackToAnalysis }: PrinciplesViewProps) {
  return (
    <div className="max-w-[680px] mx-auto space-y-10">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-black">
          Principi guida
        </h1>
        <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
          Quattro regole essenziali per leggere le dinamiche professionali con lucidità.
        </p>
      </div>

      <ol className="divide-y divide-black/15 border-t border-b border-black/15">
        {PRINCIPLES.map((principle) => (
          <li key={principle.num} className="py-6 flex items-baseline gap-5">
            <span className="text-xs font-semibold text-black tabular-nums shrink-0 w-6">
              {principle.num}.
            </span>
            <div>
              <h2 className="text-base font-semibold text-black">{principle.title}</h2>
              <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed">{principle.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="pt-2">
        <button
          type="button"
          onClick={onBackToAnalysis}
          className="px-4 py-2 text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-lg transition-colors"
        >
          Torna all’analisi
        </button>
      </div>
    </div>
  );
}
