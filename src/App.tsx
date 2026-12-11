import { useCallback, useEffect, useState } from 'react';
import { HelpCircle, Smartphone, Volume2, VolumeX, WifiOff } from 'lucide-react';
import casesData from './data/cases.json';
import { UI_TEXT } from './i18n/fr';
import type { ClinicalCase, CompetencyScores, GameMode, PlayerProgress } from './types/clinical';
import {
  loadProgress,
  pickAdaptiveCase,
  recordCaseOutcome,
  resetProgressStorage,
  saveProgress,
} from './utils/storage';
import { soundEngine } from './utils/sound';
import {
  ALL_PHOTO_URLS,
  loadLowPowerStillMode,
  saveLowPowerStillMode,
} from './utils/mediaRegistry';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { HomeView } from './components/HomeView';
import { CasePlayer } from './components/CasePlayer';
import { DashboardView } from './components/DashboardView';
import { RevisionView } from './components/RevisionView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DuelModeView } from './components/interactive/DuelModeView';
import { SurvivGameView } from './components/surviv/SurvivGameView';
import { InteractiveGuideModal } from './components/guide/InteractiveGuideModal';
import { PlayableTutorialOverlay } from './components/guide/PlayableTutorialOverlay';
import { PrintableGuideView } from './components/guide/PrintableGuideView';

type ActiveTab = 'survie' | 'home' | 'modes' | 'dashboard' | 'revision';

const CLINICAL_CASES = casesData as ClinicalCase[];

