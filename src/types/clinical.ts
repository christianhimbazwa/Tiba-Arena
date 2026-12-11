export type GameMode = 'officine' | 'consultation' | 'urgence' | 'calcul' | 'quiz';

export type DifficultyLevel = 'debutant' | 'intermediaire' | 'avance';

export type AvatarType =
  | 'enfant_mere'
  | 'femme_adulte'
  | 'femme_enceinte'
  | 'homme_adulte'
  | 'aine'
  | 'enfant_seul';

export interface VitalSigns {
  temperature?: string;
  tension?: string;
  pouls?: string;
  frequenceRespiratoire?: string;
  spo2?: string;
  glycemie?: string;
}

export interface PatientProfile {
  prenom: string;
  ageTexte: string;
  sexe: 'F' | 'M';
  poidsKg: number;
  avatarType: AvatarType;
  constantes: VitalSigns;
  profilCache?: string;
  niveauComprehension?: string;
  croyances?: string;
  humeurInitiale?: 'inquiet' | 'presse' | 'mefiant' | 'cooperatif';
}

export interface HiddenClue {
  id: string;
  question: string;
  reponse: string;
  indiceCritique?: boolean;
}

export interface DiagnosticExam {
  id: string;
  nom: string;
  resultat: string;
  pertinent: boolean;
}

export interface PrescriptionDocument {
  prescripteur: string;
  structure: string;
  lignes: string[];
  erreurPrescrite?: string;
}

export interface DoseCalculationConfig {
  questionCalcul: string;
  unite: string;
  valeurAttendue: number;
  tolerance: number;
  formuleAide: string;
  etapesDetaillees: string;
}

export interface ClinicalChoice {
  id: string;
  label: string;
  estCorrect: boolean;
  graviteErreur?: 'legere' | 'grave';
  perteSecurite: number;
  feedbackSpecifique: string;
  conseilsPrise?: string[];
}

export interface MedicineItem {
  id: string;
  nom: string;
  dosage: string;
  forme: string;
  indication: string;
  posologie: string;
  contreIndications: string;
  interactions: string;
  peremption: string;
  estPerime: boolean;
  couleurBoite: string;
}

export interface InteractiveOfficineConfig {
  etagereIds: string[];
  boitesAttenduesIds: string[];
  boitesPerimeesIds: string[];
  dosageCurseur?: {
    produitNom: string;
    unite: 'mL' | 'gouttes/min';
    min: number;
    max: number;
    step: number;
    cible: number;
    tolerance: number;
    consigne: string;
  };
  comprimesACompter?: {
    produitNom: string;
    cible: number;
    consigne: string;
  };
  conseilsACocher: {
    id: string;
    label: string;
    estCorrect: boolean;
  }[];
  etiquetteAttenduePosologie: string;
}

export interface SurpriseEvent {
  titre: string;
  description: string;
  options: {
    id: string;
    label: string;
    estCorrect: boolean;
    feedback: string;
    deltaSecurite: number;
  }[];
}

export interface FollowUpRound {
  contexteJ3: string;
  questionSuivi: string;
  options: {
    id: string;
    label: string;
    estCorrect: boolean;
    feedback: string;
  }[];
}

export interface ClinicalCase {
  id: string;
  mode: GameMode;
  niveau: DifficultyLevel;
  pathologie: string;
  titre: string;
  patient: PatientProfile;
  plainte: string;
  ordonnance?: PrescriptionDocument;
  elementsCaches: HiddenClue[];
  examensDisponibles?: DiagnosticExam[];
  timerSecondes?: number;
  calcul?: DoseCalculationConfig;
  officineInteractive?: InteractiveOfficineConfig;
  miniJeuType?: 'lavage_mains' | 'preparation_sro' | 'injection_urgence';
  auscultationZoneData?: {
    poumons: string;
    coeur: string;
    abdomen: string;
    gorgePeau: string;
    sonAnormal?: 'sibilant' | 'tachycardie' | 'normal';
  };
  evenementSurprise?: SurpriseEvent;
  suiviJ3?: FollowUpRound;
  questionDecision: string;
  choix: ClinicalChoice[];
  erreursFrequentes: string[];
  explication: string;
  reference: string;
}

export interface CompetencyScores {
  ecoute: number;
  securite: number;
  calculGestes: number;
  conseil: number;
  globale: number;
}

export interface RevisionCard {
  caseId: string;
  caseTitre: string;
  pathologie: string;
  mode: GameMode;
  erreurCommise: string;
  bonneReponse: string;
  explication: string;
  reference: string;
  intervalLevel: number;
  sessionsUntilDue: number;
  lastMissedAt: string;
  reviewCount: number;
}

export interface CaseAttemptRecord {
  caseId: string;
  mode: GameMode;
  pathologie: string;
  niveau: DifficultyLevel;
  reussi: boolean;
  securiteFinale: number;
  xpGagne: number;
  scores?: CompetencyScores;
  timestamp: string;
}

export interface FriendLeaderboardEntry {
  id: string;
  nom: string;
  xp: number;
  meilleureNote: number;
  casReussis: number;
  updatedAt: string;
}

export interface PlayerProgress {
  xp: number;
  streak: number;
  bestStreak: number;
  completedCaseIds: string[];
  perfectCaseIds: string[];
  unlockedBadges: string[];
  history: CaseAttemptRecord[];
  revisionDeck: RevisionCard[];
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  teacherUnlockAll: boolean;
  dailyChallengeCompletedDate?: string;
  leaderboard: FriendLeaderboardEntry[];
}

export interface BadgeDefinition {
  id: string;
  titre: string;
  description: string;
}
