import type { ClinicalCase } from '../types/clinical';

function normalizeFr(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
}

const TOPIC_KEYWORDS: Array<{ match: string[]; targets: string[] }> = [
  { match: ['allergi', 'penicilline', 'react', 'intoler'], targets: ['allergi', 'reaction'] },
  { match: ['poids', 'kilo', 'kg', 'pese'], targets: ['poids', 'kg', 'pese'] },
  { match: ['enceint', 'grossess', 'bebe', 'allait'], targets: ['enceint', 'grossess', 'allait'] },
  {
    match: ['medicament', 'traitement', 'pris', 'comprime', 'ordonnance', 'deja', 'avant'],
    targets: ['medicament', 'traitement', 'pris', 'deja'],
  },
  {
    match: ['vomi', 'convuls', 'grave', 'danger', 'inconscient', 'alerte'],
    targets: ['vomis', 'convuls', 'grave', 'boire'],
  },
  { match: ['boire', 'boit', 'soif', 'eau', 'hydrat', 'sro'], targets: ['boit', 'boire', 'eau', 'soif'] },
  { match: ['sang', 'selle', 'diarrh', 'ventre', 'douleur'], targets: ['sang', 'selle', 'diarrh', 'ventre'] },
  { match: ['urine', 'pipi', 'brule'], targets: ['urine', 'brule', 'miction'] },
  { match: ['toux', 'touss', 'respir', 'poitrine', 'souffle'], targets: ['toux', 'respir', 'poitrine'] },
  { match: ['fievre', 'chaud', 'temperature', 'frisson', 'palu'], targets: ['fievre', 'temperature', 'frisson'] },
  { match: ['heure', 'moment', 'depuis', 'combien', 'jour', 'quand'], targets: ['depuis', 'jour', 'moment', 'heure'] },
];

export interface OfflinePatientReply {
  reply: string;
  emotion: string;
  newlyRevealedIds: string[];
}

export function generateOfflinePatientReply(
  question: string,
  clinicalCase: ClinicalCase,
  alreadyRevealedIds: string[],
  presetClueId?: string,
): OfflinePatientReply {
  if (presetClueId) {
    const clue = clinicalCase.elementsCaches.find((c) => c.id === presetClueId);
    if (clue) {
      return {
        reply: clue.reponse,
        emotion: 'cooperatif',
        newlyRevealedIds: alreadyRevealedIds.includes(clue.id) ? [] : [clue.id],
      };
    }
  }

  const normQ = normalizeFr(question);
  const words = normQ.split(/\s+/).filter((w) => w.length >= 3);

  // 1. Correspondance directe ou par thème avec les indices cachés du cas
  let bestClue = null as ClinicalCase['elementsCaches'][number] | null;
  let bestScore = 0;

  for (const clue of clinicalCase.elementsCaches) {
    const normClueQ = normalizeFr(clue.question);
    const normClueR = normalizeFr(clue.reponse);
    let score = 0;

    for (const w of words) {
      if (normClueQ.includes(w)) score += 3;
      if (normClueR.includes(w)) score += 1;
    }

    for (const topic of TOPIC_KEYWORDS) {
      const qHasTopic = topic.match.some((k) => normQ.includes(k));
      const clueHasTopic = topic.targets.some((t) => normClueQ.includes(t) || normClueR.includes(t));
      if (qHasTopic && clueHasTopic) {
        score += 5;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestClue = clue;
    }
  }

  if (bestClue && bestScore >= 3) {
    return {
      reply: bestClue.reponse,
      emotion: 'cooperatif',
      newlyRevealedIds: alreadyRevealedIds.includes(bestClue.id) ? [] : [bestClue.id],
    };
  }

  // 2. Questions générales (salutations, identité, constantes, plainte)
  if (normQ.includes('bonjour') || normQ.includes('bonsoir') || normQ.includes('salut')) {
    return {
      reply: `Bonjour. ${clinicalCase.plainte.split('.')[0]}.`,
      emotion: clinicalCase.patient.humeurInitiale || 'inquiet',
      newlyRevealedIds: [],
    };
  }

  if (normQ.includes('age') || normQ.includes('ans') || normQ.includes('mois')) {
    return {
      reply: `${clinicalCase.patient.prenom} a ${clinicalCase.patient.ageTexte}.`,
      emotion: 'cooperatif',
      newlyRevealedIds: [],
    };
  }

  if (normQ.includes('poids') || normQ.includes('kilo') || normQ.includes('kg')) {
    return {
      reply: `Le poids est de ${clinicalCase.patient.poidsKg} kg.`,
      emotion: 'cooperatif',
      newlyRevealedIds: [],
    };
  }

  if (normQ.includes('fievre') || normQ.includes('temperature')) {
    return {
      reply: `Température mesurée : ${clinicalCase.patient.constantes.temperature}.`,
      emotion: 'inquiet',
      newlyRevealedIds: [],
    };
  }

  if (normQ.includes('mal') || normQ.includes('douleur') || normQ.includes('symptome')) {
    return {
      reply: clinicalCase.plainte.split('.')[0] + '.',
      emotion: 'inquiet',
      newlyRevealedIds: [],
    };
  }

  // 3. Si aucun indice ne correspond, donner une réponse courte réaliste
  const nextUnrevealed = clinicalCase.elementsCaches.find(
    (c) => !alreadyRevealedIds.includes(c.id),
  );
  if (nextUnrevealed && clinicalCase.patient.croyances) {
    return {
      reply: `${clinicalCase.patient.croyances.split('.')[0]}. Posez-moi une question précise.`,
      emotion: 'inquiet',
      newlyRevealedIds: [],
    };
  }

  return {
    reply: 'Oui, je vous écoute. Touchez une icône si besoin.',
    emotion: 'cooperatif',
    newlyRevealedIds: [],
  };
}
