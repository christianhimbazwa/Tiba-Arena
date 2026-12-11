import React, { useState } from 'react';
import {
  Activity,
  Bandage,
  Bug,
  CheckCircle2,
  Droplets,
  Gauge,
  Syringe,
  Thermometer,
  X,
} from 'lucide-react';
import type { PatientEntity, PatientProblemType } from '../../types/surviv';
import { soundEngine } from '../../utils/sound';
import { getRequiredItemForPatient, ITEM_CATALOG } from './survivEngine';
import { SurvivItemIcon } from './SurvivItemIcon';

interface PatientDiagOverlayProps {
  patient: PatientEntity;
  onVitalsChecked: (patientId: string) => void;
  onDiagnosed: (patientId: string) => void;
  onWrongStep: (patientId: string) => void;
  onClose: () => void;
}

export const PatientDiagOverlay: React.FC<PatientDiagOverlayProps> = ({
  patient,
  onVitalsChecked,
  onDiagnosed,
  onWrongStep,
  onClose,
}) => {
  const [gestureStep, setGestureStep] = useState<1 | 2>(1);
  const [vitalShown, setVitalShown] = useState<boolean>(false);

  const requiredItem = getRequiredItemForPatient(patient);
  const requiredMeta = ITEM_CATALOG[requiredItem];

  const handleGesture1 = () => {
    setVitalShown(true);
    soundEngine.playClueRevealed();
    if (patient.type === 'deshydratation') {
      soundEngine.speak("J'ai soif.");
    }
    onVitalsChecked(patient.id);
    window.setTimeout(() => {
      setGestureStep(2);
    }, 320);
  };

  const handleGesture2 = (chosenType: PatientProblemType) => {
    if (chosenType === patient.type) {
      soundEngine.playPickup();
      onDiagnosed(patient.id);
    } else {
      soundEngine.playError(true);
      soundEngine.speak('Aïe !');
      onWrongStep(patient.id);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-28 z-40 mx-auto w-[92%] max-w-sm rounded-2xl border-3 border-slate-900 bg-white p-3.5 shadow-xl">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-4 w-4 rounded-full border-2 border-slate-900"
            style={{ backgroundColor: patient.skinTone }}
          />
          <span className="font-display text-sm font-bold text-slate-900">
            Geste {gestureStep}/2
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {gestureStep === 1 && (
        <div className="pt-3">
          <button
            type="button"
            onClick={handleGesture1}
            className="w-full min-h-[64px] rounded-xl border-2 border-slate-900 bg-sky-50 hover:bg-sky-100 flex items-center justify-center gap-3 px-4 transition-transform active:scale-95"
          >
            <Thermometer className="h-6 w-6 text-red-600" />
            <Gauge className="h-6 w-6 text-teal-700" />
            <Activity className="h-6 w-6 text-sky-600" />
            <span className="font-display text-base font-bold text-slate-900">
              {vitalShown
                ? patient.type === 'paludisme'
                  ? '39,5 °C · 118/74'
                  : patient.type === 'deshydratation'
                    ? '37,4 °C · Soif'
                    : patient.isUrgent
                      ? '90/60 · Choc !'
                      : '37,2 °C · Plaie'
                : 'Température & Tension'}
            </span>
          </button>
        </div>
      )}

      {gestureStep === 2 && (
        <div className="pt-3 space-y-2">
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
            <CheckCircle2 className="h-4 w-4 text-teal-700" />
            <span className="font-mono">
              {patient.type === 'paludisme'
                ? '39,5 °C · Frissons'
                : patient.type === 'deshydratation'
                  ? 'Soif · Peau sèche'
                  : patient.isUrgent
                    ? '90/60 · Choc'
                    : 'Plaie ouverte'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleGesture2('paludisme')}
              className="min-h-[66px] rounded-xl border-2 border-slate-900 bg-amber-50 hover:bg-amber-100 flex flex-col items-center justify-center gap-1 active:scale-95"
            >
              <Bug className="h-6 w-6 text-amber-700" />
              <span className="text-[11px] font-bold text-slate-900">Palu</span>
            </button>

            <button
              type="button"
              onClick={() => handleGesture2('deshydratation')}
              className="min-h-[66px] rounded-xl border-2 border-slate-900 bg-sky-50 hover:bg-sky-100 flex flex-col items-center justify-center gap-1 active:scale-95"
            >
              <Droplets className="h-6 w-6 text-sky-600" />
              <span className="text-[11px] font-bold text-slate-900">Soif</span>
            </button>

            <button
              type="button"
              onClick={() => handleGesture2('blessure')}
              className="min-h-[66px] rounded-xl border-2 border-slate-900 bg-rose-50 hover:bg-rose-100 flex flex-col items-center justify-center gap-1 active:scale-95"
            >
              {patient.isUrgent ? (
                <Syringe className="h-6 w-6 text-teal-700" />
              ) : (
                <Bandage className="h-6 w-6 text-rose-600" />
              )}
              <span className="text-[11px] font-bold text-slate-900">
                {patient.isUrgent ? 'Choc' : 'Plaie'}
              </span>
            </button>
          </div>
        </div>
      )}

      {patient.diagnosed && (
        <div className="mt-2 flex items-center justify-center gap-2 text-xs font-bold text-teal-800">
          <SurvivItemIcon type={requiredItem} className="h-4 w-4" />
          <span>{requiredMeta.shortName}</span>
        </div>
      )}
    </div>
  );
};
