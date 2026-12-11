import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  FlaskConical,
  HelpCircle,
  Monitor,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { ClinicalCase, ClinicalChoice, CompetencyScores } from '../types/clinical';
import { UI_TEXT } from '../i18n/fr';
import { soundEngine } from '../utils/sound';
import { PatientAvatar } from './PatientAvatar';
import { DosageCalculator } from './DosageCalculator';
import { PatientDialoguePanel } from './interactive/PatientDialoguePanel';
import { OfficineBench } from './interactive/OfficineBench';
import { MedicineDatabaseModal } from './interactive/MedicineDatabaseModal';
import { ClinicalExamTools } from './interactive/ClinicalExamTools';
import { GestureMiniGame } from './interactive/GestureMiniGame';
import { TutorCoachWidget } from './interactive/TutorModal';
import { ConfettiBurst } from './interactive/ConfettiBurst';
import {
  LifeHeartGauge,
  ThermometerGauge,
  TutorialHandPointer,
} from './interactive/VisualVitalsGauge';
import { PhotorealisticActorClip } from './media/PhotorealisticActorClip';
import { MEDIA_CATALOG } from '../utils/mediaRegistry';

interface CasePlayerProps {
  clinicalCase: ClinicalCase;
  isDailyChallenge?: boolean;
  lowPowerStillMode?: boolean;
  onExit: () => void;
  onComplete: (outcome: {
    reussi: boolean;
    securiteFinale: number;
    discoveredAllCritical: boolean;
    mistakeText?: string;
    correctText: string;
    scores: CompetencyScores;
    isDailyChallenge?: boolean;
  }) => { xpEarned: number; newlyUnlockedBadges: string[] };
  onNextRecommended: () => void;
}

function toShortSentence(text: string): string {
  const firstPart = text.split(/[.:!]/)[0]?.trim() || text.trim();
  const words = firstPart.split(/\s+/);
  if (words.length <= 10) return `${firstPart}.`;
  return `${words.slice(0, 10).join(' ')}…`;
}

