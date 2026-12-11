import React, { useMemo, useState } from 'react';
import { Monitor, Search, X } from 'lucide-react';
import medicinesData from '../../data/medicines.json';
import type { MedicineItem } from '../../types/clinical';

interface MedicineDatabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MEDICINES = medicinesData as MedicineItem[];

export const MedicineDatabaseModal: React.FC<MedicineDatabaseModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MEDICINES.filter((m) => !m.estPerime);
    return MEDICINES.filter(
      (m) =>
        !m.estPerime &&
        (m.nom.toLowerCase().includes(q) ||
          m.indication.toLowerCase().includes(q) ||
          m.posologie.toLowerCase().includes(q)),
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div className="flex items-center gap-2">
            <Monitor className="h-5 w-5 text-sky-700" />
            <h2 className="text-base font-bold text-slate-900">Médicaments OMS</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3.5 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chercher (ASAQ, Paracétamol, HTA)..."
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.map((med) => (
            <div key={med.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {med.nom} · <span className="font-mono text-teal-800">{med.dosage}</span>
                </h3>
                <span className="text-xs text-slate-500">{med.forme}</span>
              </div>
              <div className="text-xs text-slate-700">
                <strong>Indication :</strong> {med.indication}
              </div>
              <div className="text-xs text-slate-700">
                <strong>Dose :</strong> {med.posologie}
              </div>
              <div className="text-xs font-medium text-red-700">
                <strong>À éviter :</strong> {med.contreIndications}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">Aucun résultat.</p>
          )}
        </div>
      </div>
    </div>
  );
};
