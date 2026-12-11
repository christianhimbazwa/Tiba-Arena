import React, { useState } from 'react';
import { Lightbulb, Volume2, X } from 'lucide-react';
import type { ClinicalCase } from '../../types/clinical';
import { soundEngine } from '../../utils/sound';

interface TutorModalProps {
  clinicalCase: ClinicalCase;
  actionsDone: string[];
  revealedClueIds: string[];
}

export const TutorCoachWidget: React.FC<TutorModalProps> = ({
  clinicalCase,
  actionsDone,
  revealedClueIds,
}) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const getOfflineTutorHint = () => {
    const criticalRemaining = clinicalCase.elementsCaches.find(
      (c) => c.indiceCritique && !revealedClueIds.includes(c.id),
    );
    if (criticalRemaining) {
      return `Demande d’abord : « ${criticalRemaining.question} »`;
    }
    const anyRemaining = clinicalCase.elementsCaches.find(
      (c) => !revealedClueIds.includes(c.id),
    );
    if (anyRemaining) {
      return `Vérifie ceci : « ${anyRemaining.question} »`;
    }
    if (clinicalCase.mode === 'calcul' && clinicalCase.calcul) {
      return `Calcule la dose selon le poids (${clinicalCase.patient.poidsKg} kg).`;
    }
    if (clinicalCase.mode === 'officine') {
      return 'Vérifie la date sur la boîte et les allergies.';
    }
    if (clinicalCase.mode === 'urgence') {
      return 'Agis vite : sécurise les constantes avant de traiter.';
    }
    return 'Croise les constantes et les réponses avant de décider.';
  };

  const requestHint = async () => {
    setOpen(true);
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (isOffline) {
      const offlineHint = getOfflineTutorHint();
      setHint(offlineHint);
      soundEngine.speak(offlineHint, { pitch: 1.05 });
      return;
    }

    setLoading(true);
    const remaining = clinicalCase.elementsCaches
      .filter((c) => !revealedClueIds.includes(c.id))
      .map((c) => c.question);

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 3500);
      const resp = await fetch('/api/tutor-hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          caseSummary: `${clinicalCase.titre}`,
          actionsDone,
          remainingObjectives: remaining,
        }),
      });
      window.clearTimeout(timer);
      const data = (await resp.json()) as { hint?: string; error?: string };
      const finalHint = data.hint || getOfflineTutorHint();
      setHint(finalHint);
      soundEngine.speak(finalHint, { pitch: 1.05 });
    } catch {
      const offlineHint = getOfflineTutorHint();
      setHint(offlineHint);
      soundEngine.speak(offlineHint, { pitch: 1.05 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={requestHint}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 transition-colors"
      >
        <Lightbulb className="h-4 w-4 text-sky-700" />
        <span>Indice tuteur</span>
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-sky-200 bg-white p-3.5 flex items-start gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-teal-50 flex items-center justify-center">
            {!imgFailed ? (
              <img
                src="/src/assets/images/patient_femme_adulte_1796951443742.jpg"
                alt="Dr. Clarisse"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <Lightbulb className="h-5 w-5 text-teal-700" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-sky-900">Dr. Clarisse</span>
              <div className="flex items-center gap-2">
                {hint && (
                  <button
                    type="button"
                    onClick={() => soundEngine.speak(hint, { pitch: 1.05 })}
                    aria-label="Réécouter l'indice"
                    className="text-sky-700 hover:text-sky-900"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fermer"
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="mt-1 text-sm font-medium text-slate-800">
              {loading ? '...' : hint}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
