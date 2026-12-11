import React, { useState } from 'react';
import { CheckCircle2, Droplets, Hand, Syringe, XCircle } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface GestureMiniGameProps {
  type: 'lavage_mains' | 'preparation_sro' | 'injection_urgence';
  onComplete: (success: boolean, summary: string) => void;
}

const HAND_STEPS = [
  { id: 'h1', label: '1. Eau + savon' },
  { id: 'h2', label: '2. Paumes et doigts' },
  { id: 'h3', label: '3. Pouces et ongles' },
  { id: 'h4', label: '4. Rincer à l’eau propre' },
  { id: 'h5', label: '5. Sécher linge propre' },
];

const INJECTION_STEPS = [
  { id: 'i1', label: '1. Vérifier dose et date' },
  { id: 'i2', label: '2. Désinfecter la peau' },
  { id: 'i3', label: '3. Purger la seringue' },
  { id: 'i4', label: '4. Injecter et surveiller' },
];

export const GestureMiniGame: React.FC<GestureMiniGameProps> = ({ type, onComplete }) => {
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const [waterMl, setWaterMl] = useState<number>(200);
  const [sroAdded, setSroAdded] = useState<boolean>(false);
  const [sugarAdded, setSugarAdded] = useState<boolean>(false);

  if (type === 'preparation_sro') {
    const handleFinishSro = () => {
      if (sugarAdded) {
        const msg = 'Jamais de sucre en plus dans la SRO.';
        setErrorMsg(msg);
        soundEngine.playError(true);
        soundEngine.speak(msg);
        return;
      }
      if (!sroAdded) {
        const msg = 'Ajoute 1 sachet de SRO.';
        setErrorMsg(msg);
        soundEngine.playError(false);
        return;
      }
      if (Math.abs(waterMl - 1000) > 50) {
        const msg = 'Il faut exactement 1000 mL d’eau propre.';
        setErrorMsg(msg);
        soundEngine.playError(false);
        soundEngine.speak(msg);
        return;
      }
      setErrorMsg(null);
      setDone(true);
      soundEngine.playSuccess();
      soundEngine.speak('SRO prête.');
      onComplete(true, 'SRO prête : 1 sachet dans 1000 mL.');
    };

    return (
      <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Droplets className="h-4 w-4 text-sky-700" />
            <span>Prépare la SRO</span>
          </div>
          {done && <CheckCircle2 className="h-5 w-5 text-teal-700" />}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Eau propre</span>
            <span className="font-mono text-sky-900 tabular-nums">{waterMl} mL</span>
          </div>
          <input
            type="range"
            min={200}
            max={1500}
            step={100}
            value={waterMl}
            disabled={done}
            onChange={(e) => {
              setWaterMl(Number(e.target.value));
              setErrorMsg(null);
            }}
            className="w-full h-3 accent-sky-700"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-500">
            <span>200 mL</span>
            <span>1000 mL</span>
            <span>1500 mL</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={done}
            onClick={() => {
              setSroAdded(true);
              soundEngine.playDropItem();
            }}
            className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-bold ${
              sroAdded
                ? 'border-teal-600 bg-teal-50 text-teal-900'
                : 'border-slate-300 bg-white text-slate-800'
            }`}
          >
            {sroAdded ? 'Sachet SRO ✓' : '+ 1 sachet SRO'}
          </button>

          <button
            type="button"
            disabled={done}
            onClick={() => {
              setSugarAdded((v) => !v);
              soundEngine.playDropItem();
            }}
            className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-bold ${
              sugarAdded
                ? 'border-red-500 bg-red-50 text-red-800'
                : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {sugarAdded ? 'Sucre ajouté' : '+ Sucre'}
          </button>

          <button
            type="button"
            disabled={done}
            onClick={handleFinishSro}
            className="ml-auto min-h-[44px] rounded-xl bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {done ? 'Prête ✓' : 'Valide'}
          </button>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 text-xs font-bold text-red-700">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    );
  }

  const steps = type === 'lavage_mains' ? HAND_STEPS : INJECTION_STEPS;
  const shuffledSteps =
    type === 'lavage_mains'
      ? [steps[2], steps[0], steps[4], steps[1], steps[3]]
      : [steps[2], steps[0], steps[3], steps[1]];

  const handlePickStep = (stepId: string) => {
    if (done || completedStepIds.includes(stepId)) return;
    const expectedStep = steps[completedStepIds.length];
    if (expectedStep.id === stepId) {
      const next = [...completedStepIds, stepId];
      setCompletedStepIds(next);
      setErrorMsg(null);
      soundEngine.playClueRevealed();
      if (next.length === steps.length) {
        setDone(true);
        soundEngine.playSuccess();
        soundEngine.speak('Geste validé.');
        onComplete(
          true,
          type === 'lavage_mains' ? 'Lavage des mains validé.' : 'Injection préparée.',
        );
      }
    } else {
      setErrorMsg(`Étape ${completedStepIds.length + 1} attendue.`);
      soundEngine.playError(false);
    }
  };

  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/30 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          {type === 'lavage_mains' ? (
            <Hand className="h-4 w-4 text-teal-700" />
          ) : (
            <Syringe className="h-4 w-4 text-teal-700" />
          )}
          <span>{type === 'lavage_mains' ? 'Lavage des mains' : 'Prépare l’injection'}</span>
        </div>
        <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
          {completedStepIds.length}/{steps.length}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {shuffledSteps.map((st) => {
          const isDone = completedStepIds.includes(st.id);
          return (
            <button
              key={st.id}
              type="button"
              disabled={isDone || done}
              onClick={() => handlePickStep(st.id)}
              className={`min-h-[48px] rounded-xl border px-3.5 py-2 text-left text-xs font-bold transition-colors flex items-center gap-2 ${
                isDone
                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-teal-600'
              }`}
            >
              {isDone && <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" />}
              <span>{st.label}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
