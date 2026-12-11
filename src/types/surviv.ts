export type SurvivItemType =
  | 'thermometre'
  | 'gants'
  | 'sro'
  | 'bandage'
  | 'asaq'
  | 'seringue'
  | 'moustiquaire';

export type PatientProblemType = 'paludisme' | 'deshydratation' | 'blessure';

export type PatientDemographic =
  | 'enfant'
  | 'adulte'
  | 'aine'
  | 'enceinte'
  | 'mere_bebe'
  | 'etudiant'
  | 'commercant';

export type PatientPosture = 'toux' | 'fievre' | 'deshydrate' | 'ventre' | 'tete';

export type EmotionBubbleKind =
  | 'smile'
  | 'grimace'
  | 'drop'
  | 'thermometer'
  | 'exclamation'
  | 'heart';

export type CareActionKind =
  | 'pill'
  | 'ors_drink'
  | 'injection'
  | 'vitals'
  | 'bandage'
  | 'mosquito_net'
  | 'handwash'
  | 'carry'
  | 'ambulance';

export type AvatarGender = 'femme' | 'homme';
export type AvatarHairStyle = 'courte' | 'afro' | 'tresses' | 'foulard' | 'ondules';
export type AvatarOutfit = 'blouse_blanche' | 'tenue_verte' | 'pharmacien';

export interface AvatarConfig {
  gender: AvatarGender;
  skinTone: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  outfit: AvatarOutfit;
}

export type BuildingKind =
  | 'hopital'
  | 'pharmacie'
  | 'dispensaire'
  | 'case'
  | 'marche'
  | 'ambulance'
  | 'tente';

export interface Building {
  id: string;
  kind: BuildingKind;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  roofColor: string;
  floorColor: string;
  doorSide: 'bottom' | 'top' | 'left' | 'right';
  isRound?: boolean;
}

export interface GroundLoot {
  id: string;
  type: SurvivItemType;
  x: number;
  y: number;
  rare: boolean;
  bobOffset: number;
}

export interface PatientEntity {
  id: string;
  type: PatientProblemType;
  demographic: PatientDemographic;
  posture: PatientPosture;
  skinTone: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  clothColor: string;
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  color: string;
  isUrgent: boolean;
  diagnosed: boolean;
  healed: boolean;
  departing: boolean;
  collapsed: boolean;
  worsened: boolean;
  hasMosquitoNet: boolean;
  vitalsChecked: boolean;
  healedAnimTimer: number;
  flinchTimer: number;
  careAnimKind: CareActionKind | null;
  careAnimTimer: number;
  collapseCountdown: number;
  targetX: number;
  targetY: number;
  hp: number;
}

export interface AiMedic {
  id: string;
  teamName: string;
  isAlly: boolean;
  color: string;
  skinTone: string;
  gender: AvatarGender;
  hairStyle: AvatarHairStyle;
  outfit: AvatarOutfit;
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  targetPatientId: string | null;
  carryingPatientId: string | null;
  healProgress: number;
  careAnimKind: CareActionKind | null;
  careAnimTimer: number;
  patientsSaved: number;
  score: number;
  hp: number;
  alive: boolean;
}

export interface VillagerEntity {
  id: string;
  demographic: PatientDemographic;
  skinTone: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  clothColor: string;
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  targetX: number;
  targetY: number;
  bubble: EmotionBubbleKind | null;
}

export interface TutorEntity {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  pointAngle: number;
  recommendedItem: SurvivItemType | null;
  timer: number;
}

export interface AmbulanceEntity {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  targetPatientId: string | null;
  state: 'idle' | 'to_patient' | 'to_hospital';
}

export interface FloatingParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  kind: 'confetti' | 'spark' | 'smoke' | 'heart' | 'water';
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface SurvivMatchResult {
  rank: number;
  totalTeams: number;
  patientsSaved: number;
  errors: number;
  itemsUsed: number;
  score: number;
  survivedTimeSec: number;
  wonTop1: boolean;
  causeOfEnd: 'timer' | 'dead' | 'all_saved';
  leaderboard: Array<{
    name: string;
    color: string;
    saved: number;
    score: number;
    isPlayer: boolean;
    alive: boolean;
    isAlly?: boolean;
  }>;
}

export interface ItemMetadata {
  type: SurvivItemType;
  shortName: string;
  color: string;
  bgColor: string;
  rare: boolean;
  usageShort: string;
}
