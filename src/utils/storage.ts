import type {
  BadgeDefinition,
  ClinicalCase,
  CompetencyScores,
  DifficultyLevel,
  GameMode,
  PlayerProgress,
  RevisionCard,
} from '../types/clinical';

const STORAGE_KEY = 'sante_quest_progress_v2';

export const LEVEL_THRESHOLDS: Record<DifficultyLevel, number> = {
  debutant: 0,
  intermediaire: 140,
  avance: 320,
};

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'premier_pas',
    titre: 'Premier Pas Clinique',
    description: 'Compléter votre premier cas clinique avec succès.',
  },
  {
    id: 'gardien_securite',
    titre: 'Gardien de la Sécurité',
    description: 'Réussir 3 cas sans aucune perte sur la barre de sécurité patient.',
  },
  {
    id: 'maitre_calcul',
    titre: 'Précision Posologique',
    description: 'Réussir les 2 cas de calcul de doses et débit.',
  },
  {
    id: 'reflexe_urgence',
    titre: 'Réflexe d’Urgence',
    description: 'Valider un cas de garde et urgence avant la fin du chrono.',
  },
  {
    id: 'pharmacien_vigilant',
    titre: 'Vigilance Officinale',
    description: 'Réussir 2 cas d’officine en découvrant tous les indices critiques.',
  },
  {
    id: 'praticien_polyvalent',
    titre: 'Praticien Polyvalent',
    description: 'Réussir au moins un cas dans chacun des 5 modes.',
  },
];

export const DEFAULT_PROGRESS: PlayerProgress = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  completedCaseIds: [],
  perfectCaseIds: [],
  unlockedBadges: [],
  history: [],
  revisionDeck: [],
  soundEnabled: true,
  vibrationEnabled: true,
  teacherUnlockAll: false,
  leaderboard: [
    {
      id: 'sample-1',
      nom: 'Aline (Étudiante L3)',
      xp: 210,
      meilleureNote: 92,
      casReussis: 3,
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'sample-2',
      nom: 'Patrick (Pharmacie)',
      xp: 165,
      meilleureNote: 88,
      casReussis: 2,
      updatedAt: '2026-12-02T14:00:00.000Z',
    },
  ],
};

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('sante_quest_progress_v1');
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedCaseIds: Array.isArray(parsed.completedCaseIds) ? parsed.completedCaseIds : [],
      perfectCaseIds: Array.isArray(parsed.perfectCaseIds) ? parsed.perfectCaseIds : [],
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      revisionDeck: Array.isArray(parsed.revisionDeck) ? parsed.revisionDeck : [],
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : DEFAULT_PROGRESS.leaderboard,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetProgressStorage(): PlayerProgress {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return { ...DEFAULT_PROGRESS };
}

export function isLevelUnlocked(level: DifficultyLevel, progress: PlayerProgress): boolean {
  if (progress.teacherUnlockAll) return true;
  return progress.xp >= LEVEL_THRESHOLDS[level];
}

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailyChallengeCase(allCases: ClinicalCase[]): ClinicalCase {
  const today = getTodayDateKey();
  let hash = 0;
  for (let i = 0; i < today.length; i++) {
    hash = (hash * 31 + today.charCodeAt(i)) % 100000;
  }
  return allCases[hash % allCases.length];
}

export function computeUnlockedBadges(progress: PlayerProgress, allCases: ClinicalCase[]): string[] {
  const badges = new Set<string>(progress.unlockedBadges);

  if (progress.completedCaseIds.length >= 1) badges.add('premier_pas');
  if (progress.perfectCaseIds.length >= 3) badges.add('gardien_securite');

  const completedCalcul = progress.completedCaseIds.filter(
    (id) => allCases.find((c) => c.id === id)?.mode === 'calcul',
  );
  if (completedCalcul.length >= 2) badges.add('maitre_calcul');

  const completedUrgence = progress.completedCaseIds.filter(
    (id) => allCases.find((c) => c.id === id)?.mode === 'urgence',
  );
  if (completedUrgence.length >= 1) badges.add('reflexe_urgence');

  const perfectOfficine = progress.perfectCaseIds.filter(
    (id) => allCases.find((c) => c.id === id)?.mode === 'officine',
  );
  if (perfectOfficine.length >= 2) badges.add('pharmacien_vigilant');

  const modesCompleted = new Set(
    progress.completedCaseIds
      .map((id) => allCases.find((c) => c.id === id)?.mode)
      .filter((m): m is GameMode => Boolean(m)),
  );
  if (modesCompleted.size >= 5) badges.add('praticien_polyvalent');

  return Array.from(badges);
}

