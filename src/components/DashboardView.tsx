import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Lock,
  RotateCcw,
  ShieldCheck,
  Trophy,
  Unlock,
} from 'lucide-react';
import type { ClinicalCase, DifficultyLevel, GameMode, PlayerProgress } from '../types/clinical';
import { UI_TEXT } from '../i18n/fr';
import { BADGE_DEFINITIONS, isLevelUnlocked, LEVEL_THRESHOLDS } from '../utils/storage';

interface DashboardViewProps {
  cases: ClinicalCase[];
  progress: PlayerProgress;
  onToggleTeacherUnlock: () => void;
  onSaveFriendScore: (playerName: string) => void;
  onResetProgress: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  cases,
  progress,
  onToggleTeacherUnlock,
  onSaveFriendScore,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [playerName, setPlayerName] = useState('');

  const levels: DifficultyLevel[] = ['debutant', 'intermediaire', 'avance'];
  const modes = Object.keys(UI_TEXT.modes) as GameMode[];

  const getModeStats = (mode: GameMode) => {
    const attempts = progress.history.filter((h) => h.mode === mode);
    const total = attempts.length;
    const wins = attempts.filter((a) => a.reussi).length;
    const accuracy = total > 0 ? Math.round((wins / total) * 100) : null;
    const completedUnique = progress.completedCaseIds.filter(
      (id) => cases.find((c) => c.id === id)?.mode === mode,
    ).length;
    const totalInMode = cases.filter((c) => c.mode === mode).length;
    return { total, wins, accuracy, completedUnique, totalInMode };
  };

  const sortedLeaderboard = [...progress.leaderboard].sort((a, b) => b.xp - a.xp);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{UI_TEXT.dashboard.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{UI_TEXT.dashboard.subtitle}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">{UI_TEXT.dashboard.xpLabel}</div>
          <div className="mt-1.5 text-2xl font-bold font-mono text-teal-800 tabular-nums">
            {progress.xp} XP
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">{UI_TEXT.dashboard.streakLabel}</div>
          <div className="mt-1.5 flex items-center gap-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            <Flame className="h-5 w-5 text-amber-600" />
            <span>{progress.streak}</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">
            {UI_TEXT.dashboard.bestStreakLabel}
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {progress.bestStreak}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">
            {UI_TEXT.dashboard.completedLabel}
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono text-sky-800 tabular-nums">
            {progress.completedCaseIds.length} / {cases.length}
          </div>
        </div>
      </div>

      {/* Niveaux & Scores */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">{UI_TEXT.dashboard.levelsTitle}</h2>
          <div className="divide-y divide-slate-100">
            {levels.map((lvl) => {
              const unlocked = isLevelUnlocked(lvl, progress);
              const threshold = LEVEL_THRESHOLDS[lvl];
              const pct =
                threshold === 0 ? 100 : Math.min(100, Math.round((progress.xp / threshold) * 100));
              return (
                <div key={lvl} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900">{UI_TEXT.levels[lvl]}</span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 tabular-nums">
                      {unlocked ? (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-teal-700" />
                          <span>Ouvert</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {progress.xp}/{threshold} XP
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full ${unlocked ? 'bg-teal-600' : 'bg-sky-600'}`}
                      style={{ width: `${unlocked ? 100 : pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            {UI_TEXT.dashboard.performanceTitle}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-2 font-semibold">Mode</th>
                  <th className="pb-2 font-semibold">Cas</th>
                  <th className="pb-2 font-semibold">Essais</th>
                  <th className="pb-2 font-semibold text-right">Juste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modes.map((m) => {
                  const stat = getModeStats(m);
                  return (
                    <tr key={m}>
                      <td className="py-2.5 font-medium text-slate-900">{UI_TEXT.modes[m].label}</td>
                      <td className="py-2.5 font-mono text-slate-700 tabular-nums">
                        {stat.completedUnique}/{stat.totalInMode}
                      </td>
                      <td className="py-2.5 font-mono text-slate-700 tabular-nums">{stat.total}</td>
                      <td className="py-2.5 font-mono text-right font-semibold text-slate-900 tabular-nums">
                        {stat.accuracy !== null ? `${stat.accuracy}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Classement entre amis */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">Classement local</h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!playerName.trim()) return;
              onSaveFriendScore(playerName.trim());
              setPlayerName('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Prénom..."
              className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!playerName.trim()}
              className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              Sauver
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="pb-2 font-semibold">#</th>
                <th className="pb-2 font-semibold">Nom</th>
                <th className="pb-2 font-semibold">Cas</th>
                <th className="pb-2 font-semibold">Note</th>
                <th className="pb-2 font-semibold text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedLeaderboard.map((entry, idx) => (
                <tr key={entry.id}>
                  <td className="py-2 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                  <td className="py-2 font-medium text-slate-900">{entry.nom}</td>
                  <td className="py-2 font-mono text-slate-700 tabular-nums">{entry.casReussis}</td>
                  <td className="py-2 font-mono text-slate-700 tabular-nums">
                    {entry.meilleureNote}/100
                  </td>
                  <td className="py-2 font-mono text-right font-semibold text-teal-800 tabular-nums">
                    {entry.xp} XP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Badges */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">{UI_TEXT.dashboard.badgesTitle}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = progress.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-3.5 flex items-center gap-3 ${
                  unlocked
                    ? 'border-teal-200 bg-teal-50/40'
                    : 'border-slate-200 bg-slate-50/50 opacity-75'
                }`}
              >
                {unlocked ? (
                  <Award className="h-5 w-5 text-teal-700 shrink-0" />
                ) : (
                  <ShieldCheck className="h-5 w-5 text-slate-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="truncate">{badge.titre}</span>
                    {unlocked && <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-600 truncate">{badge.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Enseignant & Reset */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {UI_TEXT.dashboard.teacherModeTitle}
          </h2>
          <p className="text-xs text-slate-600">{UI_TEXT.dashboard.teacherModeDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTeacherUnlock}
            className={`min-h-[44px] rounded-xl border px-4 text-xs font-bold transition-colors whitespace-nowrap ${
              progress.teacherUnlockAll
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {progress.teacherUnlockAll ? 'Accès complet ✓' : 'Tout débloquer'}
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-red-700 hover:bg-red-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{UI_TEXT.dashboard.resetProgress}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] rounded-xl bg-red-600 px-3.5 text-xs font-bold text-white"
              >
                {UI_TEXT.dashboard.resetConfirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700"
              >
                {UI_TEXT.dashboard.resetCancel}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
