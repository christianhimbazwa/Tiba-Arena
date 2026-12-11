import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Play, RotateCcw } from 'lucide-react';
import type { ClinicalCase, PlayerProgress } from '../types/clinical';
import { UI_TEXT } from '../i18n/fr';

interface RevisionViewProps {
  cases: ClinicalCase[];
  progress: PlayerProgress;
  onStartCase: (clinicalCase: ClinicalCase) => void;
  onMarkReviewed: (caseId: string) => void;
}

export const RevisionView: React.FC<RevisionViewProps> = ({
  cases,
  progress,
  onStartCase,
  onMarkReviewed,
}) => {
  const [showRefs, setShowRefs] = useState(false);
  const dueCards = progress.revisionDeck.filter((c) => c.intervalLevel < 3);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{UI_TEXT.revision.title}</h1>
          <p className="text-sm text-slate-600">{UI_TEXT.revision.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowRefs((v) => !v)}
          className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-sky-800 hover:bg-slate-50"
        >
          {showRefs ? 'Masquer fiches OMS' : `Fiches OMS (${cases.length} cas)`}
        </button>
      </div>

      {/* Fiches facultatives détaillées pour les 12 cas */}
      {showRefs && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {cases.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="text-xs font-bold text-teal-800">
                {UI_TEXT.modes[c.mode].label} · {c.pathologie}
              </div>
              <div className="text-sm font-bold text-slate-900">{c.titre}</div>
              <p className="text-xs leading-relaxed text-slate-700">{c.explication}</p>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                <span>{c.reference}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {dueCards.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-teal-700" />
          <h2 className="mt-2 text-base font-bold text-slate-900">{UI_TEXT.revision.emptyTitle}</h2>
          <p className="mt-1 text-xs text-slate-600">{UI_TEXT.revision.emptyDesc}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {dueCards.map((card) => {
            const targetCase = cases.find((c) => c.id === card.caseId);
            return (
              <article
                key={card.caseId}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{card.caseTitre}</h3>
                  <span className="font-mono text-xs text-slate-500">{card.intervalLevel}/3</span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-red-200 bg-red-50/50 p-3">
                    <strong className="text-red-800">{UI_TEXT.revision.yourMistake} : </strong>
                    {card.erreurCommise}
                  </div>
                  <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3">
                    <strong className="text-teal-800">{UI_TEXT.revision.correctApproach} : </strong>
                    {card.bonneReponse}
                  </div>
                </div>

                <p className="text-xs text-slate-700">{card.explication}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500">{card.reference}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onMarkReviewed(card.caseId)}
                      className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{UI_TEXT.revision.markReviewedBtn}</span>
                    </button>
                    {targetCase && (
                      <button
                        type="button"
                        onClick={() => onStartCase(targetCase)}
                        className="min-h-[40px] rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white inline-flex items-center gap-1"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{UI_TEXT.revision.practiceNowBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
