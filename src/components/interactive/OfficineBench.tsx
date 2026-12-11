import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Minus,
  PackageCheck,
  Pill,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';
import medicinesData from '../../data/medicines.json';
import type { InteractiveOfficineConfig, MedicineItem } from '../../types/clinical';
import { soundEngine } from '../../utils/sound';
import { TutorialHandPointer } from './VisualVitalsGauge';

interface OfficineBenchProps {
  config: InteractiveOfficineConfig;
  patientPrenom: string;
  disabled: boolean;
  showTutorialHint?: boolean;
  onActionLog: (action: string) => void;
  onBenchScoreChange: (summary: {
    shelfScore: number;
    dosingScore: number;
    counselingScore: number;
    ready: boolean;
  }) => void;
}

const ALL_MEDICINES = medicinesData as MedicineItem[];

export const OfficineBench: React.FC<OfficineBenchProps> = ({
  config,
  patientPrenom,
  disabled,
  showTutorialHint = false,
  onActionLog,
  onBenchScoreChange,
}) => {
  const shelfMeds = useMemo(
    () =>
      config.etagereIds
        .map((id) => ALL_MEDICINES.find((m) => m.id === id))
        .filter((m): m is MedicineItem => Boolean(m)),
    [config.etagereIds],
  );

  const [counterIds, setCounterIds] = useState<string[]>([]);
  const [quarantineIds, setQuarantineIds] = useState<string[]>([]);
  const [draggedMedId, setDraggedMedId] = useState<string | null>(null);
  const [inspectedMed, setInspectedMed] = useState<MedicineItem | null>(null);
  const [labelText, setLabelText] = useState<string>('');
  const [labelApplied, setLabelApplied] = useState<boolean>(false);
  const [sliderValue, setSliderValue] = useState<number>(
    config.dosageCurseur ? config.dosageCurseur.min : 0,
  );
  const [pillCount, setPillCount] = useState<number>(0);
  const [checkedTips, setCheckedTips] = useState<string[]>([]);

  const emitScore = (
    nextCounter: string[],
    nextQuarantine: string[],
    nextSlider: number,
    nextPills: number,
    nextTips: string[],
    nextLabelApplied: boolean,
  ) => {
    let shelfPts = 100;
    if (config.boitesAttenduesIds.length > 0) {
      const foundExpected = config.boitesAttenduesIds.filter((id) => nextCounter.includes(id)).length;
      const missing = config.boitesAttenduesIds.length - foundExpected;
      const wrongOnCounter = nextCounter.filter((id) => !config.boitesAttenduesIds.includes(id)).length;
      const expiredHandled = config.boitesPerimeesIds.every((id) => nextQuarantine.includes(id));
      shelfPts = Math.max(0, 100 - missing * 35 - wrongOnCounter * 30 - (expiredHandled ? 0 : 15));
    }
    if (!nextLabelApplied && config.boitesAttenduesIds.length > 0) {
      shelfPts = Math.max(0, shelfPts - 15);
    }

    let dosingPts = 100;
    if (config.dosageCurseur) {
      const diff = Math.abs(nextSlider - config.dosageCurseur.cible);
      dosingPts =
        diff <= config.dosageCurseur.tolerance
          ? 100
          : diff <= config.dosageCurseur.tolerance * 2.5
            ? 60
            : 20;
    }
    if (config.comprimesACompter && nextPills !== config.comprimesACompter.cible) {
      dosingPts = Math.max(0, dosingPts - 40);
    }

    let counselingPts = 100;
    if (config.conseilsACocher.length > 0) {
      const totalCorrect = config.conseilsACocher.filter((c) => c.estCorrect).length;
      const pickedCorrect = config.conseilsACocher.filter(
        (c) => c.estCorrect && nextTips.includes(c.id),
      ).length;
      const pickedWrong = config.conseilsACocher.filter(
        (c) => !c.estCorrect && nextTips.includes(c.id),
      ).length;
      counselingPts = Math.max(
        0,
        Math.round(((pickedCorrect - pickedWrong) / Math.max(1, totalCorrect)) * 100),
      );
    }

    onBenchScoreChange({
      shelfScore: shelfPts,
      dosingScore: dosingPts,
      counselingScore: counselingPts,
      ready: true,
    });
  };

  const placeOnCounter = (medId: string) => {
    if (disabled) return;
    const med = ALL_MEDICINES.find((m) => m.id === medId);
    if (!med) return;
    const nextQuarantine = quarantineIds.filter((id) => id !== medId);
    const nextCounter = counterIds.includes(medId) ? counterIds : [...counterIds, medId];
    setQuarantineIds(nextQuarantine);
    setCounterIds(nextCounter);
    setInspectedMed(med);
    if (med.estPerime) {
      soundEngine.playError(false);
    } else {
      soundEngine.playDropItem();
    }
    onActionLog(`Comptoir : ${med.nom} ${med.dosage}`);
    emitScore(nextCounter, nextQuarantine, sliderValue, pillCount, checkedTips, labelApplied);
  };

  const moveToQuarantine = (medId: string) => {
    if (disabled) return;
    const med = ALL_MEDICINES.find((m) => m.id === medId);
    if (!med) return;
    const nextCounter = counterIds.filter((id) => id !== medId);
    const nextQuarantine = quarantineIds.includes(medId)
      ? quarantineIds
      : [...quarantineIds, medId];
    setCounterIds(nextCounter);
    setQuarantineIds(nextQuarantine);
    soundEngine.playDropItem();
    onActionLog(`Quarantaine : ${med.nom} (${med.peremption})`);
    emitScore(nextCounter, nextQuarantine, sliderValue, pillCount, checkedTips, labelApplied);
  };

  const removeFromCounter = (medId: string) => {
    if (disabled) return;
    const nextCounter = counterIds.filter((id) => id !== medId);
    setCounterIds(nextCounter);
    emitScore(nextCounter, quarantineIds, sliderValue, pillCount, checkedTips, labelApplied);
  };

  const handleApplyLabel = () => {
    if (disabled || !labelText.trim()) return;
    setLabelApplied(true);
    soundEngine.playClueRevealed();
    onActionLog(`Étiquette : ${labelText.trim()}`);
    emitScore(counterIds, quarantineIds, sliderValue, pillCount, checkedTips, true);
  };

  const handleSliderChange = (val: number) => {
    setSliderValue(val);
    emitScore(counterIds, quarantineIds, val, pillCount, checkedTips, labelApplied);
  };

  const handlePillChange = (delta: number) => {
    const next = Math.max(0, Math.min(12, pillCount + delta));
    setPillCount(next);
    soundEngine.playDropItem();
    emitScore(counterIds, quarantineIds, sliderValue, next, checkedTips, labelApplied);
  };

  const toggleTip = (tipId: string) => {
    if (disabled) return;
    const next = checkedTips.includes(tipId)
      ? checkedTips.filter((id) => id !== tipId)
      : [...checkedTips, tipId];
    setCheckedTips(next);
    emitScore(counterIds, quarantineIds, sliderValue, pillCount, next, labelApplied);
  };

  const boxAccent = (color: string) => {
    switch (color) {
      case 'teal':
        return 'bg-teal-600';
      case 'sky':
        return 'bg-sky-600';
      case 'amber':
        return 'bg-amber-600';
      case 'emerald':
        return 'bg-emerald-600';
      case 'indigo':
        return 'bg-indigo-600';
      default:
        return 'bg-slate-600';
    }
  };

  const syringePercent = config.dosageCurseur
    ? Math.min(
        100,
        Math.max(
          0,
          ((sliderValue - config.dosageCurseur.min) /
            (config.dosageCurseur.max - config.dosageCurseur.min)) *
            100,
        ),
      )
    : 0;

  return (
    <div className="space-y-5">
      {/* 1. Étagère -> Comptoir */}
      {shelfMeds.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">Choisis</h3>
            {showTutorialHint && counterIds.length === 0 && (
              <TutorialHandPointer stepLabel="Glisse ou touche" />
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {shelfMeds.map((med) => {
              const onCounter = counterIds.includes(med.id);
              const inQuarantine = quarantineIds.includes(med.id);
              return (
                <div
                  key={med.id}
                  draggable={!disabled}
                  onDragStart={() => setDraggedMedId(med.id)}
                  onDragEnd={() => setDraggedMedId(null)}
                  className={`rounded-xl border bg-white overflow-hidden transition-transform ${
                    onCounter
                      ? 'border-teal-600 ring-2 ring-teal-600/20'
                      : inQuarantine
                        ? 'border-amber-300 opacity-60'
                        : 'border-slate-200 cursor-grab active:cursor-grabbing'
                  }`}
                >
                  <div className={`h-2.5 w-full ${boxAccent(med.couleurBoite)}`} />
                  <div className="p-3 space-y-2">
                    <div className="text-sm font-bold text-slate-900 leading-tight">{med.nom}</div>
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-semibold text-teal-800">{med.dosage}</span>
                      <span className={med.estPerime ? 'font-bold text-red-700' : 'text-slate-600'}>
                        Pér. {med.peremption}
                      </span>
                    </div>

                    <div className="pt-1 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => placeOnCounter(med.id)}
                        className="flex-1 min-h-[42px] rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                      >
                        {onCounter ? 'Comptoir ✓' : 'Comptoir'}
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => moveToQuarantine(med.id)}
                        aria-label="Jeter périmé"
                        className="min-h-[42px] min-w-[42px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-amber-50 hover:text-amber-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comptoir & Poubelle */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedMedId) placeOnCounter(draggedMedId);
              }}
              className="md:col-span-2 rounded-xl border-2 border-dashed border-teal-300 bg-teal-50/40 p-3.5 min-h-[84px]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-teal-900">
                <span className="inline-flex items-center gap-1.5">
                  <PackageCheck className="h-4 w-4 text-teal-700" />
                  Comptoir
                </span>
                <span className="font-mono">{counterIds.length}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {counterIds.map((id) => {
                  const med = ALL_MEDICINES.find((m) => m.id === id);
                  if (!med) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => removeFromCounter(id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 ${
                        med.estPerime
                          ? 'border-red-400 bg-red-50 text-red-800'
                          : 'border-slate-200 bg-white text-slate-900'
                      }`}
                    >
                      {med.estPerime && <AlertTriangle className="h-3.5 w-3.5 text-red-600" />}
                      <span>
                        {med.nom} · {med.dosage}
                      </span>
                      <span className="text-slate-400">×</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedMedId) moveToQuarantine(draggedMedId);
              }}
              className="rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/40 p-3.5 min-h-[84px]"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <Trash2 className="h-4 w-4 text-amber-700" />
                <span>Périmés ({quarantineIds.length})</span>
              </div>
            </div>
          </div>

          {/* Étiquette rapide */}
          {inspectedMed && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 flex flex-wrap items-center gap-2">
              <Tag className="h-4 w-4 text-sky-700 shrink-0" />
              <input
                type="text"
                value={labelText}
                onChange={(e) => {
                  setLabelText(e.target.value);
                  setLabelApplied(false);
                }}
                placeholder={`${patientPrenom} · ${config.etiquetteAttenduePosologie}`}
                className="flex-1 min-w-[190px] min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
              <button
                type="button"
                disabled={disabled || !labelText.trim()}
                onClick={handleApplyLabel}
                className="min-h-[42px] rounded-lg bg-sky-700 px-4 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-45"
              >
                {labelApplied ? 'Étiqueté ✓' : 'Étiquette'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. Dose au curseur + Compte-comprimés */}
      {(config.dosageCurseur || config.comprimesACompter) && (
        <div className="border-t border-slate-100 pt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {config.dosageCurseur && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Droplets className="h-4 w-4 text-sky-700" />
                  Dose
                </span>
                <span className="font-mono text-base font-bold text-teal-800 tabular-nums">
                  {sliderValue} {config.dosageCurseur.unite}
                </span>
              </div>

              <div className="text-xs font-medium text-slate-600">
                {config.dosageCurseur.produitNom}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="relative h-10 w-full rounded-md border border-slate-300 bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-150"
                    style={{ width: `${syringePercent}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={config.dosageCurseur.min}
                  max={config.dosageCurseur.max}
                  step={config.dosageCurseur.step}
                  value={sliderValue}
                  disabled={disabled}
                  onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
                  aria-label="Dose"
                  className="mt-3 w-full accent-teal-700 cursor-pointer"
                />
              </div>
            </div>
          )}

          {config.comprimesACompter && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Pill className="h-4 w-4 text-teal-700" />
                  Comprimés
                </span>
                <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {pillCount} cp
                </span>
              </div>

              <div className="text-xs font-medium text-slate-600">
                {config.comprimesACompter.produitNom}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={disabled || pillCount <= 0}
                  onClick={() => handlePillChange(-1)}
                  aria-label="Moins"
                  className="min-h-[46px] min-w-[46px] rounded-xl border border-slate-300 bg-white flex items-center justify-center text-slate-800 hover:bg-slate-100"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <div className="flex flex-wrap items-center justify-center gap-1.5 flex-1">
                  {Array.from({ length: pillCount }).map((_, idx) => (
                    <span
                      key={idx}
                      className="inline-block h-4 w-6 rounded-full border border-teal-700 bg-teal-100"
                    />
                  ))}
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handlePillChange(1)}
                  aria-label="Plus"
                  className="min-h-[46px] min-w-[46px] rounded-xl bg-teal-700 flex items-center justify-center text-white hover:bg-teal-800"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Conseils à cocher */}
      {config.conseilsACocher.length > 0 && (
        <div className="border-t border-slate-100 pt-4 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">Conseils</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {config.conseilsACocher.map((tip) => {
              const checked = checkedTips.includes(tip.id);
              return (
                <button
                  key={tip.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleTip(tip.id)}
                  className={`min-h-[46px] rounded-xl border px-3.5 py-2 text-left text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                    checked
                      ? 'border-teal-700 bg-teal-50/70 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${checked ? 'text-teal-700' : 'text-slate-300'}`}
                  />
                  <span>{tip.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
