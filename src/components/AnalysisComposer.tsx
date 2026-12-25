import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import {
  STAKEHOLDER_SCENARIOS,
  TEAM_SCENARIOS,
  type AnalysisInput,
  type GuidedExample,
  type Scenario,
  type ValidationErrors,
} from '../types/peopleLens.ts';

interface AnalysisComposerProps {
  input: AnalysisInput;
  errors: ValidationErrors;
  isLoading: boolean;
  examples: GuidedExample[];
  hasJournalEntries: boolean;
  onChange: (next: AnalysisInput) => void;
  onClearFieldError: (field: keyof ValidationErrors) => void;
  onSubmit: () => void;
  onReset: () => void;
  onSelectExample: (example: GuidedExample) => void;
  onOpenSampleReading: () => void;
}

export function AnalysisComposer({
  input,
  errors,
  isLoading,
  examples,
  hasJournalEntries,
  onChange,
  onClearFieldError,
  onSubmit,
  onReset,
  onSelectExample,
  onOpenSampleReading,
}: AnalysisComposerProps) {
  const [methodExpanded, setMethodExpanded] = useState(
    Boolean(input.currentMethod?.trim() || errors.currentMethod)
  );

  const showMethodField =
    methodExpanded || Boolean(input.currentMethod?.trim()) || Boolean(errors.currentMethod);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const hasContent =
    input.roleContext.trim().length > 0 ||
    input.whatHappened.trim().length > 0 ||
    input.desiredImprovement.trim().length > 0 ||
    (input.currentMethod ?? '').trim().length > 0;

  return (
    <section aria-label="Modulo di analisi" className="w-full max-w-[680px] mx-auto">
      <form
        onSubmit={handleFormSubmit}
        noValidate
        className="bg-transparent border border-black/20 rounded-2xl p-5 sm:p-7 space-y-5"
      >
        {/* Scenario select (compact single line with all 9 scenarios grouped) */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="scenario-select"
              className="block text-xs font-medium text-neutral-700 mb-2 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
            >
              Chi hai davanti
            </label>
            <select
              id="scenario-select"
              name="scenario"
              disabled={isLoading}
              value={input.scenario}
              onChange={(e) => {
                onChange({ ...input, scenario: e.target.value as Scenario });
                if (errors.scenario) onClearFieldError('scenario');
              }}
              className="w-full rounded-lg border border-black/25 px-3.5 py-2.5 text-sm font-medium text-black bg-transparent focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 disabled:opacity-60"
            >
              <optgroup label="Team e operatività" className="bg-white text-black">
                {TEAM_SCENARIOS.map((scenario) => (
                  <option key={scenario} value={scenario} className="bg-white text-black">
                    {scenario}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Partnership, business e professionisti" className="bg-white text-black">
                {STAKEHOLDER_SCENARIOS.map((scenario) => (
                  <option key={scenario} value={scenario} className="bg-white text-black">
                    {scenario}
                  </option>
                ))}
              </optgroup>
            </select>
            {errors.scenario && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-black font-semibold" role="alert">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.scenario}</span>
              </p>
            )}
          </div>

          {hasContent && (
            <button
              type="button"
              onClick={() => {
                setMethodExpanded(false);
                onReset();
              }}
              disabled={isLoading}
              className="self-start sm:self-end py-2.5 text-xs font-medium text-neutral-400 hover:text-neutral-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              Svuota
            </button>
          )}
        </div>

        {/* Field 1 */}
        <div>
          <label
            htmlFor="role-context-input"
            className="block text-xs font-medium text-neutral-700 mb-2 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
          >
            Ruolo e contesto
          </label>
          <textarea
            id="role-context-input"
            name="roleContext"
            rows={2}
            disabled={isLoading}
            value={input.roleContext}
            onChange={(e) => {
              onChange({ ...input, roleContext: e.target.value });
              if (errors.roleContext) onClearFieldError('roleContext');
            }}
            placeholder="Chi è l’interlocutore e in che rapporto lavorate..."
            aria-invalid={Boolean(errors.roleContext)}
            aria-describedby={errors.roleContext ? 'role-context-error' : undefined}
            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-500 bg-transparent leading-relaxed resize-y transition-colors focus:outline-none focus:ring-2 focus:ring-black/10 disabled:opacity-60 ${
              errors.roleContext
                ? 'border-black focus:border-black'
                : 'border-black/25 focus:border-black'
            }`}
          />
          {errors.roleContext && (
            <p
              id="role-context-error"
              className="mt-1.5 flex items-center gap-1.5 text-xs text-black font-semibold"
              role="alert"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.roleContext}</span>
            </p>
          )}
        </div>

        {/* Field 2 */}
        <div>
          <label
            htmlFor="what-happened-input"
            className="block text-xs font-medium text-neutral-700 mb-2 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
          >
            Cosa è successo / Messaggio ricevuto
          </label>
          <textarea
            id="what-happened-input"
            name="whatHappened"
            rows={3}
            disabled={isLoading}
            value={input.whatHappened}
            onChange={(e) => {
              onChange({ ...input, whatHappened: e.target.value });
              if (errors.whatHappened) onClearFieldError('whatHappened');
            }}
            placeholder="Riporta i fatti o incolla il messaggio ricevuto..."
            aria-invalid={Boolean(errors.whatHappened)}
            aria-describedby={errors.whatHappened ? 'what-happened-error' : undefined}
            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-500 bg-transparent leading-relaxed resize-y transition-colors focus:outline-none focus:ring-2 focus:ring-black/10 disabled:opacity-60 ${
              errors.whatHappened
                ? 'border-black focus:border-black'
                : 'border-black/25 focus:border-black'
            }`}
          />
          {errors.whatHappened && (
            <p
              id="what-happened-error"
              className="mt-1.5 flex items-center gap-1.5 text-xs text-black font-semibold"
              role="alert"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.whatHappened}</span>
            </p>
          )}
        </div>

        {/* Field 3 */}
        <div>
          <label
            htmlFor="desired-improvement-input"
            className="block text-xs font-medium text-neutral-700 mb-2 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
          >
            Obiettivo / Miglioramento desiderato
          </label>
          <textarea
            id="desired-improvement-input"
            name="desiredImprovement"
            rows={2}
            disabled={isLoading}
            value={input.desiredImprovement}
            onChange={(e) => {
              onChange({ ...input, desiredImprovement: e.target.value });
              if (errors.desiredImprovement) onClearFieldError('desiredImprovement');
            }}
            placeholder="Cosa vuoi migliorare per te, la relazione o l’azienda..."
            aria-invalid={Boolean(errors.desiredImprovement)}
            aria-describedby={
              errors.desiredImprovement ? 'desired-improvement-error' : undefined
            }
            className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-500 bg-transparent leading-relaxed resize-y transition-colors focus:outline-none focus:ring-2 focus:ring-black/10 disabled:opacity-60 ${
              errors.desiredImprovement
                ? 'border-black focus:border-black'
                : 'border-black/25 focus:border-black'
            }`}
          />
          {errors.desiredImprovement && (
            <p
              id="desired-improvement-error"
              className="mt-1.5 flex items-center gap-1.5 text-xs text-black font-semibold"
              role="alert"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.desiredImprovement}</span>
            </p>
          )}
        </div>

        {/* Progressive disclosure for optional Field 4: Il tuo metodo attuale */}
        <div className="pt-1">
          {!showMethodField ? (
            <button
              type="button"
              onClick={() => setMethodExpanded(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700 hover:text-black transition-colors [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
            >
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              Aggiungi il tuo metodo attuale (per la previsione di attrito)
            </button>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="current-method-input"
                  className="block text-xs font-medium text-neutral-700 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
                >
                  Il tuo metodo attuale (opzionale)
                </label>
                {!(input.currentMethod ?? '').trim() && (
                  <button
                    type="button"
                    onClick={() => setMethodExpanded(false)}
                    className="inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-black [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
                  >
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    Nascondi
                  </button>
                )}
              </div>
              <textarea
                id="current-method-input"
                name="currentMethod"
                rows={2}
                disabled={isLoading}
                value={input.currentMethod ?? ''}
                onChange={(e) => {
                  onChange({ ...input, currentMethod: e.target.value });
                  if (errors.currentMethod) onClearFieldError('currentMethod');
                }}
                placeholder="Es. Mando presentazioni lunghe, vocali su WhatsApp o call senza scaletta..."
                aria-invalid={Boolean(errors.currentMethod)}
                aria-describedby={errors.currentMethod ? 'current-method-error' : undefined}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-500 bg-transparent leading-relaxed resize-y transition-colors focus:outline-none focus:ring-2 focus:ring-black/10 disabled:opacity-60 ${
                  errors.currentMethod
                    ? 'border-black focus:border-black'
                    : 'border-black/25 focus:border-black'
                }`}
              />
              {errors.currentMethod && (
                <p
                  id="current-method-error"
                  className="flex items-center gap-1.5 text-xs text-black font-semibold"
                  role="alert"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.currentMethod}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-black hover:bg-neutral-800 rounded-lg transition-colors duration-150 disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Analisi in corso…</span>
            </>
          ) : (
            <>
              <span>Analizza dinamica</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {/* Quiet inline footer links for guided examples & instant preview */}
      <div className="mt-6 flex flex-col items-center gap-2.5 text-xs text-neutral-500">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <span>Esempi:</span>
          {examples.map((example) => (
            <button
              key={example.id}
              type="button"
              disabled={isLoading}
              onClick={() => {
                onSelectExample(example);
                if (example.input.currentMethod) setMethodExpanded(true);
              }}
              className="text-neutral-600 hover:text-black transition-colors underline underline-offset-4 decoration-black/30 hover:decoration-black whitespace-nowrap disabled:opacity-50"
            >
              {example.label}
            </button>
          ))}
        </div>
        {hasJournalEntries && (
          <button
            type="button"
            onClick={onOpenSampleReading}
            className="font-medium text-black hover:text-neutral-600 whitespace-nowrap"
          >
            Apri lettura di esempio
          </button>
        )}
      </div>
    </section>
  );
}
