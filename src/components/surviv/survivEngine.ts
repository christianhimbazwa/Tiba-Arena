import type {
  AiMedic,
  AmbulanceEntity,
  AvatarGender,
  AvatarHairStyle,
  AvatarOutfit,
  Building,
  GroundLoot,
  ItemMetadata,
  PatientDemographic,
  PatientEntity,
  PatientPosture,
  PatientProblemType,
  SurvivItemType,
  TutorEntity,
  VillagerEntity,
} from '../../types/surviv';

export const WORLD_SIZE = 2800;
export const MATCH_DURATION_SEC = 240; // 4 minutes
export const PLAYER_RADIUS = 22;
export const PATIENT_RADIUS = 20;

export const ITEM_CATALOG: Record<SurvivItemType, ItemMetadata> = {
  thermometre: {
    type: 'thermometre',
    shortName: 'Thermo',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    rare: false,
    usageShort: 'Température.',
  },
  gants: {
    type: 'gants',
    shortName: 'Gants',
    color: '#0284C7',
    bgColor: '#E0F2FE',
    rare: false,
    usageShort: 'Protection.',
  },
  sro: {
    type: 'sro',
    shortName: 'SRO',
    color: '#0EA5E9',
    bgColor: '#E0F2FE',
    rare: false,
    usageShort: 'Réhydrate.',
  },
  bandage: {
    type: 'bandage',
    shortName: 'Bandage',
    color: '#F43F5E',
    bgColor: '#FFE4E6',
    rare: false,
    usageShort: 'Pansement.',
  },
  asaq: {
    type: 'asaq',
    shortName: 'ASAQ',
    color: '#D97706',
    bgColor: '#FEF3C7',
    rare: true,
    usageShort: 'Comprimés palu.',
  },
  seringue: {
    type: 'seringue',
    shortName: 'Seringue',
    color: '#0F766E',
    bgColor: '#CCFBF1',
    rare: true,
    usageShort: 'Injection.',
  },
  moustiquaire: {
    type: 'moustiquaire',
    shortName: 'Moustiq.',
    color: '#4F46E5',
    bgColor: '#E0E7FF',
    rare: false,
    usageShort: 'Moustiquaire.',
  },
};

export interface TreeObstacle {
  id: string;
  x: number;
  y: number;
  r: number;
}