export function recordCaseOutcome(
  prev: PlayerProgress,
  clinicalCase: ClinicalCase,
  allCases: ClinicalCase[],
  params: {
    reussi: boolean;
    securiteFinale: number;
    discoveredAllCritical: boolean;
    mistakeText?: string;
    correctText: string;
    scores?: CompetencyScores;
    isDailyChallenge?: boolean;
  },
): { nextProgress: PlayerProgress; xpEarned: number; newlyUnlockedBadges: string[] } {
  const { reussi, securiteFinale, discoveredAllCritical, mistakeText, correctText, scores, isDailyChallenge } =
    params;

  let xpEarned = 0;
  let nextStreak = prev.streak;
  if (reussi) {
    const baseXp =
      clinicalCase.niveau === 'debutant' ? 50 : clinicalCase.niveau === 'intermediaire' ? 70 : 90;
    const bonusSecurity = securiteFinale === 100 ? 15 : 0;
    const bonusClues = discoveredAllCritical ? 10 : 0;
    const bonusStreak = Math.min(prev.streak * 5, 25);
    const bonusDaily = isDailyChallenge ? 30 : 0;
    xpEarned = baseXp + bonusSecurity + bonusClues + bonusStreak + bonusDaily;
    nextStreak += 1;
  } else {
    xpEarned = 10;
    nextStreak = 0;
  }

  const nextCompleted = reussi
    ? Array.from(new Set([...prev.completedCaseIds, clinicalCase.id]))
    : prev.completedCaseIds;
  const nextPerfect =
    reussi && securiteFinale === 100
      ? Array.from(new Set([...prev.perfectCaseIds, clinicalCase.id]))
      : prev.perfectCaseIds;

  let nextDeck: RevisionCard[] = prev.revisionDeck.map((card) => {
    if (card.caseId === clinicalCase.id) {
      if (reussi) {
        const nextLevel = Math.min(3, card.intervalLevel + 1);
        const spacing = nextLevel === 1 ? 1 : nextLevel === 2 ? 3 : 99;
        return {
          ...card,
          intervalLevel: nextLevel,
          sessionsUntilDue: spacing,
          reviewCount: card.reviewCount + 1,
        };
      }
      return {
        ...card,
        erreurCommise: mistakeText || card.erreurCommise,
        intervalLevel: 0,
        sessionsUntilDue: 0,
        lastMissedAt: new Date().toISOString(),
      };
    }
    return {
      ...card,
      sessionsUntilDue: Math.max(0, card.sessionsUntilDue - 1),
    };
  });

  if (!reussi && !nextDeck.some((c) => c.caseId === clinicalCase.id)) {
    nextDeck = [
      {
        caseId: clinicalCase.id,
        caseTitre: clinicalCase.titre,
        pathologie: clinicalCase.pathologie,
        mode: clinicalCase.mode,
        erreurCommise: mistakeText || 'Décision clinique inadaptée ou délai dépassé.',
        bonneReponse: correctText,
        explication: clinicalCase.explication,
        reference: clinicalCase.reference,
        intervalLevel: 0,
        sessionsUntilDue: 0,
        lastMissedAt: new Date().toISOString(),
        reviewCount: 0,
      },
      ...nextDeck,
    ];
  }

  const draft: PlayerProgress = {
    ...prev,
    xp: prev.xp + xpEarned,
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    completedCaseIds: nextCompleted,
    perfectCaseIds: nextPerfect,
    dailyChallengeCompletedDate:
      isDailyChallenge && reussi ? getTodayDateKey() : prev.dailyChallengeCompletedDate,
    history: [
      {
        caseId: clinicalCase.id,
        mode: clinicalCase.mode,
        pathologie: clinicalCase.pathologie,
        niveau: clinicalCase.niveau,
        reussi,
        securiteFinale,
        xpGagne: xpEarned,
        scores,
        timestamp: new Date().toISOString(),
      },
      ...prev.history.slice(0, 49),
    ],
    revisionDeck: nextDeck,
  };

  const nextBadges = computeUnlockedBadges(draft, allCases);
  const newlyUnlockedBadges = nextBadges.filter((b) => !prev.unlockedBadges.includes(b));
  draft.unlockedBadges = nextBadges;

  saveProgress(draft);
  return { nextProgress: draft, xpEarned, newlyUnlockedBadges };
}

export function pickAdaptiveCase(
  allCases: ClinicalCase[],
  progress: PlayerProgress,
  excludeCaseId?: string,
): { recommendedCase: ClinicalCase; reason: string } {
  const unlockedCases = allCases.filter(
    (c) => isLevelUnlocked(c.niveau, progress) && c.id !== excludeCaseId,
  );
  const pool = unlockedCases.length > 0 ? unlockedCases : allCases;

  const dueRevision = progress.revisionDeck.find(
    (card) => card.intervalLevel < 3 && card.sessionsUntilDue === 0 && card.caseId !== excludeCaseId,
  );
  if (dueRevision) {
    const found = pool.find((c) => c.id === dueRevision.caseId);
    if (found) {
      return { recommendedCase: found, reason: 'À réviser (répétition espacée)' };
    }
  }

  const uncompleted = pool.filter((c) => !progress.completedCaseIds.includes(c.id));
  if (uncompleted.length > 0) {
    const sorted = [...uncompleted].sort((a, b) => {
      const order = { debutant: 1, intermediaire: 2, avance: 3 };
      return order[a.niveau] - order[b.niveau];
    });
    return { recommendedCase: sorted[0], reason: 'Progression recommandée selon votre niveau' };
  }

  return { recommendedCase: pool[0], reason: 'Perfectionnement continu' };
}