export const CasePlayer: React.FC<CasePlayerProps> = ({
  clinicalCase,
  isDailyChallenge = false,
  lowPowerStillMode = false,
  onExit,
  onComplete,
  onNextRecommended,
}) => {
  const [safety, setSafety] = useState<number>(100);
  const [revealedClues, setRevealedClues] = useState<string[]>([]);
  const [revealedExams, setRevealedExams] = useState<string[]>([]);
  const [calcInput, setCalcInput] = useState<string>('');
  const [calcStatus, setCalcStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [showFormula, setShowFormula] = useState<boolean>(false);

  const [dbOpen, setDbOpen] = useState<boolean>(false);
  const [whyOpen, setWhyOpen] = useState<boolean>(false);
  const [prescriptionZoom, setPrescriptionZoom] = useState<boolean>(false);
  const [prescriptionFlagged, setPrescriptionFlagged] = useState<boolean>(false);

  const [actionLog, setActionLog] = useState<string[]>([]);
  const [questionsAskedCount, setQuestionsAskedCount] = useState<number>(0);
  const [benchScores, setBenchScores] = useState({
    shelfScore: 100,
    dosingScore: 100,
    counselingScore: 100,
    ready: true,
  });
  const [miniGameScore, setMiniGameScore] = useState<number>(100);

  const [surpriseTriggered, setSurpriseTriggered] = useState<boolean>(false);
  const [surpriseResolved, setSurpriseResolved] = useState<boolean>(false);
  const [surpriseFeedback, setSurpriseFeedback] = useState<string | null>(null);

  const [awaitingFollowUp, setAwaitingFollowUp] = useState<boolean>(false);
  const [followUpFeedback, setFollowUpFeedback] = useState<string | null>(null);

  const [selectedChoice, setSelectedChoice] = useState<ClinicalChoice | null>(null);
  const [wrongChoiceIds, setWrongChoiceIds] = useState<string[]>([]);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [caseFailed, setCaseFailed] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(clinicalCase.timerSecondes || 0);
  const [timedOut, setTimedOut] = useState<boolean>(false);
  const [livePulseOffset, setLivePulseOffset] = useState<number>(0);
  const [finalScores, setFinalScores] = useState<CompetencyScores | null>(null);
  const [completionReward, setCompletionReward] = useState<{
    xpEarned: number;
    newlyUnlockedBadges: string[];
  } | null>(null);
  const [liveClipAction, setLiveClipAction] = useState<string>('vitals');

  useEffect(() => {
    setSafety(100);
    setRevealedClues([]);
    setRevealedExams([]);
    setCalcInput('');
    setCalcStatus('idle');
    setShowFormula(false);
    setDbOpen(false);
    setWhyOpen(false);
    setPrescriptionZoom(false);
    setPrescriptionFlagged(false);
    setActionLog([]);
    setQuestionsAskedCount(0);
    setBenchScores({
      shelfScore: clinicalCase.officineInteractive ? 50 : 100,
      dosingScore: clinicalCase.officineInteractive?.dosageCurseur ? 40 : 100,
      counselingScore: clinicalCase.officineInteractive?.conseilsACocher.length ? 40 : 100,
      ready: !clinicalCase.officineInteractive,
    });
    setMiniGameScore(clinicalCase.miniJeuType ? 50 : 100);
    setSurpriseTriggered(false);
    setSurpriseResolved(false);
    setSurpriseFeedback(null);
    setAwaitingFollowUp(false);
    setFollowUpFeedback(null);
    setSelectedChoice(null);
    setWrongChoiceIds([]);
    setIsFinished(false);
    setCaseFailed(false);
    setTimeLeft(clinicalCase.timerSecondes || 0);
    setTimedOut(false);
    setFinalScores(null);
    setCompletionReward(null);
  }, [clinicalCase]);

  const appendLog = (entry: string) => {
    setActionLog((prev) => [...prev, entry]);
    if (entry.toLowerCase().includes('examen')) setLiveClipAction('vitals');
    else if (entry.toLowerCase().includes('comptoir')) setLiveClipAction('pill');
    else if (entry.toLowerCase().includes('juste')) setLiveClipAction('healed_smile');
  };

  useEffect(() => {
    if (isFinished) return;
    const id = window.setInterval(() => {
      setLivePulseOffset((prev) => (prev === 0 ? 2 : prev === 2 ? -1 : 0));
    }, 3500);
    return () => window.clearInterval(id);
  }, [isFinished]);

  useEffect(() => {
    if (
      clinicalCase.evenementSurprise &&
      !surpriseTriggered &&
      !isFinished &&
      actionLog.length >= 2
    ) {
      setSurpriseTriggered(true);
      soundEngine.playClueRevealed();
    }
  }, [clinicalCase.evenementSurprise, surpriseTriggered, isFinished, actionLog.length]);

  const correctChoice = useMemo(
    () => clinicalCase.choix.find((c) => c.estCorrect) || clinicalCase.choix[0],
    [clinicalCase],
  );

  const criticalClues = useMemo(
    () => clinicalCase.elementsCaches.filter((e) => e.indiceCritique),
    [clinicalCase],
  );

  const discoveredAllCritical = useMemo(
    () => criticalClues.every((c) => revealedClues.includes(c.id)),
    [criticalClues, revealedClues],
  );

  // Étape active du tutoriel en jouant (sans écran de règles)
  const tutorialStep = useMemo(() => {
    if (isFinished || clinicalCase.id !== 'cas-01') return 'none';
    if (questionsAskedCount === 0) return 'question';
    if (actionLog.filter((a) => a.startsWith('Comptoir')).length === 0) return 'shelf';
    return 'decide';
  }, [isFinished, clinicalCase.id, questionsAskedCount, actionLog]);

  useEffect(() => {
    if (clinicalCase.mode !== 'urgence' || !clinicalCase.timerSecondes || isFinished) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        if (prev <= 11) soundEngine.playTimerTick();
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [clinicalCase.id, clinicalCase.mode, clinicalCase.timerSecondes, isFinished]);

  const computeCompetencies = (
    finalSafety: number,
    reussi: boolean,
    extraFollowUp: number,
  ): CompetencyScores => {
    const clueRatio =
      clinicalCase.elementsCaches.length > 0
        ? revealedClues.length / clinicalCase.elementsCaches.length
        : 1;
    const ecoute = Math.min(
      100,
      Math.round(clueRatio * 75 + Math.min(questionsAskedCount, 3) * 8 + (discoveredAllCritical ? 10 : 0)),
    );
    const securite = Math.max(0, Math.min(100, finalSafety));
    const calculGestes = Math.round(
      clinicalCase.officineInteractive
        ? (benchScores.shelfScore + benchScores.dosingScore) / 2
        : clinicalCase.miniJeuType
          ? miniGameScore
          : calcStatus === 'valid'
            ? 100
            : reussi
              ? 80
              : 40,
    );
    const conseil = Math.min(
      100,
      Math.round(
        (clinicalCase.officineInteractive ? benchScores.counselingScore : reussi ? 85 : 40) +
          extraFollowUp,
      ),
    );
    const globale = Math.round((ecoute + securite + calculGestes + conseil) / 4);
    return { ecoute, securite, calculGestes, conseil, globale };
  };

  useEffect(() => {
    if (
      clinicalCase.mode === 'urgence' &&
      clinicalCase.timerSecondes &&
      timeLeft === 0 &&
      !isFinished
    ) {
      setTimedOut(true);
      setSafety(0);
      setIsFinished(true);
      setCaseFailed(true);
      soundEngine.playError(true);
      soundEngine.speak('Temps écoulé.');
      const scores = computeCompetencies(0, false, 0);
      setFinalScores(scores);
      const reward = onComplete({
        reussi: false,
        securiteFinale: 0,
        discoveredAllCritical,
        mistakeText: 'Délai dépassé.',
        correctText: correctChoice.label,
        scores,
        isDailyChallenge,
      });
      setCompletionReward(reward);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, clinicalCase.mode, clinicalCase.timerSecondes, isFinished]);

  const handleRevealExam = (examId: string) => {
    if (revealedExams.includes(examId) || isFinished) return;
    const exam = clinicalCase.examensDisponibles?.find((e) => e.id === examId);
    setRevealedExams((prev) => [...prev, examId]);
    soundEngine.playClueRevealed();
    if (exam) appendLog(`Examen : ${exam.nom}`);
  };

  const handleVerifyCalculation = () => {
    if (!clinicalCase.calcul) return;
    const numeric = parseFloat(calcInput.replace(',', '.').trim());
    if (Number.isNaN(numeric)) {
      setCalcStatus('invalid');
      soundEngine.playError(false);
      return;
    }
    const diff = Math.abs(numeric - clinicalCase.calcul.valeurAttendue);
    if (diff <= clinicalCase.calcul.tolerance) {
      setCalcStatus('valid');
      soundEngine.playSuccess();
      appendLog(`Calcul juste : ${numeric} ${clinicalCase.calcul.unite}`);
    } else {
      setCalcStatus('invalid');
      setSafety((prev) => Math.max(20, prev - 15));
      soundEngine.playError(false);
    }
  };

  const finalizeSuccess = (finalSafety: number, extraFollowUp: number) => {
    setAwaitingFollowUp(false);
    setIsFinished(true);
    setCaseFailed(false);
    soundEngine.playSuccess();
    soundEngine.speak(UI_TEXT.player.submitFeedbackCorrect);
    const scores = computeCompetencies(finalSafety, true, extraFollowUp);
    setFinalScores(scores);
    const reward = onComplete({
      reussi: true,
      securiteFinale: finalSafety,
      discoveredAllCritical,
      correctText: correctChoice.label,
      scores,
      isDailyChallenge,
    });
    setCompletionReward(reward);
  };

  const handleSelectChoice = (choice: ClinicalChoice) => {
    if (isFinished || awaitingFollowUp) return;

    setSelectedChoice(choice);
    appendLog(`Choix : ${toShortSentence(choice.label)}`);

    if (choice.estCorrect) {
      const hasUncalculatedWarning =
        clinicalCase.mode === 'calcul' && clinicalCase.calcul && calcStatus !== 'valid';
      const shelfPenalty =
        clinicalCase.officineInteractive && benchScores.shelfScore < 70 ? 15 : 0;
      const finalSafety = Math.max(
        40,
        safety - (hasUncalculatedWarning ? 15 : 0) - shelfPenalty,
      );
      setSafety(finalSafety);

      if (clinicalCase.suiviJ3) {
        setAwaitingFollowUp(true);
        soundEngine.playClueRevealed();
        soundEngine.speak('Trois jours plus tard, le patient revient.');
      } else {
        finalizeSuccess(finalSafety, 0);
      }
    } else {
      const nextSafety = Math.max(0, safety - choice.perteSecurite);
      setSafety(nextSafety);
      setWrongChoiceIds((prev) => Array.from(new Set([...prev, choice.id])));
      const isGrave = choice.graviteErreur === 'grave' || nextSafety === 0;
      soundEngine.playError(isGrave);
      soundEngine.speak(toShortSentence(choice.feedbackSpecifique));

      if (nextSafety === 0 || choice.graviteErreur === 'grave') {
        setIsFinished(true);
        setCaseFailed(true);
        const scores = computeCompetencies(nextSafety, false, 0);
        setFinalScores(scores);
        const reward = onComplete({
          reussi: false,
          securiteFinale: nextSafety,
          discoveredAllCritical,
          mistakeText: choice.label,
          correctText: correctChoice.label,
          scores,
          isDailyChallenge,
        });
        setCompletionReward(reward);
      }
    }
  };

  const handleFollowUpOption = (opt: {
    id: string;
    label: string;
    estCorrect: boolean;
    feedback: string;
  }) => {
    setFollowUpFeedback(toShortSentence(opt.feedback));
    const bonus = opt.estCorrect ? 10 : -15;
    const nextSafety = opt.estCorrect ? safety : Math.max(30, safety - 15);
    setSafety(nextSafety);
    finalizeSuccess(nextSafety, bonus);
  };

  const handleRetry = () => {
    setSafety(100);
    setRevealedClues([]);
    setRevealedExams([]);
    setCalcInput('');
    setCalcStatus('idle');
    setShowFormula(false);
    setWhyOpen(false);
    setPrescriptionFlagged(false);
    setActionLog([]);
    setQuestionsAskedCount(0);
    setSurpriseTriggered(false);
    setSurpriseResolved(false);
    setSurpriseFeedback(null);
    setAwaitingFollowUp(false);
    setFollowUpFeedback(null);
    setSelectedChoice(null);
    setWrongChoiceIds([]);
    setIsFinished(false);
    setCaseFailed(false);
    setTimeLeft(clinicalCase.timerSecondes || 0);
    setTimedOut(false);
    setFinalScores(null);
    setCompletionReward(null);
  };

  const safetyStateLabel =
    safety === 0
      ? UI_TEXT.player.safetyStates.interrupted
      : safety <= 40
        ? UI_TEXT.player.safetyStates.critical
        : safety < 80
          ? UI_TEXT.player.safetyStates.vigilance
          : UI_TEXT.player.safetyStates.stable;

  const livePulseDisplay = useMemo(() => {
    const raw = clinicalCase.patient.constantes.pouls;
    if (!raw) return null;
    const match = raw.match(/\d+/);
    if (!match) return raw;
    const base = parseInt(match[0], 10);
    const stressDelta = safety < 70 ? 8 : 0;
    return raw.replace(match[0], String(base + livePulseOffset + stressDelta));
  }, [clinicalCase.patient.constantes.pouls, livePulseOffset, safety]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5">
      <ConfettiBurst active={isFinished && !caseFailed} />
      <MedicineDatabaseModal isOpen={dbOpen} onClose={() => setDbOpen(false)} />

      {/* Modale facultative « Pourquoi ? » (Explication + Référence OMS) */}
      {whyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <BookOpen className="h-4 w-4 text-teal-700" />
                <span>{UI_TEXT.verbs.why}</span>
              </div>
              <button
                type="button"
                onClick={() => setWhyOpen(false)}
                aria-label="Fermer"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-slate-800">{clinicalCase.explication}</p>
            <div className="text-xs font-medium text-slate-600">
              <strong>{UI_TEXT.player.frequentErrors} :</strong>{' '}
              {clinicalCase.erreursFrequentes.join(' · ')}
            </div>
            <div className="text-xs font-semibold text-teal-800">
              {UI_TEXT.player.referenceLabel} : {clinicalCase.reference}
            </div>
            <button
              type="button"
              onClick={() => setWhyOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Compris
            </button>
          </div>
        </div>
      )}

      {/* Barre d'état visuelle en haut */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900 min-h-[44px]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{UI_TEXT.player.backToList}</span>
        </button>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => setDbOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Monitor className="h-4 w-4 text-sky-700" />
            <span>Médicaments</span>
          </button>

          {clinicalCase.mode === 'urgence' && clinicalCase.timerSecondes && (
            <div
              className={`flex items-center gap-1.5 text-sm font-mono font-bold tabular-nums ${
                timeLeft <= 15 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{timeLeft} s</span>
            </div>
          )}

          <LifeHeartGauge
            safety={safety}
            label={UI_TEXT.player.patientSafety}
            stateLabel={safetyStateLabel}
          />
        </div>
      </div>

      {/* Décor photoréaliste du lieu de soin */}
      {(() => {
        const envKey =
          clinicalCase.mode === 'officine'
            ? 'officine'
            : clinicalCase.mode === 'consultation'
              ? 'consultation'
              : clinicalCase.mode === 'urgence'
                ? 'ambulance'
                : 'dispensaire';
        const env = MEDIA_CATALOG.environments[envKey];
        const charKey =
          clinicalCase.patient.avatarType === 'femme_enceinte'
            ? 'patient_femme_enceinte'
            : clinicalCase.patient.avatarType === 'aine'
              ? 'patient_aine'
              : clinicalCase.patient.avatarType === 'homme_adulte'
                ? 'patient_homme'
                : clinicalCase.patient.avatarType === 'femme_adulte'
                  ? 'patient_femme'
                  : 'patient_enfant_mere';
        return (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <div className="sm:col-span-9 relative h-24 sm:h-28 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
              <img
                src={env.posterImage}
                alt={env.label}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent px-4 py-2 flex items-center justify-between text-xs text-white">
                <span className="font-bold">Scène · {env.label}</span>
              </div>
            </div>
            <PhotorealisticActorClip
              actionKey={isFinished && !caseFailed ? 'healed_smile' : liveClipAction}
              characterKey={charKey}
              stillOnly={lowPowerStillMode}
              className="sm:col-span-3 h-24 sm:h-28"
            />
          </div>
        );
      })()}

      {/* Corps de la scène */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Colonne gauche : Patient + Jauges visuelles + Ordonnance courte + Tuteur */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="flex items-center gap-3.5">
              <PatientAvatar
                avatarType={clinicalCase.patient.avatarType}
                prenom={clinicalCase.patient.prenom}
                size="md"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-teal-800">
                  {UI_TEXT.modes[clinicalCase.mode].label} · {UI_TEXT.levels[clinicalCase.niveau]}
                </div>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  {clinicalCase.patient.prenom}
                </h2>
                <div className="text-xs font-mono text-slate-600 tabular-nums">
                  {clinicalCase.patient.ageTexte} · {clinicalCase.patient.poidsKg} kg
                </div>
              </div>
            </div>

            {/* Jauges visuelles des constantes */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <ThermometerGauge temperatureText={clinicalCase.patient.constantes.temperature} />

              {livePulseDisplay && (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                  <Activity className="h-5 w-5 text-sky-700 shrink-0" />
                  <div>
                    <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {livePulseDisplay}
                    </div>
                    <div className="text-[11px] text-slate-500">Pouls</div>
                  </div>
                </div>
              )}

              {clinicalCase.patient.constantes.tension && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                  <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {clinicalCase.patient.constantes.tension}
                  </div>
                  <div className="text-[11px] text-slate-500">Tension</div>
                </div>
              )}

              {clinicalCase.patient.constantes.spo2 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                  <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {clinicalCase.patient.constantes.spo2}
                  </div>
                  <div className="text-[11px] text-slate-500">SpO2</div>
                </div>
              )}
            </div>
          </div>

          <TutorCoachWidget
            clinicalCase={clinicalCase}
            actionsDone={actionLog}
            revealedClueIds={revealedClues}
          />

          {/* Ordonnance courte (nom, dosage, 1 ligne) */}
          {clinicalCase.ordonnance && (
            <div className="rounded-xl border border-sky-200 bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-sky-900">
                  <FileText className="h-4 w-4 text-sky-700" />
                  <span>{UI_TEXT.player.prescriptionTitle}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPrescriptionZoom((v) => !v)}
                  className="text-xs font-semibold text-sky-700"
                >
                  {prescriptionZoom ? '−' : '+'}
                </button>
              </div>
              <ul
                className={`space-y-1 font-mono text-slate-900 ${
                  prescriptionZoom ? 'text-sm bg-sky-50/50 p-2.5 rounded-lg' : 'text-xs'
                }`}
              >
                {clinicalCase.ordonnance.lignes.map((ligne, idx) => (
                  <li key={idx}>{ligne}</li>
                ))}
              </ul>
              {clinicalCase.ordonnance.erreurPrescrite && (
                <button
                  type="button"
                  disabled={prescriptionFlagged || isFinished}
                  onClick={() => {
                    setPrescriptionFlagged(true);
                    soundEngine.playClueRevealed();
                    appendLog('Erreur repérée sur ordonnance');
                  }}
                  className={`w-full min-h-[42px] rounded-xl border px-3 text-xs font-semibold ${
                    prescriptionFlagged
                      ? 'border-teal-600 bg-teal-50 text-teal-900'
                      : 'border-amber-300 bg-amber-50 text-amber-900'
                  }`}
                >
                  {prescriptionFlagged ? 'Anomalie signalée ✓' : 'Signaler erreur'}
                </button>
              )}
            </div>
          )}
        </aside>

        {/* Colonne droite : Scène d'action */}
        <div className="lg:col-span-8 space-y-5">
          {/* Événement surprise */}
          {surpriseTriggered && !surpriseResolved && clinicalCase.evenementSurprise && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <Bell className="h-4 w-4 text-amber-700" />
                <span>{clinicalCase.evenementSurprise.titre}</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {clinicalCase.evenementSurprise.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSurpriseResolved(true);
                      setSurpriseFeedback(toShortSentence(opt.feedback));
                      if (opt.deltaSecurite !== 0) {
                        setSafety((prev) => Math.max(10, prev + opt.deltaSecurite));
                      }
                      if (opt.estCorrect) soundEngine.playSuccess();
                      else soundEngine.playError(false);
                    }}
                    className="min-h-[46px] rounded-xl border border-amber-300 bg-white p-3 text-left text-xs font-semibold text-slate-900 hover:bg-amber-100/60"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {surpriseFeedback && (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800">
              {surpriseFeedback}
            </div>
          )}

          {/* Dialogue libre Gemini + Icônes + Voix auto */}
          <PatientDialoguePanel
            clinicalCase={clinicalCase}
            revealedClueIds={revealedClues}
            safety={safety}
            disabled={isFinished}
            showTutorialHint={tutorialStep === 'question'}
            onRevealClues={(ids) => {
              setRevealedClues((prev) => Array.from(new Set([...prev, ...ids])));
            }}
            onQuestionCountChange={setQuestionsAskedCount}
            onActionLog={appendLog}
          />

          {/* Banc d'Officine interactif */}
          {clinicalCase.officineInteractive && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <OfficineBench
                config={clinicalCase.officineInteractive}
                patientPrenom={clinicalCase.patient.prenom}
                disabled={isFinished}
                showTutorialHint={tutorialStep === 'shelf'}
                onActionLog={appendLog}
                onBenchScoreChange={setBenchScores}
              />
            </div>
          )}

          {/* Outils d'examen clinique */}
          {(clinicalCase.mode === 'consultation' ||
            clinicalCase.mode === 'urgence' ||
            clinicalCase.auscultationZoneData) && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <ClinicalExamTools clinicalCase={clinicalCase} onActionLog={appendLog} />
            </div>
          )}

          {/* Examens */}
          {clinicalCase.examensDisponibles && clinicalCase.examensDisponibles.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FlaskConical className="h-4 w-4 text-sky-700" />
                <span>{UI_TEXT.player.examsTitle}</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {clinicalCase.examensDisponibles.map((exam) => {
                  const isRevealed = revealedExams.includes(exam.id);
                  return (
                    <div
                      key={exam.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">{exam.nom}</span>
                        {!isRevealed && !isFinished && (
                          <button
                            type="button"
                            onClick={() => handleRevealExam(exam.id)}
                            className="min-h-[36px] rounded-lg bg-sky-700 px-3 text-xs font-semibold text-white"
                          >
                            Tester
                          </button>
                        )}
                      </div>
                      {isRevealed && (
                        <p className="mt-2 pt-2 border-t border-slate-200 text-xs font-medium text-slate-800">
                          {exam.resultat}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mini-jeu gestes */}
          {clinicalCase.miniJeuType && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <GestureMiniGame
                type={clinicalCase.miniJeuType}
                onComplete={(ok, summary) => {
                  setMiniGameScore(ok ? 100 : 50);
                  appendLog(summary);
                }}
              />
            </div>
          )}

          {/* Calculatrice de doses */}
          {clinicalCase.mode === 'calcul' && clinicalCase.calcul && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900">{UI_TEXT.player.calcTitle}</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={calcInput}
                      onChange={(e) => {
                        setCalcInput(e.target.value);
                        setCalcStatus('idle');
                      }}
                      placeholder={clinicalCase.calcul.unite}
                      className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-base text-slate-900 tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCalculation}
                      disabled={isFinished}
                      className="min-h-[46px] shrink-0 rounded-xl bg-sky-700 px-4 text-sm font-semibold text-white"
                    >
                      {UI_TEXT.player.calcVerifyBtn}
                    </button>
                  </div>

                  {calcStatus === 'valid' && (
                    <div className="text-xs font-bold text-teal-800 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Calcul exact !</span>
                    </div>
                  )}
                  {calcStatus === 'invalid' && (
                    <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                      <XCircle className="h-4 w-4" />
                      <span>Résultat incorrect.</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowFormula((v) => !v)}
                    className="text-xs font-semibold text-sky-700"
                  >
                    {UI_TEXT.player.calcFormulaHintBtn}
                  </button>
                  {showFormula && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs font-mono text-slate-800">
                      {clinicalCase.calcul.formuleAide}
                    </div>
                  )}
                </div>

                <DosageCalculator
                  unite={clinicalCase.calcul.unite}
                  onApplyValue={(val) => {
                    setCalcInput(val);
                    setCalcStatus('idle');
                  }}
                />
              </div>
            </div>
          )}

          {/* Décision finale (1 mot consigne) */}
          {!awaitingFollowUp && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {UI_TEXT.player.decisionTitle}
                </h2>
                {tutorialStep === 'decide' && <TutorialHandPointer stepLabel="Valide" />}
              </div>

              <div className="space-y-2.5">
                {clinicalCase.choix.map((choice, index) => {
                  const isTriedWrong = wrongChoiceIds.includes(choice.id);
                  const isChosenCorrect = isFinished && !caseFailed && choice.estCorrect;
                  const showAsSolution = isFinished && caseFailed && choice.estCorrect;

                  let styleClass =
                    'border-slate-200 bg-white text-slate-900 hover:border-teal-600';
                  if (isChosenCorrect || showAsSolution) {
                    styleClass = 'border-teal-600 bg-teal-50 text-slate-900';
                  } else if (isTriedWrong) {
                    styleClass = 'border-red-300 bg-red-50 text-slate-700';
                  }

                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={isFinished || isTriedWrong}
                      onClick={() => handleSelectChoice(choice)}
                      className={`w-full min-h-[54px] rounded-xl border p-4 text-left transition-colors flex items-center gap-3 ${styleClass}`}
                    >
                      <span className="font-mono text-xs font-bold text-slate-500 shrink-0">
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span className="flex-1 text-sm font-semibold leading-snug">
                        {choice.label}
                      </span>
                      {(isChosenCorrect || showAsSolution) && (
                        <CheckCircle2 className="h-5 w-5 text-teal-700 shrink-0" />
                      )}
                      {isTriedWrong && <XCircle className="h-5 w-5 text-red-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Second tour J+3 */}
          {awaitingFollowUp && clinicalCase.suiviJ3 && (
            <div className="rounded-xl border border-teal-300 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 text-base font-bold text-teal-900">
                <CalendarClock className="h-5 w-5 text-teal-700" />
                <span>3 jours plus tard</span>
              </div>
              <p className="text-sm font-medium text-slate-800">
                {toShortSentence(clinicalCase.suiviJ3.contexteJ3)}
              </p>
              <div className="space-y-2">
                {clinicalCase.suiviJ3.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFollowUpOption(opt)}
                    className="w-full min-h-[52px] rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left text-sm font-semibold text-slate-900 hover:border-teal-600"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Retour erreur immédiat (1 courte phrase + Pourquoi ?) */}
          {selectedChoice && !selectedChoice.estCorrect && !isFinished && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-bold text-red-900">
                <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
                <span>{toShortSentence(selectedChoice.feedbackSpecifique)}</span>
              </div>
              <button
                type="button"
                onClick={() => setWhyOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-red-200 px-3 py-1.5 text-xs font-bold text-red-800"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{UI_TEXT.verbs.why}</span>
              </button>
            </div>
          )}

          {/* Débriefing ultra-visuel : Vert/Rouge + 1 phrase + Pourquoi ? + Score /100 */}
          {isFinished && (
            <div
              className={`rounded-xl border p-5 space-y-5 ${
                caseFailed ? 'border-red-300 bg-red-50/40' : 'border-teal-300 bg-teal-50/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {caseFailed ? (
                    <XCircle className="h-8 w-8 text-red-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-8 w-8 text-teal-700 shrink-0" />
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {caseFailed
                        ? timedOut
                          ? UI_TEXT.player.timeUpMessage
                          : UI_TEXT.player.graveErrorTag
                        : UI_TEXT.player.submitFeedbackCorrect}
                    </h3>
                    <p className="text-sm font-medium text-slate-800">
                      {followUpFeedback ||
                        toShortSentence(
                          selectedChoice?.feedbackSpecifique || correctChoice.feedbackSpecifique,
                        )}
                    </p>
                  </div>
                </div>

                {completionReward && finalScores && (
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-xl font-bold text-teal-800">{finalScores.globale}/100</div>
                    <div className="text-xs font-bold text-sky-800">
                      +{completionReward.xpEarned} XP
                    </div>
                  </div>
                )}
              </div>

              {finalScores && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { label: 'Écoute', value: finalScores.ecoute },
                    { label: 'Sécurité', value: finalScores.securite },
                    { label: 'Gestes', value: finalScores.calculGestes },
                    { label: 'Conseil', value: finalScores.conseil },
                  ].map((comp) => (
                    <div
                      key={comp.label}
                      className="rounded-xl border border-slate-200 bg-white p-2.5 text-center"
                    >
                      <div className="text-[11px] font-semibold text-slate-500">{comp.label}</div>
                      <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {comp.value}%
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWhyOpen(true)}
                    className="inline-flex items-center gap-1.5 min-h-[46px] rounded-xl border border-sky-200 bg-white px-4 text-sm font-bold text-sky-800 hover:bg-sky-50"
                  >
                    <HelpCircle className="h-4 w-4" />
                    <span>{UI_TEXT.verbs.why}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center gap-1.5 min-h-[46px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{UI_TEXT.player.retryCase}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onNextRecommended}
                  className="inline-flex items-center gap-2 min-h-[46px] rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  <span>{UI_TEXT.player.nextCase}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