export interface RoadSegment {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WorldMapData {
  buildings: Building[];
  roads: RoadSegment[];
  trees: TreeObstacle[];
  safeCenterX: number;
  safeCenterY: number;
}

const SKIN_TONES = ['#5C3820', '#8D5524', '#B97A57', '#D8A273', '#F1C27D'];
const HAIR_STYLES: AvatarHairStyle[] = ['courte', 'afro', 'tresses', 'foulard', 'ondules'];
const CLOTH_COLORS = ['#0284C7', '#D97706', '#059669', '#9333EA', '#E11D48', '#475569', '#0D9488'];

const TEAM_NAMES = [
  'Éq. Kin',
  'Éq. Goma',
  'Éq. Lubu',
  'Éq. Bukavu',
  'Éq. Kisangani',
  'Éq. Matadi',
  'Éq. Kananga',
  'Éq. Kolwezi',
  'Éq. Mbuji',
  'Éq. Bunia',
  'Éq. Beni',
  'Éq. Uvira',
  'Éq. Boma',
  'Éq. Kindu',
  'Éq. Likasi',
];

const TEAM_COLORS = [
  '#0F766E',
  '#0284C7',
  '#059669',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#0891B2',
  '#4F46E5',
  '#65A30D',
  '#C026D3',
  '#0D9488',
  '#B45309',
  '#6366F1',
  '#E11D48',
];

export function createWorldMap(): WorldMapData {
  const roads: RoadSegment[] = [
    { x: 180, y: 1340, w: 2440, h: 120 },
    { x: 1340, y: 180, w: 120, h: 2440 },
    { x: 560, y: 560, w: 1680, h: 86 },
    { x: 560, y: 2140, w: 1680, h: 86 },
    { x: 560, y: 560, w: 86, h: 1666 },
    { x: 2154, y: 560, w: 86, h: 1666 },
  ];

  const buildings: Building[] = [
    {
      id: 'b-hopital',
      kind: 'hopital',
      label: 'Hôpital',
      x: 1510,
      y: 860,
      w: 440,
      h: 320,
      roofColor: '#F8FAFC',
      floorColor: '#E2E8F0',
      doorSide: 'bottom',
    },
    {
      id: 'b-pharmacie',
      kind: 'pharmacie',
      label: 'Pharmacie',
      x: 940,
      y: 940,
      w: 280,
      h: 220,
      roofColor: '#ECFDF5',
      floorColor: '#F1F5F9',
      doorSide: 'bottom',
    },
    {
      id: 'b-dispensaire',
      kind: 'dispensaire',
      label: 'Dispensaire',
      x: 880,
      y: 1620,
      w: 290,
      h: 210,
      roofColor: '#EFF6FF',
      floorColor: '#F8FAFC',
      doorSide: 'top',
    },
    {
      id: 'b-marche',
      kind: 'marche',
      label: 'Marché',
      x: 1580,
      y: 1640,
      w: 360,
      h: 230,
      roofColor: '#FEF3C7',
      floorColor: '#E7D4B5',
      doorSide: 'left',
    },
    {
      id: 'b-ambulance',
      kind: 'ambulance',
      label: 'Ambulance',
      x: 1120,
      y: 1352,
      w: 170,
      h: 92,
      roofColor: '#FFFFFF',
      floorColor: '#E2E8F0',
      doorSide: 'right',
    },
    {
      id: 'b-tente-1',
      kind: 'tente',
      label: 'Tente OMS',
      x: 680,
      y: 690,
      w: 210,
      h: 150,
      roofColor: '#65A30D',
      floorColor: '#D9DFC6',
      doorSide: 'bottom',
    },
    {
      id: 'b-tente-2',
      kind: 'tente',
      label: 'Tente Croix',
      x: 1880,
      y: 690,
      w: 210,
      h: 150,
      roofColor: '#65A30D',
      floorColor: '#D9DFC6',
      doorSide: 'bottom',
    },
    {
      id: 'b-case-1',
      kind: 'case',
      label: 'Case',
      x: 340,
      y: 880,
      w: 160,
      h: 160,
      roofColor: '#D97706',
      floorColor: '#D6B88A',
      doorSide: 'right',
      isRound: true,
    },
    {
      id: 'b-case-2',
      kind: 'case',
      label: 'Case',
      x: 340,
      y: 1740,
      w: 160,
      h: 160,
      roofColor: '#B45309',
      floorColor: '#D6B88A',
      doorSide: 'right',
      isRound: true,
    },
    {
      id: 'b-case-3',
      kind: 'case',
      label: 'Case',
      x: 2300,
      y: 880,
      w: 160,
      h: 160,
      roofColor: '#D97706',
      floorColor: '#D6B88A',
      doorSide: 'left',
      isRound: true,
    },
    {
      id: 'b-case-4',
      kind: 'case',
      label: 'Case',
      x: 2300,
      y: 1740,
      w: 160,
      h: 160,
      roofColor: '#B45309',
      floorColor: '#D6B88A',
      doorSide: 'left',
      isRound: true,
    },
    {
      id: 'b-case-5',
      kind: 'case',
      label: 'Case',
      x: 1120,
      y: 340,
      w: 160,
      h: 160,
      roofColor: '#D97706',
      floorColor: '#D6B88A',
      doorSide: 'bottom',
      isRound: true,
    },
    {
      id: 'b-case-6',
      kind: 'case',
      label: 'Case',
      x: 1520,
      y: 2300,
      w: 160,
      h: 160,
      roofColor: '#B45309',
      floorColor: '#D6B88A',
      doorSide: 'top',
      isRound: true,
    },
  ];

  const trees: TreeObstacle[] = [
    [260, 280, 44],
    [450, 380, 38],
    [760, 330, 42],
    [2040, 320, 44],
    [2440, 360, 48],
    [2520, 640, 40],
    [250, 620, 40],
    [240, 2240, 46],
    [470, 2480, 42],
    [920, 2460, 44],
    [2060, 2480, 46],
    [2480, 2400, 44],
    [2540, 1220, 38],
    [250, 1200, 38],
    [780, 1180, 34],
    [2020, 1200, 36],
    [780, 1520, 34],
    [2020, 1540, 36],
  ].map(([x, y, r], idx) => ({ id: `tree-${idx}`, x, y, r }));

  const safeCenterX = 1280 + Math.round((Math.random() - 0.5) * 340);
  const safeCenterY = 1280 + Math.round((Math.random() - 0.5) * 340);

  return { buildings, roads, trees, safeCenterX, safeCenterY };
}

export function spawnInitialLoot(map: WorldMapData): GroundLoot[] {
  const loot: GroundLoot[] = [];
  let seq = 1;

  const pushItem = (type: SurvivItemType, x: number, y: number) => {
    loot.push({
      id: `loot-${seq++}`,
      type,
      x,
      y,
      rare: ITEM_CATALOG[type].rare,
      bobOffset: Math.random() * Math.PI * 2,
    });
  };

  map.buildings.forEach((b) => {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    if (b.kind === 'hopital') {
      pushItem('asaq', cx - 90, cy - 40);
      pushItem('seringue', cx + 90, cy - 40);
      pushItem('asaq', cx + 50, cy + 50);
      pushItem('thermometre', cx - 60, cy + 50);
      pushItem('gants', cx, cy);
      pushItem('moustiquaire', cx + 130, cy);
    } else if (b.kind === 'pharmacie') {
      pushItem('asaq', cx - 55, cy - 25);
      pushItem('sro', cx + 55, cy - 25);
      pushItem('thermometre', cx - 40, cy + 35);
      pushItem('bandage', cx + 45, cy + 35);
    } else if (b.kind === 'dispensaire') {
      pushItem('thermometre', cx - 50, cy - 20);
      pushItem('gants', cx + 50, cy - 20);
      pushItem('sro', cx, cy + 35);
      pushItem('moustiquaire', cx - 65, cy + 30);
    } else if (b.kind === 'ambulance') {
      pushItem('seringue', cx + 100, cy);
      pushItem('bandage', cx + 145, cy + 15);
    } else if (b.kind === 'tente') {
      pushItem('asaq', cx - 40, cy);
      pushItem('sro', cx + 40, cy);
      pushItem('moustiquaire', cx, cy - 35);
    } else if (b.kind === 'marche') {
      pushItem('sro', cx - 70, cy - 30);
      pushItem('bandage', cx + 70, cy - 30);
      pushItem('moustiquaire', cx - 10, cy + 40);
      pushItem('gants', cx + 60, cy + 35);
    } else if (b.kind === 'case') {
      const commonPool: SurvivItemType[] = [
        'bandage',
        'sro',
        'gants',
        'thermometre',
        'moustiquaire',
      ];
      const pick1 = commonPool[Math.floor(Math.random() * commonPool.length)];
      const pick2 = commonPool[Math.floor(Math.random() * commonPool.length)];
      pushItem(pick1, cx - 22, cy);
      pushItem(pick2, cx + 22, cy + 16);
    }
  });

  // Matériel près du point de départ joueur (1400, 1400)
  pushItem('thermometre', 1325, 1420);
  pushItem('sro', 1485, 1430);
  pushItem('bandage', 1420, 1315);
  pushItem('asaq', 1340, 1300);
  pushItem('moustiquaire', 1485, 1320);

  return loot;
}

function getPostureForProblem(type: PatientProblemType, idx: number): PatientPosture {
  if (type === 'paludisme') return idx % 2 === 0 ? 'fievre' : 'tete';
  if (type === 'deshydratation') return idx % 2 === 0 ? 'deshydrate' : 'ventre';
  return idx % 2 === 0 ? 'toux' : 'ventre';
}

export function spawnPatients(map: WorldMapData): PatientEntity[] {
  const patients: PatientEntity[] = [];
  const types: PatientProblemType[] = ['paludisme', 'deshydratation', 'blessure'];
  const demographics: PatientDemographic[] = [
    'enfant',
    'mere_bebe',
    'aine',
    'enceinte',
    'etudiant',
    'commercant',
    'adulte',
  ];
  const colors: Record<PatientProblemType, string> = {
    paludisme: '#F59E0B',
    deshydratation: '#0EA5E9',
    blessure: '#F43F5E',
  };

  // File d'attente devant le dispensaire & hôpital
  const dispensaryQueueX = 1025;
  const dispensaryQueueY = 1585;
  const hospitalQueueX = 1730;
  const hospitalQueueY = 1225;

  const presetSpots: Array<{
    x: number;
    y: number;
    type: PatientProblemType;
    demo: PatientDemographic;
    urgent?: boolean;
  }> = [
    { x: 1470, y: 1270, type: 'paludisme', demo: 'etudiant' },
    { x: 1250, y: 1470, type: 'deshydratation', demo: 'enfant' },
    { x: 1580, y: 1480, type: 'blessure', demo: 'commercant', urgent: false },
    { x: 1080, y: 1200, type: 'paludisme', demo: 'enceinte' },
    { x: 1740, y: 1230, type: 'blessure', demo: 'aine', urgent: true },
    { x: 1020, y: 1570, type: 'deshydratation', demo: 'mere_bebe' },
    { x: 1750, y: 1590, type: 'paludisme', demo: 'commercant' },
    { x: 790, y: 890, type: 'deshydratation', demo: 'enfant' },
    { x: 1990, y: 890, type: 'paludisme', demo: 'adulte' },
    { x: 540, y: 970, type: 'blessure', demo: 'aine', urgent: false },
    { x: 540, y: 1820, type: 'deshydratation', demo: 'mere_bebe' },
    { x: 2220, y: 970, type: 'paludisme', demo: 'etudiant' },
    { x: 2220, y: 1820, type: 'blessure', demo: 'adulte', urgent: true },
  ];

  presetSpots.forEach((spot, idx) => {
    const queueTarget =
      idx % 2 === 0
        ? { x: dispensaryQueueX + (idx % 4) * 32, y: dispensaryQueueY }
        : { x: hospitalQueueX + (idx % 4) * 32, y: hospitalQueueY };
    patients.push({
      id: `pat-${idx + 1}`,
      type: spot.type,
      demographic: spot.demo,
      posture: getPostureForProblem(spot.type, idx),
      skinTone: SKIN_TONES[idx % SKIN_TONES.length],
      hairStyle: spot.demo === 'aine' ? 'courte' : HAIR_STYLES[idx % HAIR_STYLES.length],
      hairColor: spot.demo === 'aine' ? '#CBD5E1' : '#1E293B',
      clothColor: CLOTH_COLORS[idx % CLOTH_COLORS.length],
      x: spot.x,
      y: spot.y,
      angle: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * 6,
      color: colors[spot.type],
      isUrgent: Boolean(spot.urgent),
      diagnosed: false,
      healed: false,
      departing: false,
      collapsed: false,
      worsened: false,
      hasMosquitoNet: false,
      vitalsChecked: false,
      healedAnimTimer: 0,
      flinchTimer: 0,
      careAnimKind: null,
      careAnimTimer: 0,
      collapseCountdown: 70 + (idx % 5) * 18,
      targetX: queueTarget.x,
      targetY: queueTarget.y,
      hp: 100,
    });
  });

  for (let i = presetSpots.length; i < 24; i++) {
    const t = types[i % types.length];
    const demo = demographics[i % demographics.length];
    const px = 440 + ((i * 397) % 1920);
    const py = 440 + ((i * 541) % 1920);
    const insideBuilding = map.buildings.some(
      (b) => px > b.x - 25 && px < b.x + b.w + 25 && py > b.y - 25 && py < b.y + b.h + 25,
    );
    const x = insideBuilding ? 1400 + ((i % 5) - 2) * 130 : px;
    const y = insideBuilding ? 1400 + (((i + 2) % 5) - 2) * 130 : py;
    const queueTarget =
      i % 2 === 0
        ? { x: dispensaryQueueX + (i % 4) * 32, y: dispensaryQueueY }
        : { x: hospitalQueueX + (i % 4) * 32, y: hospitalQueueY };
    patients.push({
      id: `pat-${i + 1}`,
      type: t,
      demographic: demo,
      posture: getPostureForProblem(t, i),
      skinTone: SKIN_TONES[i % SKIN_TONES.length],
      hairStyle: demo === 'aine' ? 'courte' : HAIR_STYLES[i % HAIR_STYLES.length],
      hairColor: demo === 'aine' ? '#CBD5E1' : '#1E293B',
      clothColor: CLOTH_COLORS[i % CLOTH_COLORS.length],
      x,
      y,
      angle: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * 6,
      color: colors[t],
      isUrgent: t === 'blessure' && i % 4 === 0,
      diagnosed: false,
      healed: false,
      departing: false,
      collapsed: false,
      worsened: false,
      hasMosquitoNet: false,
      vitalsChecked: false,
      healedAnimTimer: 0,
      flinchTimer: 0,
      careAnimKind: null,
      careAnimTimer: 0,
      collapseCountdown: 75 + (i % 6) * 15,
      targetX: queueTarget.x,
      targetY: queueTarget.y,
      hp: 100,
    });
  }

  return patients;
}

export function spawnAiMedics(): AiMedic[] {
  const outfits: AvatarOutfit[] = ['blouse_blanche', 'tenue_verte', 'pharmacien'];
  const genders: AvatarGender[] = ['femme', 'homme'];

  return TEAM_NAMES.map((teamName, idx) => {
    const angle = (idx / TEAM_NAMES.length) * Math.PI * 2;
    const dist = 520 + (idx % 3) * 320;
    const isAlly = idx < 3; // 3 équipes alliées + 12 équipes concurrentes
    return {
      id: `ai-${idx + 1}`,
      teamName: isAlly ? `${teamName} (Allié)` : teamName,
      isAlly,
      color: TEAM_COLORS[idx % TEAM_COLORS.length],
      skinTone: SKIN_TONES[idx % SKIN_TONES.length],
      gender: genders[idx % genders.length],
      hairStyle: HAIR_STYLES[idx % HAIR_STYLES.length],
      outfit: outfits[idx % outfits.length],
      x: Math.max(260, Math.min(WORLD_SIZE - 260, 1400 + Math.cos(angle) * dist)),
      y: Math.max(260, Math.min(WORLD_SIZE - 260, 1400 + Math.sin(angle) * dist)),
      angle: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * 6,
      targetPatientId: null,
      carryingPatientId: null,
      healProgress: 0,
      careAnimKind: null,
      careAnimTimer: 0,
      patientsSaved: 0,
      score: 0,
      hp: 100,
      alive: true,
    };
  });
}

export function spawnVillagers(): VillagerEntity[] {
  const demos: PatientDemographic[] = ['commercant', 'etudiant', 'adulte', 'mere_bebe', 'aine'];
  const waypoints = [
    { x: 1620, y: 1700 }, // Marché
    { x: 1400, y: 1400 }, // Carrefour
    { x: 540, y: 940 }, // Case 1
    { x: 540, y: 1790 }, // Case 2
    { x: 2220, y: 940 }, // Case 3
    { x: 1180, y: 540 }, // Case 5
  ];

  return Array.from({ length: 14 }).map((_, idx) => {
    const start = waypoints[idx % waypoints.length];
    const dest = waypoints[(idx + 2) % waypoints.length];
    const demo = demos[idx % demos.length];
    return {
      id: `vil-${idx + 1}`,
      demographic: demo,
      skinTone: SKIN_TONES[(idx + 1) % SKIN_TONES.length],
      hairStyle: demo === 'aine' ? 'courte' : HAIR_STYLES[(idx + 2) % HAIR_STYLES.length],
      hairColor: demo === 'aine' ? '#CBD5E1' : '#1E293B',
      clothColor: CLOTH_COLORS[(idx + 3) % CLOTH_COLORS.length],
      x: start.x + ((idx % 3) - 1) * 45,
      y: start.y + ((idx % 2) - 0.5) * 45,
      angle: 0,
      walkPhase: Math.random() * 6,
      targetX: dest.x,
      targetY: dest.y,
      bubble: idx % 4 === 0 ? 'smile' : null,
    };
  });
}

export function createInitialTutor(): TutorEntity {
  return {
    active: true,
    x: 1345,
    y: 1365,
    angle: 0,
    walkPhase: 0,
    pointAngle: 0,
    recommendedItem: 'thermometre',
    timer: 14, // Accompagne au début puis revient sur besoin
  };
}

export function createInitialAmbulance(): AmbulanceEntity {
  return {
    active: false,
    x: 1200,
    y: 1398,
    angle: 0,
    targetPatientId: null,
    state: 'idle',
  };
}

export function getSafeZoneAtTime(
  elapsedSec: number,
  map: WorldMapData,
): { x: number; y: number; radius: number } {
  const progress = Math.max(0, Math.min(1, elapsedSec / MATCH_DURATION_SEC));
  const startRadius = 1850;
  const endRadius = 250;
  const radius = startRadius + (endRadius - startRadius) * progress;
  const cx = 1400 + (map.safeCenterX - 1400) * progress;
  const cy = 1400 + (map.safeCenterY - 1400) * progress;
  return { x: cx, y: cy, radius };
}

export function getBuildingDoorRect(b: Building): { x: number; y: number; w: number; h: number } {
  const doorW = 68;
  if (b.doorSide === 'bottom') {
    return { x: b.x + b.w / 2 - doorW / 2, y: b.y + b.h - 14, w: doorW, h: 28 };
  }
  if (b.doorSide === 'top') {
    return { x: b.x + b.w / 2 - doorW / 2, y: b.y - 14, w: doorW, h: 28 };
  }
  if (b.doorSide === 'left') {
    return { x: b.x - 14, y: b.y + b.h / 2 - doorW / 2, w: 28, h: doorW };
  }
  return { x: b.x + b.w - 14, y: b.y + b.h / 2 - doorW / 2, w: 28, h: doorW };
}

export function isInsideBuilding(x: number, y: number, b: Building): boolean {
  return x >= b.x + 4 && x <= b.x + b.w - 4 && y >= b.y + 4 && y <= b.y + b.h - 4;
}

export function resolveEntityCollisions(
  x: number,
  y: number,
  radius: number,
  map: WorldMapData,
): { x: number; y: number } {
  let nx = Math.max(radius + 20, Math.min(WORLD_SIZE - radius - 20, x));
  let ny = Math.max(radius + 20, Math.min(WORLD_SIZE - radius - 20, y));

  for (const t of map.trees) {
    const dx = nx - t.x;
    const dy = ny - t.y;
    const dist = Math.hypot(dx, dy);
    const minDist = radius + t.r * 0.58;
    if (dist < minDist && dist > 0.001) {
      const push = minDist - dist;
      nx += (dx / dist) * push;
      ny += (dy / dist) * push;
    }
  }

  for (const b of map.buildings) {
    if (b.kind === 'marche' || b.kind === 'ambulance') continue;
    const door = getBuildingDoorRect(b);
    const inDoorway =
      nx > door.x - radius &&
      nx < door.x + door.w + radius &&
      ny > door.y - radius &&
      ny < door.y + door.h + radius;
    if (inDoorway) continue;

    const wallThickness = 12;
    const walls = [
      { x: b.x, y: b.y, w: b.w, h: wallThickness },
      { x: b.x, y: b.y + b.h - wallThickness, w: b.w, h: wallThickness },
      { x: b.x, y: b.y, w: wallThickness, h: b.h },
      { x: b.x + b.w - wallThickness, y: b.y, w: wallThickness, h: b.h },
    ];

    for (const w of walls) {
      const overlapsDoor =
        w.x < door.x + door.w &&
        w.x + w.w > door.x &&
        w.y < door.y + door.h &&
        w.y + w.h > door.y;

      if (overlapsDoor) {
        if (b.doorSide === 'top' || b.doorSide === 'bottom') {
          if (nx > door.x + 4 && nx < door.x + door.w - 4) continue;
        } else {
          if (ny > door.y + 4 && ny < door.y + door.h - 4) continue;
        }
      }

      const closestX = Math.max(w.x, Math.min(nx, w.x + w.w));
      const closestY = Math.max(w.y, Math.min(ny, w.y + w.h));
      const dx = nx - closestX;
      const dy = ny - closestY;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 0.0001) {
        nx += (dx / d) * (radius - d);
        ny += (dy / d) * (radius - d);
      }
    }
  }

  return { x: nx, y: ny };
}

export function getRequiredItemForPatient(patient: PatientEntity): SurvivItemType {
  if (patient.type === 'paludisme') return 'asaq';
  if (patient.type === 'deshydratation') return 'sro';
  return patient.isUrgent ? 'seringue' : 'bandage';
}
