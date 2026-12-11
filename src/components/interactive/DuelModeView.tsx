import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Users } from 'lucide-react';
import type { ClinicalCase } from '../../types/clinical';
import { UI_TEXT } from '../../i18n/fr';
import { soundEngine } from '../../utils/sound';

interface DuelModeViewProps {
  cases: ClinicalCase[];
  onExit: () => void;
}

export const DuelModeView: React.FC<DuelModeViewProps> = ({ cases, onExit }) => {
  const [selectedCase, setSelectedCase] = useState<ClinicalCase>(cases[0]);
  const [phase, setPhase] = useState<'patient_brief' | 'consultation' | 'score'>('patient_brief');
  const [showSecretToPatient, setShowSecretToPatient] = useState(true);
  const [caregiverDecisionId, setCaregiverDecisionId] = useState<string>('');
  const [empathyRating, setEmpathyRating] = useState<number>(80);

  const chosen = selectedCase.choix.find((c) => c.id === caregiverDecisionId);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-bold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{UI_TEXT.verbs.back}</span>
        </button>
        <div className="flex items-center gap-2 text-sm font-bold text-teal-800">
          <Users className="h-4 w-4" />
          <span>Duel à deux</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Patient contre Soignant</h1>
          <p className="mt-1 text-sm text-slate-600">
            Joueur 1 lit le secret, Joueur 2 interroge.
          </p>
        </div>

        <div>
          <label htmlFor="duel-case" className="block text-xs font-bold text-slate-600">
            {UI_TEXT.verbs.choose}
          </label>
          <select
            id="duel-case"
            value={selectedCase.id}
            onChange={(e) => {
              const found = cases.find((c) => c.id === e.target.value);
              if (found) {
                setSelectedCase(found);
                setPhase('patient_brief');
                setCaregiverDecisionId('');
              }
            }}
            className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {UI_TEXT.modes[c.mode].label} — {c.titre}
              </option>
            ))}
          </select>
        </div>

        {phase === 'patient_brief' && (
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-sky-900">Joueur 1 · Patient</h2>
              <button
                type="button"
                onClick={() => setShowSecretToPatient((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-800"
              >
                {showSecretToPatient ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{showSecretToPatient ? 'Masquer' : 'Voir'}</span>
              </button>
            </div>

            {showSecretToPatient && (
              <div className="space-y-2 text-sm text-slate-800">
                <div className="font-semibold">
                  {selectedCase.patient.prenom} · {selectedCase.patient.ageTexte} ·{' '}
                  {selectedCase.patient.poidsKg} kg
                </div>
                <div className="text-xs font-bold text-teal-800">
                  Secret : {selectedCase.patient.profilCache}
                </div>
                <ul className="space-y-1 text-xs text-slate-700">
                  {selectedCase.elementsCaches.map((c) => (
                    <li key={c.id}>
                      • {c.question} → {c.reponse}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPhase('consultation')}
              className="w-full sm:w-auto min-h-[48px] rounded-xl bg-teal-700 px-5 text-sm font-bold text-white hover:bg-teal-800"
            >
              Passer au Soignant
            </button>
          </div>
        )}

        {phase === 'consultation' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <h2 className="text-base font-bold text-slate-900">Joueur 2 · Soignant</h2>
              <p className="text-xs text-slate-600">
                Interroge {selectedCase.patient.prenom}, puis valide.
              </p>
            </div>

            <div className="space-y-2.5">
              {selectedCase.choix.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCaregiverDecisionId(c.id)}
                  className={`w-full min-h-[50px] rounded-xl border p-3.5 text-left text-sm font-semibold transition-colors ${
                    caregiverDecisionId === c.id
                      ? 'border-teal-700 bg-teal-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}. {c.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Écoute du soignant</span>
                <span className="font-mono text-teal-800">{empathyRating}/100</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={empathyRating}
                onChange={(e) => setEmpathyRating(Number(e.target.value))}
                className="w-full h-3 accent-teal-700"
              />
            </div>

            <button
              type="button"
              disabled={!caregiverDecisionId}
              onClick={() => {
                if (chosen?.estCorrect) {
                  soundEngine.playSuccess();
                  soundEngine.speak('Bravo ! Duel réussi.');
                } else {
                  soundEngine.playError(true);
                  soundEngine.speak('Erreur clinique.');
                }
                setPhase('score');
              }}
              className="w-full sm:w-auto min-h-[48px] rounded-xl bg-teal-700 px-6 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {UI_TEXT.verbs.validate}
            </button>
          </div>
        )}

        {phase === 'score' && chosen && (
          <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-5 space-y-3">
            <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <CheckCircle2
                className={`h-6 w-6 ${chosen.estCorrect ? 'text-teal-700' : 'text-red-600'}`}
              />
              <span>{chosen.estCorrect ? 'Duel réussi !' : 'Erreur détectée.'}</span>
            </div>
            <p className="text-sm text-slate-800">{chosen.feedbackSpecifique}</p>
            <div className="text-xs font-semibold text-slate-700">
              Écoute : {empathyRating}/100 · {selectedCase.reference}
            </div>
            <button
              type="button"
              onClick={() => {
                setPhase('patient_brief');
                setCaregiverDecisionId('');
              }}
              className="min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800"
            >
              {UI_TEXT.verbs.retry}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
