import React, { useEffect, useState } from 'react';
import { Check, Hand, X } from 'lucide-react';
import { PhotorealisticActorClip } from '../media/PhotorealisticActorClip';

interface PlayableTutorialOverlayProps {
  isOpen: boolean;
  lowPowerStillMode: boolean;
  onFinish: () => void;
}

const TUTORIAL_STEPS = [
  {
    title: '1. Choisis ta tenue',
    instruction: 'Choisis ton soignant et ta tenue en un clic.',
    actionKey: 'walk',
    characterKey: 'player_femme',
    targetHint: 'Appuie sur Jouer ensuite.',
  },
  {
    title: '2. Bouge & ramasse',
    instruction: 'Marche sur les objets brillants pour remplir tes 4 cases.',
    actionKey: 'crouch',
    targetHint: 'ZQSD / Flèches ou Joystick.',
  },
  {
    title: '3. Lave-toi les mains',
    instruction: 'Touche la goutte d’eau pour un soin sécurisé.',
    actionKey: 'handwash',
    characterKey: 'tutor',
    targetHint: 'Touche H ou l’icône goutte.',
  },
  {
    title: '4. Examine et soigne',
    instruction: 'Approche un patient, écoute, puis donne le bon soin.',
    actionKey: 'pill',
    characterKey: 'player_homme',
    targetHint: 'E / Espace ou bouton Action.',
  },
];

export const PlayableTutorialOverlay: React.FC<PlayableTutorialOverlayProps> = ({
  isOpen,
  lowPowerStillMode,
  onFinish,
}) => {
  const [step, setStep] = useState<number>(0);

  useEffect(() => {
    if (isOpen) setStep(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const current = TUTORIAL_STEPS[step];
  const isLast = step === TUTORIAL_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tutoriel rapide 60 secondes"
    >
      <div className="w-full max-w-md rounded-2xl border-3 border-slate-900 bg-white p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-teal-800 font-mono">
            TUTORIEL 60 S · {step + 1}/{TUTORIAL_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onFinish}
            className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
          >
            <span>Passer</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <PhotorealisticActorClip
          actionKey={current.actionKey}
          characterKey={current.characterKey}
          stillOnly={lowPowerStillMode}
          captionOverride={current.title}
          className="h-44 sm:h-52"
        />

        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <Hand className="h-6 w-6 text-amber-600 animate-bounce shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-sm font-extrabold text-slate-900">{current.instruction}</p>
            <p className="text-xs font-semibold text-amber-900">{current.targetHint}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isLast) onFinish();
            else setStep((s) => s + 1);
          }}
          className="w-full min-h-[48px] rounded-xl border-2 border-slate-900 bg-amber-400 text-sm font-extrabold text-slate-900 hover:bg-amber-300 flex items-center justify-center gap-2"
        >
          {isLast ? (
            <>
              <Check className="h-4 w-4" />
              <span>C’est parti !</span>
            </>
          ) : (
            <span>Étape suivante</span>
          )}
        </button>
      </div>
    </div>
  );
};
