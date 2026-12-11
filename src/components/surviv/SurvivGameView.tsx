import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Ambulance,
  Cross,
  Droplets,
  Gamepad2,
  HandHeart,
  Heart,
  HeartHandshake,
  HelpCircle,
  LogOut,
  Play,
  Shield,
  Stethoscope,
  Timer,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AiMedic,
  AmbulanceEntity,
  AvatarConfig,
  CareActionKind,
  FloatingParticle,
  FloatingText,
  GroundLoot,
  PatientEntity,
  SurvivItemType,
  SurvivMatchResult,
  TutorEntity,
  VillagerEntity,
} from '../../types/surviv';
import { soundEngine } from '../../utils/sound';
import {
  createInitialAmbulance,
  createInitialTutor,
  createWorldMap,
  getRequiredItemForPatient,
  getSafeZoneAtTime,
  ITEM_CATALOG,
  MATCH_DURATION_SEC,
  PLAYER_RADIUS,
  resolveEntityCollisions,
  spawnAiMedics,
  spawnInitialLoot,
  spawnPatients,
  spawnVillagers,
  WORLD_SIZE,
  type WorldMapData,
} from './survivEngine';
import { renderMinimap, renderSurvivCanvas } from './survivRenderer';
import { SurvivItemIcon } from './SurvivItemIcon';
import { PatientDiagOverlay } from './PatientDiagOverlay';
import { SurvivResultsScreen } from './SurvivResultsScreen';
import { AvatarPicker } from './AvatarPicker';
import { PhotorealisticActorClip } from '../media/PhotorealisticActorClip';
import { MEDIA_CATALOG } from '../../utils/mediaRegistry';

interface SurvivGameViewProps {
  soundEnabled: boolean;
  lowPowerStillMode?: boolean;
  helpMode?: boolean;
  onToggleSound: () => void;
  onOpenClassicCases: () => void;
  onOpenGuide: () => void;
}

const BEST_STORAGE_KEY = 'santeQuest_surviv_best_v1';
const AVATAR_STORAGE_KEY = 'santeQuest_avatar_v1';

const DEFAULT_AVATAR: AvatarConfig = {
  gender: 'femme',
  skinTone: '#8D5524',
  hairStyle: 'tresses',
  hairColor: '#1E293B',
  outfit: 'blouse_blanche',
};

interface SavedSurvivBest {
  bestScore: number;
  top1Count: number;
  bestSaved: number;
}

function loadBest(): SavedSurvivBest {
  try {
    const raw = localStorage.getItem(BEST_STORAGE_KEY);
    if (!raw) return { bestScore: 0, top1Count: 0, bestSaved: 0 };
    return JSON.parse(raw) as SavedSurvivBest;
  } catch {
    return { bestScore: 0, top1Count: 0, bestSaved: 0 };
  }
}

function loadAvatar(): AvatarConfig {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return DEFAULT_AVATAR;
    return { ...DEFAULT_AVATAR, ...(JSON.parse(raw) as Partial<AvatarConfig>) };
  } catch {
    return DEFAULT_AVATAR;
  }
}