const TUTORIAL_SEEN_KEY = 'santeQuest_tutorial_seen_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('survie');
  const [selectedModeFilter, setSelectedModeFilter] = useState<GameMode | 'all'>('all');
  const [activeCase, setActiveCase] = useState<ClinicalCase | null>(null);
  const [activeIsDaily, setActiveIsDaily] = useState<boolean>(false);
  const [duelModeActive, setDuelModeActive] = useState<boolean>(false);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [printableGuideOpen, setPrintableGuideOpen] = useState<boolean>(false);
  const [helpMode, setHelpMode] = useState<boolean>(false);
  const [lowPowerStillMode, setLowPowerStillMode] = useState<boolean>(() =>
    loadLowPowerStillMode(),
  );
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TUTORIAL_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [offlineReadyBanner, setOfflineReadyBanner] = useState<boolean>(false);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    // Précharge les portraits et scènes photoréalistes dans le cache local pour le jeu hors ligne
    ALL_PHOTO_URLS.forEach((url) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = url;
    });

    const handleOfflineReady = () => {
      setOfflineReadyBanner(true);
      window.setTimeout(() => setOfflineReadyBanner(false), 5000);
    };
    window.addEventListener('tiba-offline-ready', handleOfflineReady);
    return () => window.removeEventListener('tiba-offline-ready', handleOfflineReady);
  }, []);

  const handleCloseTutorial = () => {
    setTutorialOpen(false);
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    } catch {
      // Ignore
    }
  };

  const handleToggleLowPowerStillMode = () => {
    setLowPowerStillMode((prev) => {
      const next = !prev;
      saveLowPowerStillMode(next);
      return next;
    });
  };

  useEffect(() => {
    soundEngine.setEnabled(progress.soundEnabled);
    soundEngine.setVibrationEnabled(progress.vibrationEnabled);
  }, [progress.soundEnabled, progress.vibrationEnabled]);

  const handleToggleSound = () => {
    setProgress((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      saveProgress(next);
      return next;
    });
  };

  const handleToggleVibration = () => {
    setProgress((prev) => {
      const next = { ...prev, vibrationEnabled: !prev.vibrationEnabled };
      saveProgress(next);
      return next;
    });
  };

  const handleStartCase = (clinicalCase: ClinicalCase, isDaily = false) => {
    setDuelModeActive(false);
    setActiveIsDaily(isDaily);
    setActiveCase(clinicalCase);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartRecommended = () => {
    const { recommendedCase } = pickAdaptiveCase(CLINICAL_CASES, progress, activeCase?.id);
    handleStartCase(recommendedCase, false);
  };

  const handleCompleteCase = useCallback(
    (outcome: {
      reussi: boolean;
      securiteFinale: number;
      discoveredAllCritical: boolean;
      mistakeText?: string;
      correctText: string;
      scores: CompetencyScores;
      isDailyChallenge?: boolean;
    }) => {
      if (!activeCase) return { xpEarned: 0, newlyUnlockedBadges: [] };
      const { nextProgress, xpEarned, newlyUnlockedBadges } = recordCaseOutcome(
        progress,
        activeCase,
        CLINICAL_CASES,
        outcome,
      );
      setProgress(nextProgress);
      return { xpEarned, newlyUnlockedBadges };
    },
    [activeCase, progress],
  );

  const handleToggleTeacherUnlock = () => {
    setProgress((prev) => {
      const next = { ...prev, teacherUnlockAll: !prev.teacherUnlockAll };
      saveProgress(next);
      return next;
    });
  };

  const handleSaveFriendScore = (playerName: string) => {
    setProgress((prev) => {
      const bestNote = prev.history.reduce(
        (max, h) => Math.max(max, h.scores?.globale || h.securiteFinale),
        0,
      );
      const entry = {
        id: `${Date.now()}`,
        nom: playerName,
        xp: prev.xp,
        meilleureNote: bestNote,
        casReussis: prev.completedCaseIds.length,
        updatedAt: new Date().toISOString(),
      };
      const existingIdx = prev.leaderboard.findIndex(
        (e) => e.nom.toLowerCase() === playerName.toLowerCase(),
      );
      const nextLeaderboard =
        existingIdx >= 0
          ? prev.leaderboard.map((e, i) => (i === existingIdx ? entry : e))
          : [...prev.leaderboard, entry];
      const next = { ...prev, leaderboard: nextLeaderboard };
      saveProgress(next);
      return next;
    });
  };

  const handleResetProgress = () => {
    const clean = resetProgressStorage();
    setProgress(clean);
  };

  const handleMarkReviewed = (caseId: string) => {
    setProgress((prev) => {
      const nextDeck = prev.revisionDeck.map((card) =>
        card.caseId === caseId
          ? {
              ...card,
              intervalLevel: Math.min(3, card.intervalLevel + 1),
              sessionsUntilDue: card.intervalLevel + 1 >= 3 ? 99 : 2,
              reviewCount: card.reviewCount + 1,
            }
          : card,
      );
      const next = { ...prev, revisionDeck: nextDeck };
      saveProgress(next);
      return next;
    });
  };

  const navigateTo = (tab: ActiveTab) => {
    setDuelModeActive(false);
    setActiveCase(null);
    setActiveTab(tab);
    if (tab === 'modes') {
      setTimeout(() => {
        document.getElementById('catalogue-modes')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const dueCount = progress.revisionDeck.filter(
    (c) => c.intervalLevel < 3 && c.sessionsUntilDue === 0,
  ).length;

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F7FAFC] text-slate-900 ${
        helpMode ? 'help-highlight-active' : ''
      }`}
    >
      {/* En-tête strict à 3 zones */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateTo('survie')}
            className="font-display text-xl font-bold tracking-tight text-teal-800 whitespace-nowrap shrink-0"
          >
            {UI_TEXT.appName}
          </button>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => navigateTo('survie')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                !activeCase && !duelModeActive && activeTab === 'survie'
                  ? 'text-teal-800 font-semibold'
                  : ''
              }`}
            >
              {UI_TEXT.nav.survie}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                !activeCase && !duelModeActive && (activeTab === 'home' || activeTab === 'modes')
                  ? 'text-teal-800 font-semibold'
                  : ''
              }`}
            >
              {UI_TEXT.nav.home}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                !activeCase && !duelModeActive && activeTab === 'dashboard'
                  ? 'text-teal-800 font-semibold'
                  : ''
              }`}
            >
              {UI_TEXT.nav.dashboard}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('revision')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                !activeCase && !duelModeActive && activeTab === 'revision'
                  ? 'text-teal-800 font-semibold'
                  : ''
              }`}
            >
              {UI_TEXT.nav.revision}
              {dueCount > 0 ? ` (${dueCount})` : ''}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartRecommended}
              data-help-target="start"
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {UI_TEXT.nav.startCta}
            </button>
          </div>
        </div>
      </header>

      {/* Barre d'utilitaires compacte */}
      <div className="border-b border-slate-200/70 bg-slate-50/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="font-mono tabular-nums font-semibold">
            {progress.xp} XP · Série {progress.streak} · {progress.completedCaseIds.length}/
            {CLINICAL_CASES.length}
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-bold text-slate-700">
              {UI_TEXT.langCode}
            </span>
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleToggleVibration}
              aria-label="Vibrations"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              <Smartphone
                className={`h-3.5 w-3.5 ${
                  progress.vibrationEnabled ? 'text-teal-700' : 'text-slate-400'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              {progress.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-teal-700" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span>
                {progress.soundEnabled ? UI_TEXT.controls.soundOn : UI_TEXT.controls.soundOff}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              data-help-target="guide"
              aria-label="Guide et aide"
              className="inline-flex items-center gap-1 rounded-lg border border-teal-700 bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-teal-900 hover:bg-teal-100"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>?</span>
            </button>
          </div>
        </div>
      </div>

      {!isOnline && (
        <div className="bg-teal-800 text-white px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{UI_TEXT.controls.offlineBanner}</span>
        </div>
      )}

      {isOnline && offlineReadyBanner && (
        <div className="bg-emerald-700 text-white px-4 py-1 text-xs font-semibold flex items-center justify-center">
          <span>{UI_TEXT.controls.offlineReady} · Jeu utilisable sans connexion.</span>
        </div>
      )}

      <main className="flex-1 pb-16 md:pb-0">
        {duelModeActive ? (
          <DuelModeView cases={CLINICAL_CASES} onExit={() => setDuelModeActive(false)} />
        ) : activeCase ? (
          <CasePlayer
            clinicalCase={activeCase}
            isDailyChallenge={activeIsDaily}
            lowPowerStillMode={lowPowerStillMode}
            onExit={() => setActiveCase(null)}
            onComplete={handleCompleteCase}
            onNextRecommended={handleStartRecommended}
          />
        ) : activeTab === 'dashboard' ? (
          <DashboardView
            cases={CLINICAL_CASES}
            progress={progress}
            onToggleTeacherUnlock={handleToggleTeacherUnlock}
            onSaveFriendScore={handleSaveFriendScore}
            onResetProgress={handleResetProgress}
          />
        ) : activeTab === 'revision' ? (
          <RevisionView
            cases={CLINICAL_CASES}
            progress={progress}
            onStartCase={(c) => handleStartCase(c, false)}
            onMarkReviewed={handleMarkReviewed}
          />
        ) : activeTab === 'survie' ? (
          <SurvivGameView
            soundEnabled={progress.soundEnabled}
            lowPowerStillMode={lowPowerStillMode}
            helpMode={helpMode}
            onToggleSound={handleToggleSound}
            onOpenClassicCases={() => navigateTo('home')}
            onOpenGuide={() => setGuideOpen(true)}
          />
        ) : (
          <HomeView
            cases={CLINICAL_CASES}
            progress={progress}
            selectedModeFilter={selectedModeFilter}
            onChangeModeFilter={setSelectedModeFilter}
            onStartCase={handleStartCase}
            onOpenDashboard={() => navigateTo('dashboard')}
            onStartDuelMode={() => setDuelModeActive(true)}
          />
        )}
      </main>

      {/* Barre pouce en bas sur mobile (1 main) */}
      <nav
        aria-label="Barre mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xs px-2 py-1.5 grid grid-cols-4 gap-1 text-[11px] font-bold"
      >
        <button
          type="button"
          onClick={() => navigateTo('survie')}
          className={`min-h-[42px] rounded-lg ${
            !activeCase && activeTab === 'survie' ? 'bg-teal-50 text-teal-800' : 'text-slate-600'
          }`}
        >
          {UI_TEXT.nav.survie}
        </button>
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className={`min-h-[42px] rounded-lg ${
            !activeCase && (activeTab === 'home' || activeTab === 'modes')
              ? 'bg-teal-50 text-teal-800'
              : 'text-slate-600'
          }`}
        >
          {UI_TEXT.nav.home}
        </button>
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className={`min-h-[42px] rounded-lg ${
            !activeCase && activeTab === 'dashboard' ? 'bg-teal-50 text-teal-800' : 'text-slate-600'
          }`}
        >
          {UI_TEXT.nav.dashboard}
        </button>
        <button
          type="button"
          onClick={() => navigateTo('revision')}
          className={`min-h-[42px] rounded-lg tabular-nums ${
            !activeCase && activeTab === 'revision' ? 'bg-teal-50 text-teal-800' : 'text-slate-600'
          }`}
        >
          {UI_TEXT.nav.revision}
          {dueCount > 0 ? ` (${dueCount})` : ''}
        </button>
      </nav>

      <footer className="hidden md:block mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            <strong className="text-slate-700">{UI_TEXT.appName}</strong> · Simulation éducative
          </span>
          <span>Contenu pédagogique à valider par un enseignant.</span>
        </div>
      </footer>

      <InteractiveGuideModal
        isOpen={guideOpen}
        helpMode={helpMode}
        lowPowerStillMode={lowPowerStillMode}
        onClose={() => setGuideOpen(false)}
        onToggleHelpMode={() => setHelpMode((h) => !h)}
        onToggleLowPowerStillMode={handleToggleLowPowerStillMode}
        onReplayTutorial={() => setTutorialOpen(true)}
        onOpenPrintableGuide={() => setPrintableGuideOpen(true)}
      />

      <PlayableTutorialOverlay
        isOpen={tutorialOpen}
        lowPowerStillMode={lowPowerStillMode}
        onFinish={handleCloseTutorial}
      />

      {printableGuideOpen && (
        <PrintableGuideView onClose={() => setPrintableGuideOpen(false)} />
      )}
    </div>
  );
}
