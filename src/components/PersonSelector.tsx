import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { PersonRecord } from '../types/peopleLens.ts';

export interface NewPersonDraft {
  name: string;
  role: string;
  team: string;
  label: string;
  photoDataUrl?: string;
}

interface PersonSelectorProps {
  people: PersonRecord[];
  selectedPersonId: string | null;
  autoSaveEnabled: boolean;
  disabled?: boolean;
  onSelectPerson: (personId: string | null) => void;
  onToggleAutoSave: (enabled: boolean) => void;
  onCreatePerson: (draft: NewPersonDraft) => PersonRecord;
}

export function PersonSelector({
  people,
  selectedPersonId,
  autoSaveEnabled,
  disabled,
  onSelectPerson,
  onToggleAutoSave,
  onCreatePerson,
}: PersonSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [draft, setDraft] = useState<NewPersonDraft>({
    name: '',
    role: '',
    team: '',
    label: '',
  });
  const [createError, setCreateError] = useState<string | null>(null);

  const selectedPerson = people.find((p) => p.id === selectedPersonId) ?? null;

  const filteredPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return people;
    return people.filter((p) =>
      [p.name, p.role, p.team, p.label].join(' ').toLowerCase().includes(q)
    );
  }, [people, searchQuery]);

  const handleCreate = () => {
    const cleanName = draft.name.trim();
    if (!cleanName) {
      setCreateError('Inserisci almeno il nome o un alias.');
      return;
    }
    const created = onCreatePerson({
      name: cleanName,
      role: draft.role.trim(),
      team: draft.team.trim(),
      label: draft.label.trim(),
    });
    onSelectPerson(created.id);
    setDraft({ name: '', role: '', team: '', label: '' });
    setCreateError(null);
    setIsCreating(false);
    setSearchQuery('');
    setShowDropdown(false);
  };

  return (
    <div className="w-full max-w-[680px] mx-auto space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label
          htmlFor="person-selector-search"
          className="text-xs font-medium text-neutral-700 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]"
        >
          Collaboratore di riferimento
        </label>

        <div className="flex items-center gap-4">
          {selectedPerson && (
            <label className="inline-flex items-center gap-1.5 text-xs text-neutral-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSaveEnabled}
                onChange={(e) => onToggleAutoSave(e.target.checked)}
                disabled={disabled}
                className="accent-black rounded"
              />
              <span>Salva automaticamente nello storico</span>
            </label>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setIsCreating((prev) => !prev);
              setShowDropdown(false);
              setCreateError(null);
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-black underline underline-offset-2 hover:text-neutral-600 whitespace-nowrap disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Nuova persona
          </button>
        </div>
      </div>

      {/* Selected person or compact search/select input */}
      {!isCreating && (
        <div className="relative">
          {selectedPerson && !showDropdown ? (
            <div className="flex items-center justify-between gap-3 bg-transparent border border-black/25 rounded-xl px-4 py-2.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setSearchQuery('');
                  setShowDropdown(true);
                }}
                className="flex-1 min-w-0 text-left"
              >
                <span className="text-sm font-semibold text-black">
                  {selectedPerson.name}
                </span>
                {(selectedPerson.role || selectedPerson.team || selectedPerson.label) && (
                  <span className="ml-2 text-xs text-neutral-500">
                    {[selectedPerson.role, selectedPerson.team, selectedPerson.label]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                )}
              </button>
              <button
                type="button"
                aria-label="Rimuovi persona selezionata"
                disabled={disabled}
                onClick={() => onSelectPerson(null)}
                className="text-neutral-400 hover:text-black p-1 rounded"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="person-selector-search"
                type="search"
                disabled={disabled}
                value={searchQuery}
                onFocus={() => setShowDropdown(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                }}
                placeholder="Cerca collaboratore (opzionale)…"
                className="w-full rounded-xl border border-black/25 bg-transparent pl-10 pr-4 py-2.5 text-sm text-black placeholder:text-neutral-500 focus:outline-none focus:border-black"
              />
            </div>
          )}

          {showDropdown && (
            <div
              role="listbox"
              aria-label="Elenco persone"
              className="absolute z-20 mt-1.5 w-full bg-white border border-black/20 rounded-xl shadow-[0_12px_28px_rgba(0,0,0,0.12)] overflow-hidden"
            >
              <div className="max-h-56 overflow-y-auto divide-y divide-black/10">
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedPersonId === null}
                  onClick={() => {
                    onSelectPerson(null);
                    setShowDropdown(false);
                    setSearchQuery('');
                  }}
                  className="w-full text-left px-4 py-2.5 text-xs text-neutral-500 hover:bg-neutral-50"
                >
                  Nessuna persona collegata
                </button>
                {filteredPeople.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    role="option"
                    aria-selected={person.id === selectedPersonId}
                    onClick={() => {
                      onSelectPerson(person.id);
                      setShowDropdown(false);
                      setSearchQuery('');
                    }}
                    className={`w-full text-left px-4 py-2.5 hover:bg-neutral-50 flex flex-wrap items-baseline justify-between gap-2 ${
                      person.id === selectedPersonId ? 'bg-neutral-100' : ''
                    }`}
                  >
                    <span className="text-sm font-medium text-black">{person.name}</span>
                    <span className="text-xs text-neutral-500">
                      {[person.role, person.team].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                ))}
                {filteredPeople.length === 0 && (
                  <p className="px-4 py-3 text-xs text-neutral-500">
                    Nessuna persona trovata.
                  </p>
                )}
              </div>
              <div className="border-t border-black/10 px-4 py-2 flex items-center justify-between bg-neutral-50">
                <button
                  type="button"
                  onClick={() => {
                    setDraft((prev) => ({ ...prev, name: searchQuery.trim() }));
                    setIsCreating(true);
                    setShowDropdown(false);
                  }}
                  className="text-xs font-medium text-black underline underline-offset-2 hover:text-neutral-600"
                >
                  + Nuova persona{searchQuery.trim() ? ` «${searchQuery.trim()}»` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDropdown(false)}
                  className="text-xs text-neutral-500 hover:text-black"
                >
                  Chiudi
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Inline quick creation form */}
      {isCreating && (
        <div className="bg-transparent border border-black/25 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-person-name" className="block text-xs text-neutral-700 mb-1 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]">
                Nome e cognome *
              </label>
              <input
                id="new-person-name"
                type="text"
                value={draft.name}
                onChange={(e) => {
                  setDraft({ ...draft, name: e.target.value });
                  setCreateError(null);
                }}
                placeholder="Es. Laura Bianchi"
                className="w-full rounded-lg border border-black/25 px-3 py-2 text-sm text-black bg-transparent placeholder:text-neutral-500 focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label htmlFor="new-person-role" className="block text-xs text-neutral-700 mb-1 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]">
                Ruolo
              </label>
              <input
                id="new-person-role"
                type="text"
                value={draft.role}
                onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                placeholder="Es. CEO, Notaio, PM"
                className="w-full rounded-lg border border-black/25 px-3 py-2 text-sm text-black bg-transparent placeholder:text-neutral-500 focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label htmlFor="new-person-team" className="block text-xs text-neutral-700 mb-1 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]">
                Settore di lavoro
              </label>
              <input
                id="new-person-team"
                type="text"
                value={draft.team}
                onChange={(e) => setDraft({ ...draft, team: e.target.value })}
                placeholder="Es. Finanza, Prodotto"
                className="w-full rounded-lg border border-black/25 px-3 py-2 text-sm text-black bg-transparent placeholder:text-neutral-500 focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label htmlFor="new-person-label" className="block text-xs text-neutral-700 mb-1 [text-shadow:0_0_12px_rgba(255,255,255,0.95)]">
                Etichetta libera
              </label>
              <input
                id="new-person-label"
                type="text"
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                placeholder="Es. Partnership chiave"
                className="w-full rounded-lg border border-black/25 px-3 py-2 text-sm text-black bg-transparent placeholder:text-neutral-500 focus:outline-none focus:border-black"
              />
            </div>
          </div>
          {createError && (
            <p className="text-xs font-medium text-black" role="alert">
              {createError}
            </p>
          )}
          <div className="flex items-center justify-end gap-2 pt-1">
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
              onClick={handleCreate}
              className="px-4 py-1.5 text-xs font-medium text-white bg-black hover:bg-neutral-800 rounded-lg"
            >
              Crea scheda
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
