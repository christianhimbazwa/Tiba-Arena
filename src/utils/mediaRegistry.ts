/**
 * Registre unifié des médias (vidéos WebM d'acteurs volontaires + portraits photoréalistes).
 *
 * NOTE ÉTHIQUE & DROITS OBLIGATOIRE :
 * Chaque personne filmée (et les parents ou tuteurs légaux pour tout acteur mineur)
 * doit avoir signé une AUTORISATION ÉCRITE DE DROIT À L'IMAGE avant tout dépôt
 * de fichier vidéo dans /public/media. Aucune photo de vrai patient ou de célébrité.
 */
import mediaCatalogJson from '../data/mediaCatalog.json';
import type { PatientDemographic } from '../types/surviv';

export interface MediaClipEntry {
  shortLabel: string;
  videoWebm: string;
  posterImage: string;
  loop: boolean;
}

export interface MediaCharacterEntry {
  label: string;
  posterImage: string;
  videoWebm: string;
  isAiGenerated: boolean;
}

export interface MediaEnvironmentEntry {
  label: string;
  posterImage: string;
  videoWebm: string;
  isAiGenerated: boolean;
}

export const MEDIA_CATALOG = mediaCatalogJson as {
  metadata: {
    sourceSystem: string;
    mediaFolder: string;
    ethicsAndConsent: {
      consentRequired: string;
      editorialNote: string;
    };
  };
  environments: Record<string, MediaEnvironmentEntry>;
  characters: Record<string, MediaCharacterEntry>;
  actions: Record<string, MediaClipEntry>;
};

const LOW_POWER_KEY = 'santeQuest_low_power_stills_v1';

export function loadLowPowerStillMode(): boolean {
  try {
    return localStorage.getItem(LOW_POWER_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveLowPowerStillMode(enabled: boolean) {
  try {
    localStorage.setItem(LOW_POWER_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function getPortraitForDemographic(demo?: PatientDemographic): string {
  switch (demo) {
    case 'enfant':
    case 'mere_bebe':
      return MEDIA_CATALOG.characters.patient_enfant_mere.posterImage;
    case 'enceinte':
      return MEDIA_CATALOG.characters.patient_femme_enceinte.posterImage;
    case 'aine':
      return MEDIA_CATALOG.characters.patient_aine.posterImage;
    case 'etudiant':
    case 'commercant':
      return MEDIA_CATALOG.characters.patient_homme.posterImage;
    default:
      return MEDIA_CATALOG.characters.patient_homme.posterImage;
  }
}

export const ALL_PHOTO_URLS: string[] = Array.from(
  new Set([
    ...Object.values(MEDIA_CATALOG.characters).map((c) => c.posterImage),
    ...Object.values(MEDIA_CATALOG.environments).map((e) => e.posterImage),
    ...Object.values(MEDIA_CATALOG.actions).map((a) => a.posterImage),
  ]),
);
