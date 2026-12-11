import React, { useState } from 'react';
import { Activity, Eye, Gauge, Scale, Stethoscope, Thermometer, Volume2 } from 'lucide-react';
import type { ClinicalCase } from '../../types/clinical';
import { soundEngine } from '../../utils/sound';

interface ClinicalExamToolsProps {
  clinicalCase: ClinicalCase;
  onActionLog: (action: string) => void;
  onExamCompleted?: () => void;
}

export const ClinicalExamTools: React.FC<ClinicalExamToolsProps> = ({
  clinicalCase,
  onActionLog,
  onExamCompleted,
}) => {
  const [checkedTools, setCheckedTools] = useState<string[]>([]);
  const [cuffPressure, setCuffPressure] = useState<number>(0);
  const [bpMeasured, setBpMeasured] = useState<boolean>(false);
  const [activeZone, setActiveZone] = useState<
    'poumons' | 'coeur' | 'abdomen' | 'gorgePeau' | null
  >(null);
  const [zoomActive, setZoomActive] = useState<boolean>(false);

  const markTool = (toolId: string, logMsg: string) => {
    if (!checkedTools.includes(toolId)) {
      const next = [...checkedTools, toolId];
      setCheckedTools(next);
      onActionLog(logMsg);
      if (next.length >= 2 && onExamCompleted) {
        onExamCompleted();
      }
    }
  };

  const handlePumpCuff = () => {
    const next = Math.min(180, cuffPressure + 45);
    setCuffPressure(next);
    soundEngine.playDropItem();
    if (next >= 180 && !bpMeasured) {
      setBpMeasured(true);
      const bpVal = clinicalCase.patient.constantes.tension || '115/72 mmHg';
      soundEngine.speak(`Tension ${bpVal}`);
      markTool('tensiometre', `Tension : ${bpVal}`);
    }
  };

  const handleAuscultate = (zone: 'poumons' | 'coeur' | 'abdomen' | 'gorgePeau') => {
    setActiveZone(zone);
    if (zone === 'coeur') {
      soundEngine.playAuscultationSound('heart');
    } else if (zone === 'poumons') {
      soundEngine.playAuscultationSound(
        clinicalCase.auscultationZoneData?.sonAnormal === 'sibilant' ? 'sibilant' : 'lungs',
      );
    } else {
      soundEngine.playClueRevealed();
    }
    markTool(`zone-${zone}`, `Examen : ${zone}`);
  };

  const zoneData = clinicalCase.auscultationZoneData;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Stethoscope className="h-4 w-4 text-teal-700" />
          <span>Examine</span>
        </div>
        <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
          {checkedTools.length} fait(s)
        </span>
      </div>

      {/* Instruments cliquables : Balance, Thermomètre, Tensiomètre */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClueRevealed();
            markTool('balance', `Poids : ${clinicalCase.patient.poidsKg} kg`);
          }}
          className={`min-h-[68px] rounded-xl border p-3.5 text-left transition-colors ${
            checkedTools.includes('balance')
              ? 'border-teal-600 bg-teal-50/50'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Scale className="h-4 w-4 text-sky-700" />
            <span>Pèse</span>
          </div>
          <div className="mt-1.5 font-mono text-base font-bold text-slate-900 tabular-nums">
            {checkedTools.includes('balance') ? `${clinicalCase.patient.poidsKg} kg` : 'Toucher'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            const temp = clinicalCase.patient.constantes.temperature || '37,2 °C';
            soundEngine.playClueRevealed();
            markTool('thermometre', `Température : ${temp}`);
          }}
          className={`min-h-[68px] rounded-xl border p-3.5 text-left transition-colors ${
            checkedTools.includes('thermometre')
              ? 'border-teal-600 bg-teal-50/50'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Thermometer className="h-4 w-4 text-amber-600" />
            <span>Température</span>
          </div>
          <div className="mt-1.5 font-mono text-base font-bold text-slate-900 tabular-nums">
            {checkedTools.includes('thermometre')
              ? clinicalCase.patient.constantes.temperature || '37,2 °C'
              : 'Toucher'}
          </div>
        </button>

        <div
          className={`min-h-[68px] rounded-xl border p-3.5 ${
            bpMeasured ? 'border-teal-600 bg-teal-50/50' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Gauge className="h-4 w-4 text-teal-700" />
              <span>Tension</span>
            </span>
            <span className="font-mono tabular-nums">{cuffPressure}</span>
          </div>
          {bpMeasured ? (
            <div className="mt-1.5 font-mono text-base font-bold text-slate-900 tabular-nums">
              {clinicalCase.patient.constantes.tension || '115/72 mmHg'}
            </div>
          ) : (
            <button
              type="button"
              onClick={handlePumpCuff}
              className="mt-2 w-full min-h-[38px] rounded-lg bg-sky-700 px-3 text-xs font-bold text-white hover:bg-sky-800"
            >
              Gonfler ({Math.round((cuffPressure / 180) * 100)}%)
            </button>
          )}
        </div>
      </div>

      {/* Zones d'auscultation & zoom */}
      {zoneData && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">Écoute</span>
            <button
              type="button"
              onClick={() => setZoomActive((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-sky-700"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{zoomActive ? '×1' : 'Zoom'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                { id: 'poumons', label: 'Poumons', icon: Volume2 },
                { id: 'coeur', label: 'Cœur', icon: Activity },
                { id: 'abdomen', label: 'Abdomen', icon: Stethoscope },
                { id: 'gorgePeau', label: 'Peau', icon: Eye },
              ] as const
            ).map((z) => {
              const Icon = z.icon;
              const isSelected = activeZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => handleAuscultate(z.id)}
                  className={`min-h-[46px] rounded-xl border px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    isSelected
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{z.label}</span>
                </button>
              );
            })}
          </div>

          {activeZone && (
            <div
              className={`rounded-xl border border-slate-200 bg-white p-3 text-slate-800 ${
                zoomActive && activeZone === 'gorgePeau' ? 'text-base font-bold' : 'text-xs font-medium'
              }`}
            >
              {zoneData[activeZone]}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
