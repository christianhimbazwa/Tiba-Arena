import React from 'react';
import {
  AlertTriangle,
  Crown,
  HeartHandshake,
  PackageCheck,
  RotateCcw,
  Stethoscope,
  Trophy,
} from 'lucide-react';
import type { SurvivMatchResult } from '../../types/surviv';

interface SurvivResultsScreenProps {
  result: SurvivMatchResult;
  onReplay: () => void;
  onOpenClassicCases: () => void;
}

export const SurvivResultsScreen: React.FC<SurvivResultsScreenProps> = ({
  result,
  onReplay,
  onOpenClassicCases,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border-4 border-slate-900 bg-white overflow-hidden">
        {/* Bandeau Top 1 */}
        <div
          className={`px-6 py-5 flex items-center justify-between border-b-4 border-slate-900 ${
            result.wonTop1 ? 'bg-amber-400' : 'bg-teal-700 text-white'
          }`}
        >
          <div className="flex items-center gap-3">
            {result.wonTop1 ? (
              <Crown className="h-9 w-9 text-slate-900 shrink-0" />
            ) : (
              <Trophy className="h-8 w-8 text-amber-300 shrink-0" />
            )}
            <div>
              <div
                className={`font-display text-2xl font-extrabold tracking-tight ${
                  result.wonTop1 ? 'text-slate-900' : 'text-white'
                }`}
              >
                {result.wonTop1 ? 'TOP 1 !' : `#${result.rank} / ${result.totalTeams}`}
              </div>
              <div
                className={`text-xs font-bold ${
                  result.wonTop1 ? 'text-slate-900/80' : 'text-teal-100'
                }`}
              >
                {result.causeOfEnd === 'dead'
                  ? 'Épuisé par la zone rouge'
                  : result.causeOfEnd === 'all_saved'
                    ? 'Tous sauvés !'
                    : 'Fin des 4 minutes'}
              </div>
            </div>
          </div>

          <div
            className={`font-mono text-2xl font-extrabold tabular-nums ${
              result.wonTop1 ? 'text-slate-900' : 'text-white'
            }`}
          >
            {result.score} pts
          </div>
        </div>

        {/* Chiffres visuels en images */}
        <div className="grid grid-cols-3 gap-2.5 p-4 bg-slate-50 border-b border-slate-200">
          <div className="rounded-xl border-2 border-slate-900 bg-white p-3 text-center">
            <HeartHandshake className="h-6 w-6 text-teal-700 mx-auto" />
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums">
              {result.patientsSaved}
            </div>
            <div className="text-[11px] font-bold text-slate-600">Sauvés</div>
          </div>

          <div className="rounded-xl border-2 border-slate-900 bg-white p-3 text-center">
            <AlertTriangle className="h-6 w-6 text-red-600 mx-auto" />
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums">
              {result.errors}
            </div>
            <div className="text-[11px] font-bold text-slate-600">Erreurs</div>
          </div>

          <div className="rounded-xl border-2 border-slate-900 bg-white p-3 text-center">
            <PackageCheck className="h-6 w-6 text-sky-700 mx-auto" />
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums">
              {result.itemsUsed}
            </div>
            <div className="text-[11px] font-bold text-slate-600">Objets</div>
          </div>
        </div>

        {/* Classement 16 équipes */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1.5">
          {result.leaderboard.map((row, idx) => (
            <div
              key={`${row.name}-${idx}`}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                row.isPlayer
                  ? 'border-2 border-slate-900 bg-teal-50 text-slate-900'
                  : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono w-6 text-slate-500 tabular-nums">#{idx + 1}</span>
                <span
                  className="h-3.5 w-3.5 rounded-full border-2 border-slate-900 shrink-0"
                  style={{ backgroundColor: row.color }}
                />
                <span>{row.name}</span>
              </div>
              <div className="flex items-center gap-4 font-mono tabular-nums">
                <span className="text-teal-800">{row.saved} ♥</span>
                <span>{row.score}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenClassicCases}
            className="min-h-[48px] rounded-xl border-2 border-slate-900 bg-white px-4 text-xs font-bold text-slate-800 flex items-center gap-1.5"
          >
            <Stethoscope className="h-4 w-4 text-teal-700" />
            <span>Cas</span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="flex-1 min-h-[48px] rounded-xl border-2 border-slate-900 bg-teal-700 text-sm font-extrabold text-white hover:bg-teal-800 flex items-center justify-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Rejouer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
