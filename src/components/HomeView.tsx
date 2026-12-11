import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Lock,
  Pill,
  ShieldAlert,
  Stethoscope,
  Users,
  Zap,
} from 'lucide-react';
import type { ClinicalCase, DifficultyLevel, GameMode, PlayerProgress } from '../types/clinical';
import { UI_TEXT } from '../i18n/fr';
import {
  getDailyChallengeCase,
  getTodayDateKey,
  isLevelUnlocked,
  LEVEL_THRESHOLDS,
  pickAdaptiveCase,
} from '../utils/storage';
import { PatientAvatar } from './PatientAvatar';

interface HomeViewProps {
  cases: ClinicalCase[];
  progress: PlayerProgress;
  selectedModeFilter: GameMode | 'all';
  onChangeModeFilter: (mode: GameMode | 'all') => void;
  onStartCase: (clinicalCase: ClinicalCase, isDaily?: boolean) => void;
  onOpenDashboard: () => void;
  onStartDuelMode: () => void;
}

const MODE_ICONS: Record<GameMode, React.FC<{ className?: string }>> = {
  officine: Pill,
  consultation: Stethoscope,
  urgence: Clock,
  calcul: Calculator,
  quiz: Zap,
};

export const HomeView: React.FC<HomeViewProps> = ({
  cases,
  progress,
  selectedModeFilter,
  onChangeModeFilter,
  onStartCase,
  onOpenDashboard,
  onStartDuelMode,
}) => {
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 'all'>('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const { recommendedCase } = useMemo(
    () => pickAdaptiveCase(cases, progress),
    [cases, progress],
  );

  const dailyCase = useMemo(() => getDailyChallengeCase(cases), [cases]);
  const dailyDone = progress.dailyChallengeCompletedDate === getTodayDateKey();

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const modeOk = selectedModeFilter === 'all' || c.mode === selectedModeFilter;
      const levelOk = levelFilter === 'all' || c.niveau === levelFilter;
      return modeOk && levelOk;
    });
  }, [cases, selectedModeFilter, levelFilter]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-8">
      {/* Héro compact à 2 phrases courtes */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-4">
          <p className="text-xs font-bold text-teal-800">{UI_TEXT.home.eyebrow}</p>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15] [text-wrap:balance]">
            {UI_TEXT.home.heroTitle}
          </h1>

          <p className="text-base font-medium text-slate-600">{UI_TEXT.home.heroSubtitle}</p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStartCase(cases[0])}
              className="inline-flex items-center gap-2 min-h-[50px] rounded-xl bg-teal-700 px-5 text-sm font-bold text-white hover:bg-teal-800 transition-colors"
            >
              <span>{UI_TEXT.home.heroPrimaryAction}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onStartDuelMode}
              className="inline-flex items-center gap-2 min-h-[50px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Users className="h-4 w-4 text-sky-700" />
              <span>{UI_TEXT.home.heroSecondaryAction}</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => onStartCase(recommendedCase)}
              className="font-semibold text-teal-800 hover:underline text-left"
            >
              {UI_TEXT.home.recommendedLabel} : {recommendedCase.titre}
            </button>
            <span className="font-mono text-slate-600 tabular-nums">
              {progress.completedCaseIds.length}/{cases.length} · {progress.xp} XP
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_sante_clinique_1796951444466.jpg"
                alt="Pharmacie et consultation"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center p-6 bg-teal-50">
                <Stethoscope className="h-10 w-10 text-teal-700" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Défi du jour */}
      <section className="rounded-xl border border-teal-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <CalendarCheck className="h-5 w-5 text-teal-700 shrink-0" />
          <div>
            <div className="text-xs font-bold text-teal-800">
              Défi du jour · +30 XP {dailyDone ? '✓' : ''}
            </div>
            <div className="text-sm font-semibold text-slate-900">{dailyCase.titre}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onStartCase(dailyCase, true)}
          className="min-h-[44px] rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-teal-800"
        >
          {dailyDone ? 'Rejouer' : 'Jouer'}
        </button>
      </section>

      {/* 5 modes en icônes */}
      <section id="catalogue-modes" className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900">{UI_TEXT.home.modesSectionTitle}</h2>
          <button
            type="button"
            onClick={onOpenDashboard}
            className="text-xs font-bold text-teal-800 hover:underline"
          >
            Progrès & Classement
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {(Object.keys(UI_TEXT.modes) as GameMode[]).map((modeKey) => {
            const Icon = MODE_ICONS[modeKey];
            const isSelected = selectedModeFilter === modeKey;
            const modeCount = cases.filter((c) => c.mode === modeKey).length;
            return (
              <button
                key={modeKey}
                type="button"
                onClick={() => onChangeModeFilter(isSelected ? 'all' : modeKey)}
                className={`rounded-xl border p-3.5 text-left transition-colors min-h-[104px] flex flex-col justify-between ${
                  isSelected
                    ? 'border-teal-700 bg-teal-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`h-5 w-5 ${isSelected ? 'text-teal-700' : 'text-sky-700'}`} />
                  <span className="text-xs font-mono text-slate-500 tabular-nums">{modeCount}</span>
                </div>
                <div className="mt-2">
                  <div className="text-sm font-bold text-slate-900">
                    {UI_TEXT.modes[modeKey].label}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {UI_TEXT.modes[modeKey].shortDesc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Filtres niveaux */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['all', 'debutant', 'intermediaire', 'avance'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  levelFilter === lvl ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {lvl === 'all' ? UI_TEXT.home.allLevelsFilter : UI_TEXT.levels[lvl]}
              </button>
            ))}
          </div>

          {selectedModeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onChangeModeFilter('all')}
              className="text-xs font-semibold text-teal-800 hover:underline"
            >
              Voir tous les cas
            </button>
          )}
        </div>

        {/* Cartes des cas courtes et lisibles */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCases.map((c) => {
            const unlocked = isLevelUnlocked(c.niveau, progress);
            const completed = progress.completedCaseIds.includes(c.id);
            const threshold = LEVEL_THRESHOLDS[c.niveau];

            return (
              <article
                key={c.id}
                className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <PatientAvatar
                    avatarType={c.patient.avatarType}
                    prenom={c.patient.prenom}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                      <span>
                        {UI_TEXT.modes[c.mode].label} · {UI_TEXT.levels[c.niveau]}
                      </span>
                      {completed && <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" />}
                      {!unlocked && <Lock className="h-4 w-4 text-slate-400 shrink-0" />}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                      {c.titre}
                    </h3>
                    <div className="mt-0.5 text-xs font-mono text-slate-500 tabular-nums">
                      {c.patient.ageTexte} · {c.patient.poidsKg} kg
                    </div>
                  </div>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onStartCase(c)}
                    className="w-full min-h-[46px] rounded-xl bg-slate-900 text-sm font-bold text-white hover:bg-teal-800 transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{completed ? 'Rejouer' : UI_TEXT.home.startCaseBtn}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600"
                  >
                    Débloqué à {threshold} XP · Aperçu enseignant
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Mention éthique courte */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 flex items-center gap-3">
        <ShieldAlert className="h-5 w-5 text-sky-700 shrink-0" />
        <p className="text-xs font-medium text-slate-600">
          <strong>{UI_TEXT.disclaimer.title} :</strong> {UI_TEXT.disclaimer.body}
        </p>
      </section>
    </div>
  );
};