function saveBest(res: SurvivMatchResult): SavedSurvivBest {
  const prev = loadBest();
  const next: SavedSurvivBest = {
    bestScore: Math.max(prev.bestScore, res.score),
    top1Count: prev.top1Count + (res.wonTop1 ? 1 : 0),
    bestSaved: Math.max(prev.bestSaved, res.patientsSaved),
  };
  try {
    localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export const SurvivGameView: React.FC<SurvivGameViewProps> = ({
  soundEnabled,
  lowPowerStillMode = false,
  helpMode = false,
  onToggleSound,
  onOpenClassicCases,
  onOpenGuide,
}) => {
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'RESULT'>('TITLE');
  const [avatar, setAvatar] = useState<AvatarConfig>(() => loadAvatar());
  const [bestStats, setBestStats] = useState<SavedSurvivBest>(() => loadBest());
  const [matchResult, setMatchResult] = useState<SurvivMatchResult | null>(null);
  const [liveActionClip, setLiveActionClip] = useState<{
    actionKey: string;
    characterKey?: string;
    caption?: string;
  } | null>(null);
  const clipTimerRef = useRef<number | null>(null);

  const [hudTimeLeft, setHudTimeLeft] = useState<number>(MATCH_DURATION_SEC);
  const [hudHp, setHudHp] = useState<number>(100);
  const [hudShield, setHudShield] = useState<number>(0);
  const [hudSaved, setHudSaved] = useState<number>(0);
  const [hudScore, setHudScore] = useState<number>(0);
  const [hudAliveTeams, setHudAliveTeams] = useState<number>(16);
  const [handsWashed, setHandsWashed] = useState<boolean>(false);
  const [carryingId, setCarryingId] = useState<string | null>(null);
  const [inventory, setInventory] = useState<(SurvivItemType | null)[]>([
    'thermometre',
    null,
    null,
    null,
  ]);
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [shakingSlot, setShakingSlot] = useState<number | null>(null);
  const [screenShake, setScreenShake] = useState<boolean>(false);
  const [shortBanner, setShortBanner] = useState<{ text: string; ok: boolean } | null>(null);
  const [activeDiagPatient, setActiveDiagPatient] = useState<PatientEntity | null>(null);
  const [nearPatientHint, setNearPatientHint] = useState<PatientEntity | null>(null);
  const [nearLootSwapHint, setNearLootSwapHint] = useState<GroundLoot | null>(null);
  const [inRedZone, setInRedZone] = useState<boolean>(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 1024;
  });

  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const mouseWorldAngleRef = useRef<number>(0);

  const worldRef = useRef<{
    map: WorldMapData;
    player: {
      x: number;
      y: number;
      angle: number;
      hp: number;
      shield: number;
      walkPhase: number;
      isMoving: boolean;
      isRunning: boolean;
      crouchTimer: number;
      careAnimKind: CareActionKind | null;
      careAnimTimer: number;
      careAnimMax: number;
      stepAccum: number;
      score: number;
      saved: number;
      errors: number;
      itemsUsed: number;
      handsWashed: boolean;
      carryingPatientId: string | null;
    };
    camera: { x: number; y: number };
    loot: GroundLoot[];
    patients: PatientEntity[];
    aiMedics: AiMedic[];
    villagers: VillagerEntity[];
    tutor: TutorEntity;
    ambulance: AmbulanceEntity;
    particles: FloatingParticle[];
    floatingTexts: FloatingText[];
    elapsedSec: number;
    inventory: (SurvivItemType | null)[];
    activeSlot: number;
    ended: boolean;
  } | null>(null);

  const activeDiagRef = useRef(activeDiagPatient);
  activeDiagRef.current = activeDiagPatient;

  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;

  const handleAvatarChange = (next: AvatarConfig) => {
    setAvatar(next);
    try {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const showShortToast = useCallback((text: string, ok: boolean) => {
    setShortBanner({ text, ok });
    window.setTimeout(() => {
      setShortBanner((prev) => (prev?.text === text ? null : prev));
    }, 2400);
  }, []);

  const triggerSlotShake = useCallback((slotIndex: number) => {
    setShakingSlot(slotIndex);
    soundEngine.playSlotInvalid();
    window.setTimeout(() => setShakingSlot(null), 350);
  }, []);

  const triggerScreenShake = useCallback(() => {
    setScreenShake(true);
    window.setTimeout(() => setScreenShake(false), 380);
  }, []);

  const spawnParticles = (
    x: number,
    y: number,
    kind: FloatingParticle['kind'],
    count = 16,
  ) => {
    const w = worldRef.current;
    if (!w) return;
    const colors =
      kind === 'water'
        ? ['#38BDF8', '#BAE6FD', '#0EA5E9']
        : ['#0F766E', '#F59E0B', '#0EA5E9', '#22C55E', '#F43F5E'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.2;
      w.particles.push({
        id: `pt-${Date.now()}-${i}-${Math.random()}`,
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 1.1,
        color: colors[i % colors.length],
        size: 5 + Math.random() * 4,
        life: 36 + Math.random() * 18,
        maxLife: 54,
        kind,
      });
    }
  };

  const showActionClip = useCallback(
    (actionKey: string, characterKey?: string, caption?: string, durationMs = 2600) => {
      if (clipTimerRef.current) {
        window.clearTimeout(clipTimerRef.current);
      }
      setLiveActionClip({ actionKey, characterKey, caption });
      clipTimerRef.current = window.setTimeout(() => {
        setLiveActionClip(null);
      }, durationMs);
    },
    [],
  );

  const triggerPlayerAnim = useCallback(
    (kind: CareActionKind, durationFrames = 42) => {
      const w = worldRef.current;
      if (!w) return;
      w.player.careAnimKind = kind;
      w.player.careAnimTimer = durationFrames;
      w.player.careAnimMax = durationFrames;
      const charKey = avatarRef.current.gender === 'homme' ? 'player_homme' : 'player_femme';
      showActionClip(kind, charKey);
    },
    [showActionClip],
  );

  const finishMatch = useCallback((cause: 'timer' | 'dead' | 'all_saved') => {
    const w = worldRef.current;
    if (!w || w.ended) return;
    w.ended = true;
    soundEngine.stopSurvivMusic();

    const rows = [
      {
        name: 'Vous (Soignant)',
        color: '#0F766E',
        saved: w.player.saved,
        score: w.player.score,
        isPlayer: true,
        alive: w.player.hp > 0,
      },
      ...w.aiMedics.map((ai) => ({
        name: ai.teamName,
        color: ai.color,
        saved: ai.patientsSaved,
        score: ai.score,
        isPlayer: false,
        alive: ai.alive,
        isAlly: ai.isAlly,
      })),
    ].sort((a, b) => b.score - a.score || b.saved - a.saved);

    const rank = rows.findIndex((r) => r.isPlayer) + 1;
    const result: SurvivMatchResult = {
      rank,
      totalTeams: rows.length,
      patientsSaved: w.player.saved,
      errors: w.player.errors,
      itemsUsed: w.player.itemsUsed,
      score: w.player.score,
      survivedTimeSec: Math.round(w.elapsedSec),
      wonTop1: rank === 1 && w.player.hp > 0,
      causeOfEnd: cause,
      leaderboard: rows,
    };

    const nextBest = saveBest(result);
    setBestStats(nextBest);
    setMatchResult(result);
    setActiveDiagPatient(null);
    setPhase('RESULT');
    if (result.wonTop1) {
      soundEngine.playHealSuccess();
      soundEngine.speak('Top 1 ! Bravo !');
    }
  }, []);

  const startNewMatch = useCallback(() => {
    const map = createWorldMap();
    const initialInv: (SurvivItemType | null)[] = ['thermometre', null, null, null];
    worldRef.current = {
      map,
      player: {
        x: 1400,
        y: 1400,
        angle: 0,
        hp: 100,
        shield: 0,
        walkPhase: 0,
        isMoving: false,
        isRunning: false,
        crouchTimer: 0,
        careAnimKind: null,
        careAnimTimer: 0,
        careAnimMax: 42,
        stepAccum: 0,
        score: 0,
        saved: 0,
        errors: 0,
        itemsUsed: 0,
        handsWashed: false,
        carryingPatientId: null,
      },
      camera: { x: 1400, y: 1400 },
      loot: spawnInitialLoot(map),
      patients: spawnPatients(map),
      aiMedics: spawnAiMedics(),
      villagers: spawnVillagers(),
      tutor: createInitialTutor(),
      ambulance: createInitialAmbulance(),
      particles: [],
      floatingTexts: [],
      elapsedSec: 0,
      inventory: initialInv,
      activeSlot: 0,
      ended: false,
    };
    setInventory(initialInv);
    setActiveSlot(0);
    setHudTimeLeft(MATCH_DURATION_SEC);
    setHudHp(100);
    setHudShield(0);
    setHudSaved(0);
    setHudScore(0);
    setHudAliveTeams(16);
    setHandsWashed(false);
    setCarryingId(null);
    setActiveDiagPatient(null);
    setNearPatientHint(null);
    setNearLootSwapHint(null);
    setShortBanner(null);
    setInRedZone(false);
    setMatchResult(null);
    setPhase('PLAYING');
    if (soundEnabled) {
      soundEngine.startSurvivMusic();
    }
  }, [soundEnabled]);

  useEffect(() => {
    if (phase === 'PLAYING') {
      if (soundEnabled) soundEngine.startSurvivMusic();
      else soundEngine.stopSurvivMusic();
    } else {
      soundEngine.stopSurvivMusic();
    }
    return () => {
      soundEngine.stopSurvivMusic();
    };
  }, [phase, soundEnabled]);

  const handleSelectSlot = useCallback((idx: number) => {
    setActiveSlot(idx);
    if (worldRef.current) {
      worldRef.current.activeSlot = idx;
    }
    soundEngine.playDropItem();
  }, []);

  // Action : se laver les mains avant le soin
  const handleWashHands = useCallback(() => {
    const w = worldRef.current;
    if (!w || w.ended) return;
    triggerPlayerAnim('handwash', 40);
    w.player.handsWashed = true;
    w.player.shield = Math.min(50, w.player.shield + 10);
    w.player.score += 20;
    setHandsWashed(true);
    setHudShield(Math.ceil(w.player.shield));
    setHudScore(w.player.score);
    spawnParticles(w.player.x, w.player.y, 'water', 14);
    soundEngine.playPickup();
    showShortToast('Mains propres : soin sécurisé.', true);
  }, [showShortToast]);

  // Action : porter / aider un patient faible ou effondré vers l'hôpital/dispensaire
  const handleCarryOrHelp = useCallback(() => {
    const w = worldRef.current;
    if (!w || w.ended) return;

    if (w.player.carryingPatientId) {
      // Déposer le patient
      w.player.carryingPatientId = null;
      setCarryingId(null);
      showShortToast('Patient posé avec soin.', true);
      return;
    }

    let nearest: PatientEntity | null = null;
    let bestD = 90;
    for (const p of w.patients) {
      if (p.healed) continue;
      const d = Math.hypot(p.x - w.player.x, p.y - w.player.y);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    if (!nearest) return;

    nearest.collapsed = false;
    w.player.carryingPatientId = nearest.id;
    setCarryingId(nearest.id);
    triggerPlayerAnim('carry', 36);
    soundEngine.playClueRevealed();
    showShortToast('Soutiens le patient vers le dispensaire.', true);
  }, [showShortToast]);

  // Action : appeler l'ambulance pour conduire un patient à l'hôpital
  const handleCallAmbulance = useCallback(() => {
    const w = worldRef.current;
    if (!w || w.ended || w.ambulance.active) return;

    let nearest: PatientEntity | null = null;
    let bestD = 120;
    for (const p of w.patients) {
      if (p.healed) continue;
      const d = Math.hypot(p.x - w.player.x, p.y - w.player.y);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    if (!nearest) {
      showShortToast('Approche-toi d’un patient pour l’ambulance.', false);
      return;
    }

    w.ambulance.active = true;
    w.ambulance.targetPatientId = nearest.id;
    w.ambulance.state = 'to_patient';
    w.ambulance.x = 1200;
    w.ambulance.y = 1398;
    soundEngine.playClueRevealed();
    showShortToast('Ambulance en route vers le patient !', true);
  }, [showShortToast]);

  // Interaction principale (clic / E / Espace / Bouton Action mobile)
  const handlePrimaryAction = useCallback(() => {
    const w = worldRef.current;
    if (!w || w.ended) return;

    const inv = w.inventory;
    const slot = w.activeSlot;
    const activeItem = inv[slot];

    // 1. Chercher patient le plus proche
    let nearestPat: PatientEntity | null = null;
    let minDist = 88;
    for (const p of w.patients) {
      if (p.healed) continue;
      const d = Math.hypot(p.x - w.player.x, p.y - w.player.y);
      if (d < minDist) {
        minDist = d;
        nearestPat = p;
      }
    }

    if (nearestPat) {
      // Moustiquaire peut être installée sur patient fiévreux/paludisme (bonus prévention)
      if (activeItem === 'moustiquaire' && !nearestPat.hasMosquitoNet) {
        nearestPat.hasMosquitoNet = true;
        const nextInv = [...inv];
        nextInv[slot] = null;
        w.inventory = nextInv;
        setInventory(nextInv);
        w.player.itemsUsed += 1;
        w.player.score += 75;
        setHudScore(w.player.score);
        triggerPlayerAnim('mosquito_net', 42);
        soundEngine.playHealSuccess();
        soundEngine.speak('Merci !');
        showShortToast('Moustiquaire installée : protection active.', true);
        return;
      }

      // Thermomètre rapide (prendre température)
      if (!nearestPat.vitalsChecked && activeItem === 'thermometre') {
        nearestPat.vitalsChecked = true;
        nearestPat.diagnosed = true;
        w.player.score += 30;
        w.player.itemsUsed += 1;
        setHudScore(w.player.score);
        triggerPlayerAnim('vitals', 40);
        nearestPat.careAnimKind = 'vitals';
        nearestPat.careAnimTimer = 40;
        soundEngine.playClueRevealed();
        showShortToast(
          nearestPat.type === 'paludisme'
            ? 'Fièvre 39,5 °C : donne ASAQ.'
            : 'Constantes prises !',
          true,
        );
        return;
      }

      if (!nearestPat.diagnosed) {
        setActiveDiagPatient({ ...nearestPat });
        soundEngine.playClueRevealed();
        return;
      }

      // Patient diagnostiqué : vérifier l'objet dans les 4 cases
      const required = getRequiredItemForPatient(nearestPat);
      if (activeItem === required) {
        nearestPat.healed = true;
        nearestPat.collapsed = false;
        nearestPat.departing = true;
        nearestPat.healedAnimTimer = 95;
        if (w.player.carryingPatientId === nearestPat.id) {
          w.player.carryingPatientId = null;
          setCarryingId(null);
        }

        const careKind: CareActionKind =
          required === 'asaq'
            ? 'pill'
            : required === 'sro'
              ? 'ors_drink'
              : required === 'seringue'
                ? 'injection'
                : 'bandage';

        triggerPlayerAnim(careKind, 45);
        nearestPat.careAnimKind = careKind;
        nearestPat.careAnimTimer = 45;
        if (careKind === 'injection') {
          nearestPat.flinchTimer = 24;
        }

        const nextInv = [...inv];
        nextInv[slot] = null;
        w.inventory = nextInv;
        setInventory(nextInv);

        const hygieneBonus = w.player.handsWashed ? 25 : 0;
        w.player.handsWashed = false;
        setHandsWashed(false);

        const pts = (nearestPat.isUrgent ? 180 : 120) + hygieneBonus;
        w.player.saved += 1;
        w.player.itemsUsed += 1;
        w.player.score += pts;
        setHudSaved(w.player.saved);
        setHudScore(w.player.score);

        spawnParticles(nearestPat.x, nearestPat.y, 'confetti', 18);
        w.floatingTexts.push({
          id: `ft-${Date.now()}`,
          x: nearestPat.x,
          y: nearestPat.y - 50,
          text: `+${pts}`,
          color: '#0F766E',
          life: 50,
        });

        soundEngine.playHealSuccess();
        if (careKind === 'injection') {
          soundEngine.speak('Aïe… merci !');
        } else {
          const voices = ['Merci !', 'Ouf !'];
          soundEngine.speak(voices[Math.floor(Math.random() * voices.length)]);
        }

        const summaryMap: Record<SurvivItemType, string> = {
          asaq: 'Comprimé ASAQ et eau donnés.',
          sro: 'Solution SRO bue avec succès.',
          bandage: 'Pansement propre posé.',
          seringue: 'Injection réussie, patient sauvé.',
          thermometre: 'Température vérifiée.',
          gants: 'Gants enfilés.',
          moustiquaire: 'Moustiquaire installée.',
        };
        showShortToast(summaryMap[required], true);
        setActiveDiagPatient(null);

        if (w.patients.every((p) => p.healed)) {
          finishMatch('all_saved');
        }
      } else {
        // Objet inadapté : la case tremble + tuteur apparaît montrer le bon objet !
        triggerSlotShake(slot);
        w.tutor.active = true;
        w.tutor.timer = 8;
        w.tutor.recommendedItem = required;
        showShortToast(`Besoin : ${ITEM_CATALOG[required].shortName}.`, false);
      }
      return;
    }

    // 2. Utiliser Gants sur soi
    if (activeItem === 'gants') {
      const nextInv = [...inv];
      nextInv[slot] = null;
      w.inventory = nextInv;
      setInventory(nextInv);
      w.player.shield = Math.min(50, w.player.shield + 25);
      w.player.itemsUsed += 1;
      setHudShield(Math.ceil(w.player.shield));
      soundEngine.playPickup();
      showShortToast('Gants mis : +25 protection.', true);
      return;
    }

    // 3. Échanger objet au sol si sac plein
    let nearestLootIdx = -1;
    let minLootDist = 56;
    w.loot.forEach((l, i) => {
      const d = Math.hypot(l.x - w.player.x, l.y - w.player.y);
      if (d < minLootDist) {
        minLootDist = d;
        nearestLootIdx = i;
      }
    });

    if (nearestLootIdx >= 0) {
      const picked = w.loot[nearestLootIdx];
      const nextInv = [...inv];
      const droppedType = nextInv[slot];
      nextInv[slot] = picked.type;
      w.inventory = nextInv;
      setInventory(nextInv);
      w.player.crouchTimer = 0.35;

      if (droppedType) {
        w.loot[nearestLootIdx] = {
          ...picked,
          id: `loot-drop-${Date.now()}`,
          type: droppedType,
          rare: ITEM_CATALOG[droppedType].rare,
        };
      } else {
        w.loot.splice(nearestLootIdx, 1);
      }
      soundEngine.playPickup();
    }
  }, [finishMatch, showShortToast, triggerSlotShake]);

  // Boucle 60fps + clavier/souris
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      keysRef.current.add(key);

      if (key === '1' || key === '2' || key === '3' || key === '4') {
        handleSelectSlot(Number(key) - 1);
      } else if (key === 'e' || key === ' ') {
        handlePrimaryAction();
      } else if (key === 'h') {
        handleWashHands();
      } else if (key === 'c') {
        handleCarryOrHelp();
      } else if (key === 'r') {
        handleCallAmbulance();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const handleWheel = (e: WheelEvent) => {
      const dir = e.deltaY > 0 ? 1 : -1;
      const current = worldRef.current?.activeSlot ?? 0;
      handleSelectSlot((current + dir + 4) % 4);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('wheel', handleWheel, { passive: true });

    let animId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const w = worldRef.current;
      const canvas = canvasRef.current;
      if (!w || !canvas || w.ended) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }

      w.elapsedSec = Math.min(MATCH_DURATION_SEC, w.elapsedSec + dt);
      const safeZone = getSafeZoneAtTime(w.elapsedSec, w.map);

      // Déplacement joueur (marche & course avec Shift ou joystick fort)
      let mx = joyVecRef.current.x;
      let my = joyVecRef.current.y;
      const keys = keysRef.current;
      if (keys.has('z') || keys.has('w') || keys.has('arrowup')) my -= 1;
      if (keys.has('s') || keys.has('arrowdown')) my += 1;
      if (keys.has('q') || keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;

      const mag = Math.hypot(mx, my);
      const isRunning = keys.has('shift') || Math.hypot(joyVecRef.current.x, joyVecRef.current.y) > 0.88;
      w.player.isMoving = mag > 0.05 && !activeDiagRef.current;
      w.player.isRunning = w.player.isMoving && isRunning;

      if (w.player.isMoving) {
        const carrySlowdown = w.player.carryingPatientId ? 0.78 : 1;
        const speed = (isRunning ? 335 : 245) * carrySlowdown;
        const nx = mx / Math.max(1, mag);
        const ny = my / Math.max(1, mag);
        const nextPos = resolveEntityCollisions(
          w.player.x + nx * speed * dt,
          w.player.y + ny * speed * dt,
          PLAYER_RADIUS,
          w.map,
        );
        w.player.x = nextPos.x;
        w.player.y = nextPos.y;
        w.player.walkPhase += dt * (isRunning ? 17 : 12);
        w.player.stepAccum += dt;
        if (w.player.stepAccum > (isRunning ? 0.21 : 0.3)) {
          w.player.stepAccum = 0;
          soundEngine.playFootstep();
        }
        if (Math.hypot(joyVecRef.current.x, joyVecRef.current.y) > 0.2) {
          w.player.angle = Math.atan2(ny, nx);
        }
      }
      if (Math.hypot(joyVecRef.current.x, joyVecRef.current.y) <= 0.2) {
        w.player.angle = mouseWorldAngleRef.current;
      }

      if (w.player.crouchTimer > 0) {
        w.player.crouchTimer = Math.max(0, w.player.crouchTimer - dt);
      }
      if (w.player.careAnimTimer > 0) {
        w.player.careAnimTimer -= 1;
        if (w.player.careAnimTimer <= 0) w.player.careAnimKind = null;
      }

      // Si joueur porte un patient faible jusqu'au dispensaire/hôpital
      if (w.player.carryingPatientId) {
        const carried = w.patients.find((p) => p.id === w.player.carryingPatientId);
        if (carried && !carried.healed) {
          carried.x = w.player.x - Math.cos(w.player.angle) * 24;
          carried.y = w.player.y - Math.sin(w.player.angle) * 24;
          carried.angle = w.player.angle;
          // Arrivée proche du dispensaire ou hôpital -> aide réussie !
          const nearCareCenter = w.map.buildings.some(
            (b) =>
              (b.kind === 'hopital' || b.kind === 'dispensaire') &&
              w.player.x > b.x - 40 &&
              w.player.x < b.x + b.w + 40 &&
              w.player.y > b.y - 40 &&
              w.player.y < b.y + b.h + 40,
          );
          if (nearCareCenter) {
            carried.diagnosed = true;
            carried.collapsed = false;
            w.player.carryingPatientId = null;
            w.player.score += 60;
            setCarryingId(null);
            setHudScore(w.player.score);
            soundEngine.playClueRevealed();
            showShortToast('Patient amené en sécurité (+60).', true);
          }
        }
      }

      w.camera.x += (w.player.x - w.camera.x) * 0.16;
      w.camera.y += (w.player.y - w.camera.y) * 0.16;

      // Ramassage auto en passant dessus (se baisse)
      for (let i = w.loot.length - 1; i >= 0; i--) {
        const item = w.loot[i];
        const dist = Math.hypot(item.x - w.player.x, item.y - w.player.y);
        if (dist < 38) {
          const emptyIdx = w.inventory.findIndex((s) => s === null);
          if (emptyIdx >= 0) {
            const nextInv = [...w.inventory];
            nextInv[emptyIdx] = item.type;
            w.inventory = nextInv;
            setInventory(nextInv);
            w.loot.splice(i, 1);
            w.player.crouchTimer = 0.35;
            soundEngine.playPickup();
            w.floatingTexts.push({
              id: `ft-${Date.now()}-${i}`,
              x: item.x,
              y: item.y - 24,
              text: `+${ITEM_CATALOG[item.type].shortName}`,
              color: '#0F766E',
              life: 35,
            });
          }
        }
      }

      // Zone rouge
      const distFromSafe = Math.hypot(w.player.x - safeZone.x, w.player.y - safeZone.y);
      const outside = distFromSafe > safeZone.radius;
      if (outside) {
        const dmg = 4.2 * dt;
        if (w.player.shield > 0) {
          w.player.shield = Math.max(0, w.player.shield - dmg * 0.6);
        }
        w.player.hp = Math.max(0, w.player.hp - (w.player.shield > 0 ? dmg * 0.5 : dmg));
      }

      // Mouvement des patients (vont au dispensaire/hôpital, font la queue, s'effondrent ou repartent guéris)
      w.patients.forEach((p) => {
        if (p.healedAnimTimer > 0) p.healedAnimTimer = Math.max(0, p.healedAnimTimer - 1);
        if (p.flinchTimer > 0) p.flinchTimer = Math.max(0, p.flinchTimer - 1);
        if (p.careAnimTimer > 0) {
          p.careAnimTimer -= 1;
          if (p.careAnimTimer <= 0) p.careAnimKind = null;
        }

        if (w.player.carryingPatientId === p.id) return;

        if (p.healed && p.departing) {
          // Repartent d'un pas léger
          const destX = 1400;
          const destY = 1400;
          const ang = Math.atan2(destY - p.y, destX - p.x) + Math.sin(now / 1500) * 0.3;
          p.angle = ang;
          p.x += Math.cos(ang) * 75 * dt;
          p.y += Math.sin(ang) * 75 * dt;
          p.walkPhase += dt * 10;
          return;
        }

        if (!p.healed && !p.collapsed) {
          p.collapseCountdown -= dt;
          if (p.collapseCountdown <= 0) {
            p.collapsed = true;
            return;
          }
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          const d = Math.hypot(dx, dy);
          if (d > 14) {
            p.angle = Math.atan2(dy, dx);
            const speed = p.posture === 'deshydrate' ? 22 : 30;
            const pos = resolveEntityCollisions(
              p.x + (dx / d) * speed * dt,
              p.y + (dy / d) * speed * dt,
              18,
              w.map,
            );
            p.x = pos.x;
            p.y = pos.y;
            p.walkPhase += dt * 5;
          }
        }
      });

      // Habitants qui circulent
      w.villagers.forEach((v) => {
        const dx = v.targetX - v.x;
        const dy = v.targetY - v.y;
        const d = Math.hypot(dx, dy);
        if (d < 20) {
          v.targetX = 500 + Math.random() * 1800;
          v.targetY = 500 + Math.random() * 1800;
        } else {
          v.angle = Math.atan2(dy, dx);
          v.x += (dx / d) * 65 * dt;
          v.y += (dy / d) * 65 * dt;
          v.walkPhase += dt * 8;
        }
      });

      // Tuteur qui accompagne et pointe vers le bon objet
      if (w.tutor.active) {
        w.tutor.timer -= dt;
        const desiredX = w.player.x - 56;
        const desiredY = w.player.y - 36;
        const dx = desiredX - w.tutor.x;
        const dy = desiredY - w.tutor.y;
        w.tutor.x += dx * 0.08;
        w.tutor.y += dy * 0.08;
        w.tutor.walkPhase += dt * 9;

        // Trouve l'objet recommandé le plus proche au sol pour le montrer du doigt
        const targetType = w.tutor.recommendedItem || 'asaq';
        const matchLoot = w.loot.find((l) => l.type === targetType);
        if (matchLoot) {
          w.tutor.pointAngle = Math.atan2(matchLoot.y - w.tutor.y, matchLoot.x - w.tutor.x);
          w.tutor.angle = w.tutor.pointAngle;
        } else {
          w.tutor.pointAngle = w.player.angle;
        }
        if (w.tutor.timer <= 0) w.tutor.active = false;
      }

      // Ambulance appelée en intervention
      if (w.ambulance.active) {
        const targetPat = w.patients.find((p) => p.id === w.ambulance.targetPatientId);
        if (w.ambulance.state === 'to_patient') {
          if (!targetPat || targetPat.healed) {
            w.ambulance.active = false;
          } else {
            const dx = targetPat.x - w.ambulance.x;
            const dy = targetPat.y - w.ambulance.y;
            const d = Math.hypot(dx, dy);
            w.ambulance.angle = Math.atan2(dy, dx);
            if (d > 44) {
              w.ambulance.x += (dx / d) * 320 * dt;
              w.ambulance.y += (dy / d) * 320 * dt;
            } else {
              w.ambulance.state = 'to_hospital';
              targetPat.collapsed = false;
            }
          }
        } else if (w.ambulance.state === 'to_hospital') {
          const hospX = 1730;
          const hospY = 1210;
          const dx = hospX - w.ambulance.x;
          const dy = hospY - w.ambulance.y;
          const d = Math.hypot(dx, dy);
          w.ambulance.angle = Math.atan2(dy, dx);
          if (targetPat) {
            targetPat.x = w.ambulance.x;
            targetPat.y = w.ambulance.y;
          }
          if (d > 38) {
            w.ambulance.x += (dx / d) * 320 * dt;
            w.ambulance.y += (dy / d) * 320 * dt;
          } else {
            if (targetPat && !targetPat.healed) {
              targetPat.healed = true;
              targetPat.departing = true;
              targetPat.healedAnimTimer = 90;
              w.player.saved += 1;
              w.player.score += 140;
              setHudSaved(w.player.saved);
              setHudScore(w.player.score);
              spawnParticles(hospX, hospY, 'confetti', 16);
              soundEngine.playHealSuccess();
              soundEngine.speak('Merci !');
              showShortToast('Patient conduit à l’hôpital (+140).', true);
            }
            w.ambulance.active = false;
            w.ambulance.state = 'idle';
          }
        }
      }

      // 15 équipes IA
      w.aiMedics.forEach((ai) => {
        if (!ai.alive) return;
        if (ai.careAnimTimer > 0) {
          ai.careAnimTimer -= 1;
          if (ai.careAnimTimer <= 0) ai.careAnimKind = null;
        }
        const distAiSafe = Math.hypot(ai.x - safeZone.x, ai.y - safeZone.y);
        if (distAiSafe > safeZone.radius) {
          ai.hp -= 5 * dt;
          if (ai.hp <= 0) {
            ai.alive = false;
            return;
          }
        }

        if (distAiSafe > safeZone.radius * 0.85) {
          const ang = Math.atan2(safeZone.y - ai.y, safeZone.x - ai.x);
          ai.angle = ang;
          const pos = resolveEntityCollisions(
            ai.x + Math.cos(ang) * 165 * dt,
            ai.y + Math.sin(ang) * 165 * dt,
            PLAYER_RADIUS,
            w.map,
          );
          ai.x = pos.x;
          ai.y = pos.y;
          ai.walkPhase += dt * 13;
        } else {
          let target = w.patients.find((p) => p.id === ai.targetPatientId && !p.healed);
          if (!target) {
            const unhealed = w.patients.filter(
              (p) => !p.healed && Math.hypot(p.x - safeZone.x, p.y - safeZone.y) < safeZone.radius,
            );
            if (unhealed.length > 0) {
              target = unhealed[Math.floor(Math.random() * unhealed.length)];
              ai.targetPatientId = target.id;
            }
          }

          if (target) {
            const dx = target.x - ai.x;
            const dy = target.y - ai.y;
            const d = Math.hypot(dx, dy);
            if (d > 48) {
              ai.angle = Math.atan2(dy, dx);
              const pos = resolveEntityCollisions(
                ai.x + (dx / d) * 150 * dt,
                ai.y + (dy / d) * 150 * dt,
                PLAYER_RADIUS,
                w.map,
              );
              ai.x = pos.x;
              ai.y = pos.y;
              ai.walkPhase += dt * 13;
            } else {
              ai.careAnimKind = 'pill';
              ai.careAnimTimer = 25;
              ai.healProgress += dt;
              if (ai.healProgress >= 2.5) {
                ai.healProgress = 0;
                target.healed = true;
                target.collapsed = false;
                target.departing = true;
                target.healedAnimTimer = 75;
                ai.patientsSaved += 1;
                ai.score += 100;
                ai.targetPatientId = null;
              }
            }
          }
        }
      });

      // Particules & textes flottants
      for (let i = w.particles.length - 1; i >= 0; i--) {
        const pt = w.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.06;
        pt.life -= 1;
        if (pt.life <= 0) w.particles.splice(i, 1);
      }

      for (let i = w.floatingTexts.length - 1; i >= 0; i--) {
        const ft = w.floatingTexts[i];
        ft.y -= 0.7;
        ft.life -= 1;
        if (ft.life <= 0) w.floatingTexts.splice(i, 1);
      }

      // Détection proximité
      let nearPat: PatientEntity | null = null;
      let nearPatDist = 88;
      for (const p of w.patients) {
        if (p.healed) continue;
        const d = Math.hypot(p.x - w.player.x, p.y - w.player.y);
        if (d < nearPatDist) {
          nearPatDist = d;
          nearPat = p;
        }
      }

      let nearLoot: GroundLoot | null = null;
      let nearLootDist = 56;
      if (w.inventory.every((s) => s !== null)) {
        for (const l of w.loot) {
          const d = Math.hypot(l.x - w.player.x, l.y - w.player.y);
          if (d < nearLootDist) {
            nearLootDist = d;
            nearLoot = l;
          }
        }
      }

      const ctx = canvas.getContext('2d');
      const renderState = {
        map: w.map,
        player: {
          x: w.player.x,
          y: w.player.y,
          angle: w.player.angle,
          hp: w.player.hp,
          shield: w.player.shield,
          activeItem: w.inventory[w.activeSlot],
          walkPhase: w.player.walkPhase,
          isMoving: w.player.isMoving,
          isRunning: w.player.isRunning,
          crouchFactor: w.player.crouchTimer > 0 ? Math.sin((w.player.crouchTimer / 0.35) * Math.PI) : 0,
          careAnimKind: w.player.careAnimKind,
          careAnimProgress:
            w.player.careAnimTimer > 0 ? 1 - w.player.careAnimTimer / w.player.careAnimMax : 0,
          avatar: avatarRef.current,
        },
        camera: w.camera,
        loot: w.loot,
        patients: w.patients,
        aiMedics: w.aiMedics,
        villagers: w.villagers,
        tutor: w.tutor,
        ambulance: w.ambulance,
        particles: w.particles,
        floatingTexts: w.floatingTexts,
        safeZone,
        nearestPatientId: nearPat?.id || null,
        nearestLootId: nearLoot?.id || null,
        timeNowMs: now,
      };

      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        renderSurvivCanvas(ctx, cw, ch, renderState);
        ctx.restore();
      }

      const mini = minimapRef.current;
      if (mini) {
        const mCtx = mini.getContext('2d');
        if (mCtx) renderMinimap(mCtx, mini.width, renderState);
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.12) {
        hudSyncAccum = 0;
        setHudTimeLeft(Math.max(0, Math.ceil(MATCH_DURATION_SEC - w.elapsedSec)));
        setHudHp(Math.ceil(w.player.hp));
        setHudShield(Math.ceil(w.player.shield));
        setInRedZone(outside);
        setNearPatientHint(nearPat);
        setNearLootSwapHint(nearLoot);
        setHudAliveTeams(1 + w.aiMedics.filter((a) => a.alive).length);
      }

      if (w.player.hp <= 0) {
        finishMatch('dead');
        return;
      }
      if (w.elapsedSec >= MATCH_DURATION_SEC) {
        finishMatch('timer');
        return;
      }
      if (w.patients.every((p) => p.healed)) {
        finishMatch('all_saved');
        return;
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('wheel', handleWheel);
      keysRef.current.clear();
    };
  }, [
    phase,
    finishMatch,
    handlePrimaryAction,
    handleSelectSlot,
    handleWashHands,
    handleCarryOrHelp,
    handleCallAmbulance,
    showShortToast,
  ]);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    mouseWorldAngleRef.current = Math.atan2(dy, dx);
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      pointerId: e.pointerId,
    };
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current || joyOriginRef.current.pointerId !== e.pointerId) return;
    const maxR = 42;
    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 2 ? Math.sin(ang) * clamped : 0;
    setJoyKnob({ x: kx, y: ky });
    joyVecRef.current = { x: kx / maxR, y: ky / maxR };
  };

  const handleJoyPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current?.pointerId === e.pointerId) {
      joyOriginRef.current = null;
      joyVecRef.current = { x: 0, y: 0 };
      setJoyKnob({ x: 0, y: 0 });
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ÉCRAN D'ACCUEIL SURVIE 2D + CHOIX AVATAR SANS TEXTE
  if (phase === 'TITLE') {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5 space-y-5">
        <section className="rounded-2xl border-4 border-slate-900 bg-[#68A951] p-5 sm:p-7 text-slate-900 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2 max-w-lg">
              <div className="inline-flex items-center gap-2 text-xs font-bold bg-slate-900 text-white px-3 py-1 rounded-lg">
                <Cross className="h-3.5 w-3.5 text-teal-400" />
                <span>SURVIE SANTÉ · 2D</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Soigne avant la zone rouge.
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startNewMatch}
                data-help-target="play"
                className="min-h-[54px] rounded-xl border-3 border-slate-900 bg-amber-400 px-7 text-base font-extrabold text-slate-900 hover:bg-amber-300 transition-transform active:scale-95 flex items-center gap-2"
              >
                <Play className="h-5 w-5 fill-slate-900" />
                <span>Jouer (4 min)</span>
              </button>

              <button
                type="button"
                onClick={onOpenClassicCases}
                data-help-target="cases"
                className="min-h-[54px] rounded-xl border-3 border-slate-900 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 flex items-center gap-2"
              >
                <Stethoscope className="h-4 w-4 text-teal-700" />
                <span>Cas cliniques</span>
              </button>

              <button
                type="button"
                onClick={onOpenGuide}
                data-help-target="guide"
                aria-label="Ouvrir le guide"
                className="min-h-[54px] rounded-xl border-3 border-slate-900 bg-white px-4 text-sm font-extrabold text-slate-900 hover:bg-slate-100 flex items-center gap-1.5"
              >
                <HelpCircle className="h-5 w-5 text-teal-700" />
                <span>?</span>
              </button>
            </div>
          </div>

          {/* Sélecteur d'avatar photoréaliste (aucun texte) */}
          <AvatarPicker value={avatar} onChange={handleAvatarChange} />

          {/* Aperçu photoréaliste des lieux réels du terrain */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            {(['officine', 'consultation', 'marche'] as const).map((envKey) => {
              const env = MEDIA_CATALOG.environments[envKey];
              return (
                <div
                  key={envKey}
                  className="relative h-20 sm:h-24 overflow-hidden rounded-xl border-2 border-slate-900 bg-slate-900"
                >
                  <img
                    src={env.posterImage}
                    alt={env.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent px-2.5 py-1 flex items-center justify-between text-[11px] font-bold text-white">
                    <span>{env.label}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-900 font-mono tabular-nums">
            <span>Top 1 : {bestStats.top1Count}</span>
            <span>·</span>
            <span>Record : {bestStats.bestScore} pts</span>
            <span>·</span>
            <span>Sauvés : {bestStats.bestSaved}</span>
          </div>
        </section>

        {/* Objets & Commandes */}
        <section className="rounded-xl border-2 border-slate-900 bg-white p-4 space-y-3">
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {(Object.keys(ITEM_CATALOG) as SurvivItemType[]).map((itemKey) => {
              const meta = ITEM_CATALOG[itemKey];
              return (
                <div
                  key={itemKey}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-center flex flex-col items-center"
                >
                  <SurvivItemIcon type={itemKey} className="h-5 w-5" />
                  <span className="mt-1 text-[11px] font-bold text-slate-800">{meta.shortName}</span>
                </div>
              );
            })}
          </div>
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>PC : ZQSD · Shift courir · H laver mains · C porter · R ambulance · 1-4</span>
            <span>Mobile : Joystick · Boutons icônes · 4 cases</span>
          </div>
        </section>
      </div>
    );
  }

  const activeItemType = inventory[activeSlot];

  return (
    <div
      className={`fixed inset-0 z-40 overflow-hidden select-none touch-none bg-[#68A951] ${
        screenShake ? 'animate-screen-shake' : ''
      }`}
    >
      {inRedZone && (
        <div className="pointer-events-none fixed inset-0 z-10 border-[12px] border-red-600/55" />
      )}

      <canvas
        ref={canvasRef}
        onMouseMove={handleCanvasMouseMove}
        onClick={handlePrimaryAction}
        className="block h-full w-full cursor-crosshair"
      />

      {/* Minimap coin haut-gauche */}
      <div className="fixed top-3 left-3 z-20 rounded-xl border-3 border-slate-900 bg-slate-900/90 p-1 shadow-md">
        <canvas
          ref={minimapRef}
          width={116}
          height={116}
          className="block h-[96px] w-[96px] sm:h-[116px] sm:w-[116px] rounded-lg"
        />
      </div>

      {/* HUD haut-droite */}
      <div className="fixed top-3 right-3 z-20 flex items-center gap-2">
        <div className="rounded-xl border-2 border-slate-900 bg-white/95 px-3 py-1.5 flex items-center gap-3 text-xs font-extrabold text-slate-900 font-mono tabular-nums">
          <span className={`inline-flex items-center gap-1 ${hudTimeLeft <= 30 ? 'text-red-600' : ''}`}>
            <Timer className="h-4 w-4 text-slate-700" />
            {formatTimer(hudTimeLeft)}
          </span>
          <span className="inline-flex items-center gap-1 text-sky-800">
            <Users className="h-4 w-4" />
            {hudAliveTeams}
          </span>
          <span className="inline-flex items-center gap-1 text-teal-800">
            <HeartHandshake className="h-4 w-4" />
            {hudSaved}
          </span>
          <span className="hidden sm:inline text-amber-700">{hudScore}</span>
        </div>

        <button
          type="button"
          onClick={() => setShowTouchControls((v) => !v)}
          aria-label="Tactile"
          className={`h-10 w-10 rounded-xl border-2 border-slate-900 flex items-center justify-center ${
            showTouchControls ? 'bg-teal-700 text-white' : 'bg-white/95 text-slate-800'
          }`}
        >
          <Gamepad2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label="Son"
          className="h-10 w-10 rounded-xl border-2 border-slate-900 bg-white/95 text-slate-800 flex items-center justify-center"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4 text-teal-700" /> : <VolumeX className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenGuide}
          data-help-target="guide"
          aria-label="Guide et aide"
          className="h-10 w-10 rounded-xl border-2 border-slate-900 bg-white/95 text-teal-800 font-extrabold flex items-center justify-center"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.stopSurvivMusic();
            setPhase('TITLE');
          }}
          aria-label="Quitter"
          className="h-10 w-10 rounded-xl border-2 border-slate-900 bg-white/95 text-red-700 flex items-center justify-center"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      {/* Vignette photoréaliste d'action réelle (clip WebM / photo fixe) */}
      {(liveActionClip || nearPatientHint) && (
        <div className="pointer-events-none fixed top-28 sm:top-34 left-3 z-20 w-36 sm:w-44 shadow-lg">
          <PhotorealisticActorClip
            actionKey={
              liveActionClip
                ? liveActionClip.actionKey
                : nearPatientHint?.healed
                  ? 'healed_smile'
                  : nearPatientHint?.posture === 'toux'
                    ? 'complaint_cough'
                    : nearPatientHint?.posture === 'deshydrate'
                      ? 'complaint_stagger'
                      : 'complaint_fever'
            }
            characterKey={liveActionClip?.characterKey}
            stillOnly={lowPowerStillMode}
            captionOverride={liveActionClip?.caption}
            className="h-24 sm:h-28"
          />
        </div>
      )}

      {helpMode && (
        <div className="pointer-events-none fixed top-14 right-3 z-20 rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
          Mode Aide actif
        </div>
      )}

      {/* Court toast (max 10 mots) */}
      {shortBanner && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-30 rounded-xl border-2 border-slate-900 px-4 py-2 text-xs sm:text-sm font-extrabold whitespace-nowrap shadow-md ${
            shortBanner.ok ? 'bg-teal-700 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {shortBanner.text}
        </div>
      )}

      {/* Mini-diagnostic en 2 gestes */}
      {activeDiagPatient && phase === 'PLAYING' && (
        <PatientDiagOverlay
          patient={activeDiagPatient}
          onVitalsChecked={(pid) => {
            const w = worldRef.current;
            if (!w) return;
            const target = w.patients.find((p) => p.id === pid);
            if (target) {
              target.vitalsChecked = true;
              triggerPlayerAnim('vitals', 35);
              target.careAnimKind = 'vitals';
              target.careAnimTimer = 35;
            }
          }}
          onDiagnosed={(pid) => {
            const w = worldRef.current;
            if (!w) return;
            const target = w.patients.find((p) => p.id === pid);
            if (target) {
              target.diagnosed = true;
              const req = getRequiredItemForPatient(target);
              showShortToast(`Donne : ${ITEM_CATALOG[req].shortName}.`, true);
            }
            setActiveDiagPatient(null);
          }}
          onWrongStep={(pid) => {
            const w = worldRef.current;
            if (!w) return;
            const target = w.patients.find((p) => p.id === pid);
            if (target) target.flinchTimer = 24;
            w.player.errors += 1;
            const dmg = w.player.shield > 0 ? 8 : 16;
            w.player.hp = Math.max(0, w.player.hp - dmg);
            setHudHp(Math.ceil(w.player.hp));
            triggerScreenShake();
            showShortToast('Erreur ! -16 vie.', false);
          }}
          onClose={() => setActiveDiagPatient(null)}
        />
      )}

      {/* Boutons d'actions de soin rapides (Laver mains, Porter patient, Ambulance) */}
      <div className="fixed bottom-28 right-4 sm:right-6 z-20 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleWashHands}
          aria-label="Laver mains"
          className={`h-12 w-12 rounded-xl border-2 border-slate-900 shadow-md flex items-center justify-center transition-transform active:scale-90 ${
            handsWashed ? 'bg-sky-500 text-white' : 'bg-white text-sky-700'
          }`}
        >
          <Droplets className="h-5 w-5" />
        </button>

        {(nearPatientHint || carryingId) && (
          <button
            type="button"
            onClick={handleCarryOrHelp}
            aria-label="Porter patient"
            className={`h-12 w-12 rounded-xl border-2 border-slate-900 shadow-md flex items-center justify-center transition-transform active:scale-90 ${
              carryingId ? 'bg-amber-400 text-slate-900' : 'bg-white text-teal-800'
            }`}
          >
            <HandHeart className="h-5 w-5" />
          </button>
        )}

        {nearPatientHint && (
          <button
            type="button"
            onClick={handleCallAmbulance}
            aria-label="Appeler ambulance"
            className="h-12 w-12 rounded-xl border-2 border-slate-900 bg-white text-red-600 shadow-md flex items-center justify-center transition-transform active:scale-90"
          >
            <Ambulance className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Jauges en bas + 4 cases d'objets au centre */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 bg-slate-900/85 px-3 py-1.5 rounded-xl border-2 border-slate-900">
          <div className="flex items-center gap-1.5">
            <Heart className="h-4 w-4 text-red-500 fill-red-500 shrink-0" />
            <div className="h-2.5 w-28 sm:w-36 rounded-full bg-slate-700 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  hudHp > 50 ? 'bg-emerald-500' : hudHp > 25 ? 'bg-amber-400' : 'bg-red-500'
                }`}
                style={{ width: `${hudHp}%` }}
              />
            </div>
            <span className="font-mono text-[11px] font-bold text-white tabular-nums w-7">
              {hudHp}
            </span>
          </div>

          {hudShield > 0 && (
            <div className="flex items-center gap-1 pl-2 border-l border-slate-700">
              <Shield className="h-3.5 w-3.5 text-sky-400" />
              <span className="font-mono text-[11px] font-bold text-sky-300 tabular-nums">
                {hudShield}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2" data-help-target="slots">
          {inventory.map((itemType, idx) => {
            const isSelected = activeSlot === idx;
            const isShaking = shakingSlot === idx;
            const meta = itemType ? ITEM_CATALOG[itemType] : null;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectSlot(idx)}
                className={`relative h-14 w-14 sm:h-16 sm:w-16 rounded-xl border-3 flex flex-col items-center justify-center transition-transform ${
                  isSelected
                    ? 'border-amber-400 bg-white -translate-y-1 shadow-lg'
                    : 'border-slate-900 bg-white/90 hover:bg-white'
                } ${isShaking ? 'animate-slot-shake border-red-600 bg-red-50' : ''}`}
              >
                <span className="absolute top-0.5 left-1.5 font-mono text-[10px] font-extrabold text-slate-500">
                  {idx + 1}
                </span>
                {itemType && meta ? (
                  <>
                    <SurvivItemIcon type={itemType} className="h-6 w-6 sm:h-7 sm:w-7" />
                    <span className="text-[9px] font-extrabold text-slate-800 leading-none mt-0.5">
                      {meta.shortName}
                    </span>
                  </>
                ) : (
                  <span className="h-2 w-2 rounded-full bg-slate-200" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contrôles tactiles Mobile */}
      {showTouchControls && (
        <>
          <div
            onPointerDown={handleJoyPointerDown}
            onPointerMove={handleJoyPointerMove}
            onPointerUp={handleJoyPointerEnd}
            onPointerCancel={handleJoyPointerEnd}
            className="fixed bottom-24 left-4 z-20 h-28 w-28 rounded-full border-3 border-slate-900/50 bg-white/25 backdrop-blur-xs flex items-center justify-center touch-none"
          >
            <div
              className="h-12 w-12 rounded-full border-3 border-slate-900 bg-white/90 shadow-md"
              style={{
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              }}
            />
          </div>

          <button
            type="button"
            onClick={handlePrimaryAction}
            aria-label="Action"
            className={`fixed bottom-44 right-4 z-20 h-16 w-16 rounded-full border-4 border-slate-900 shadow-lg flex items-center justify-center transition-transform active:scale-90 ${
              nearPatientHint
                ? 'bg-amber-400 text-slate-900'
                : nearLootSwapHint
                  ? 'bg-sky-400 text-slate-900'
                  : 'bg-teal-700 text-white'
            }`}
          >
            {nearLootSwapHint ? (
              <SurvivItemIcon type={nearLootSwapHint.type} className="h-7 w-7" />
            ) : activeItemType === 'gants' ? (
              <Shield className="h-7 w-7" />
            ) : (
              <Stethoscope className="h-7 w-7" />
            )}
          </button>
        </>
      )}

      {phase === 'RESULT' && matchResult && (
        <SurvivResultsScreen
          result={matchResult}
          onReplay={startNewMatch}
          onOpenClassicCases={() => {
            soundEngine.stopSurvivMusic();
            onOpenClassicCases();
          }}
        />
      )}
    </div>
  );
};
