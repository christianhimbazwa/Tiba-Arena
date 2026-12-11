import type {
  AiMedic,
  AmbulanceEntity,
  AvatarConfig,
  Building,
  CareActionKind,
  EmotionBubbleKind,
  FloatingParticle,
  FloatingText,
  GroundLoot,
  PatientEntity,
  SurvivItemType,
  TutorEntity,
  VillagerEntity,
} from '../../types/surviv';
import {
  getBuildingDoorRect,
  isInsideBuilding,
  ITEM_CATALOG,
  PATIENT_RADIUS,
  WORLD_SIZE,
  type WorldMapData,
} from './survivEngine';
import { drawItemInHand, drawTopDownPerson } from './characterRenderer';

export interface RenderState {
  map: WorldMapData;
  player: {
    x: number;
    y: number;
    angle: number;
    hp: number;
    shield: number;
    activeItem: SurvivItemType | null;
    walkPhase: number;
    isMoving: boolean;
    isRunning: boolean;
    crouchFactor: number;
    careAnimKind: CareActionKind | null;
    careAnimProgress: number;
    avatar: AvatarConfig;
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
  safeZone: { x: number; y: number; radius: number };
  nearestPatientId: string | null;
  nearestLootId: string | null;
  timeNowMs: number;
}

const OUTLINE = '#1E293B';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function getOutfitColors(outfit: AvatarConfig['outfit']): { coat: string; accent: string } {
  if (outfit === 'tenue_verte') return { coat: '#10B981', accent: '#065F46' };
  if (outfit === 'pharmacien') return { coat: '#E0F2FE', accent: '#0284C7' };
  return { coat: '#FFFFFF', accent: '#0F766E' };
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: Building, playerInside: boolean) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  if (b.isRound) {
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2 + 6, b.y + b.h / 2 + 8, b.w / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawRoundedRect(ctx, b.x + 6, b.y + 8, b.w, b.h, 10);
    ctx.fill();
  }

  ctx.fillStyle = b.floorColor;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  if (b.isRound) {
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
  }

  if (b.kind === 'hopital') {
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(b.x + 28 + i * 140, b.y + 26, 62, 34);
      ctx.strokeRect(b.x + 28 + i * 140, b.y + 26, 62, 34);
    }
  } else if (b.kind === 'pharmacie' || b.kind === 'marche') {
    ctx.fillStyle = '#D97706';
    ctx.fillRect(b.x + 26, b.y + 26, b.w - 52, 24);
  }

  // Poste de lavage des mains devant hôpital et dispensaire
  if (b.kind === 'hopital' || b.kind === 'dispensaire') {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x + 32, b.y + b.h - 24, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const door = getBuildingDoorRect(b);
  ctx.fillStyle = b.floorColor;
  ctx.fillRect(door.x, door.y, door.w, door.h);

  if (b.kind !== 'marche') {
    ctx.globalAlpha = playerInside ? 0.08 : 0.96;
    ctx.fillStyle = b.roofColor;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    if (b.isRound) {
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#92400E';
      ctx.fill();
    } else {
      drawRoundedRect(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 10);
      ctx.fill();
      ctx.stroke();

      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      if (b.kind === 'hopital' || b.kind === 'dispensaire' || b.kind === 'tente') {
        ctx.fillStyle = b.kind === 'hopital' ? '#DC2626' : '#0EA5E9';
        ctx.fillRect(cx - 16, cy - 5, 32, 10);
        ctx.fillRect(cx - 5, cy - 16, 10, 32);
      } else if (b.kind === 'pharmacie') {
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(cx - 14, cy - 4.5, 28, 9);
        ctx.fillRect(cx - 4.5, cy - 14, 9, 28);
      } else if (b.kind === 'ambulance') {
        ctx.fillStyle = '#2563EB';
        ctx.fillRect(b.x + 24, cy - 14, 14, 28);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(cx - 8, cy - 12, 18, 24);
      }
    }

    if (!playerInside) {
      ctx.fillStyle = OUTLINE;
      ctx.font = '700 13px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h - 16);
    }
  }
  ctx.restore();
}

function getPatientBubble(p: PatientEntity): EmotionBubbleKind {
  if (p.healed) return p.healedAnimTimer > 0 ? 'heart' : 'smile';
  if (p.collapsed) return 'exclamation';
  if (p.type === 'paludisme') return 'thermometer';
  if (p.type === 'deshydratation') return 'drop';
  return p.isUrgent ? 'exclamation' : 'grimace';
}

function drawAmbulanceVehicle(
  ctx: CanvasRenderingContext2D,
  amb: AmbulanceEntity,
  timeMs: number,
) {
  if (!amb.active) return;
  ctx.save();
  ctx.translate(amb.x, amb.y);
  ctx.rotate(amb.angle);

  // Ombre
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-42, -22, 88, 48, 10);
  ctx.fill();

  // Carrosserie
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-44, -24, 88, 48, 10);
  ctx.fill();
  ctx.stroke();

  // Pare-brise
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(20, -18, 14, 36);

  // Croix rouge sur le toit
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-14, -4, 20, 8);
  ctx.fillRect(-8, -10, 8, 20);

  // Gyrophare clignotant
  const flash = Math.floor(timeMs / 150) % 2 === 0;
  ctx.fillStyle = flash ? '#2563EB' : '#EF4444';
  ctx.beginPath();
  ctx.arc(14, 0, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderSurvivCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState,
) {
  ctx.clearRect(0, 0, width, height);

  const camLeft = state.camera.x - width / 2;
  const camTop = state.camera.y - height / 2;

  ctx.save();
  ctx.translate(-camLeft, -camTop);

  // 1. Herbe verte texturée
  ctx.fillStyle = '#68A951';
  ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  const tile = 140;
  const startCol = Math.max(0, Math.floor(camLeft / tile));
  const endCol = Math.min(Math.ceil(WORLD_SIZE / tile), Math.ceil((camLeft + width) / tile));
  const startRow = Math.max(0, Math.floor(camTop / tile));
  const endRow = Math.min(Math.ceil(WORLD_SIZE / tile), Math.ceil((camTop + height) / tile));

  ctx.fillStyle = '#5B9B44';
  for (let r = startRow; r < endRow; r++) {
    for (let c = startCol; c < endCol; c++) {
      if ((r + c) % 2 === 0) {
        ctx.fillRect(c * tile + 14, r * tile + 22, 16, 6);
        ctx.fillRect(c * tile + 76, r * tile + 86, 12, 5);
      } else {
        ctx.fillRect(c * tile + 42, r * tile + 54, 14, 6);
      }
    }
  }

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);

  // 2. Chemins en terre battue
  state.map.roads.forEach((road) => {
    ctx.fillStyle = '#C7A675';
    ctx.fillRect(road.x - 6, road.y - 6, road.w + 12, road.h + 12);
    ctx.fillStyle = '#DFC394';
    ctx.fillRect(road.x, road.y, road.w, road.h);
  });

  // 3. Intérieurs de bâtiments où se trouve le joueur
  state.map.buildings.forEach((b) => {
    if (isInsideBuilding(state.player.x, state.player.y, b)) {
      drawBuilding(ctx, b, true);
    }
  });

  // 4. Objets brillants au sol
  state.loot.forEach((item) => {
    const pulse = 1 + Math.sin(state.timeNowMs / 220 + item.bobOffset) * 0.14;
    const meta = ITEM_CATALOG[item.type];
    const isNear = state.nearestLootId === item.id;

    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.fillStyle = item.rare ? 'rgba(245, 158, 11, 0.34)' : 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.arc(0, 0, (isNear ? 24 : 20) * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = meta.bgColor;
    ctx.strokeStyle = isNear ? '#0F766E' : OUTLINE;
    ctx.lineWidth = isNear ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawItemInHand(ctx, item.type, 0, 0, 0.85);
    ctx.restore();
  });

  // 5. Habitants qui circulent
  state.villagers.forEach((v) => {
    drawTopDownPerson(ctx, {
      x: v.x,
      y: v.y,
      angle: v.angle,
      walkPhase: v.walkPhase,
      isMoving: true,
      skinTone: v.skinTone,
      hairStyle: v.hairStyle,
      hairColor: v.hairColor,
      clothColor: v.clothColor,
      demographic: v.demographic,
      bubble: v.bubble,
      timeMs: state.timeNowMs,
    });
  });

  // 6. Patients variés (tous dessinés en 3/4 avec posture et bulle d'émotion)
  state.patients.forEach((p) => {
    const isNearest = state.nearestPatientId === p.id && !p.healed;
    if (isNearest) {
      ctx.save();
      ctx.strokeStyle = '#0F766E';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, PATIENT_RADIUS + 12 + Math.sin(state.timeNowMs / 180) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const bounce = p.healed && p.healedAnimTimer > 0 ? Math.abs(Math.sin(state.timeNowMs / 95)) * 7 : 0;

    drawTopDownPerson(ctx, {
      x: p.x,
      y: p.y,
      angle: p.angle,
      walkPhase: p.walkPhase,
      isMoving: !p.collapsed && (p.departing || !p.healed),
      skinTone: p.skinTone,
      hairStyle: p.hairStyle,
      hairColor: p.hairColor,
      clothColor: p.healed ? '#22C55E' : p.clothColor,
      demographic: p.demographic,
      posture: p.posture,
      collapsed: p.collapsed,
      healed: p.healed,
      healedBounce: bounce,
      waveSmile: p.healed && p.healedAnimTimer > 0,
      flinchTimer: p.flinchTimer,
      careAnimKind: p.careAnimKind,
      careAnimProgress: p.careAnimTimer > 0 ? 1 - p.careAnimTimer / 45 : 0,
      bubble: getPatientBubble(p),
      timeMs: state.timeNowMs,
    });

    // Moustiquaire installée au-dessus du patient protégé
    if (p.hasMosquitoNet) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -2, 26, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  });

  // 7. 15 équipes de soignants (alliés et concurrents)
  state.aiMedics.forEach((ai) => {
    if (!ai.alive) return;
    const outfitColors = getOutfitColors(ai.outfit);
    drawTopDownPerson(ctx, {
      x: ai.x,
      y: ai.y,
      angle: ai.angle,
      walkPhase: ai.walkPhase,
      isMoving: ai.careAnimTimer <= 0,
      isRunning: true,
      skinTone: ai.skinTone,
      hairStyle: ai.hairStyle,
      hairColor: '#1E293B',
      clothColor: outfitColors.coat,
      secondaryColor: ai.color,
      outfit: ai.outfit,
      gender: ai.gender,
      careAnimKind: ai.careAnimKind,
      careAnimProgress: ai.careAnimTimer > 0 ? 1 - ai.careAnimTimer / 45 : 0,
      bubble: ai.isAlly ? 'heart' : null,
      timeMs: state.timeNowMs,
    });
  });

  // 8. Tuteur expérimenté (apparaît à côté du joueur, encourage et montre du doigt le bon objet)
  if (state.tutor.active) {
    drawTopDownPerson(ctx, {
      x: state.tutor.x,
      y: state.tutor.y,
      angle: state.tutor.angle,
      walkPhase: state.tutor.walkPhase,
      isMoving: true,
      skinTone: '#8D5524',
      hairStyle: 'tresses',
      hairColor: '#1E293B',
      clothColor: '#FFFFFF',
      secondaryColor: '#D97706',
      outfit: 'blouse_blanche',
      pointAngle: state.tutor.pointAngle,
      isTutor: true,
      bubble: 'smile',
      timeMs: state.timeNowMs,
    });
  }

  // 9. Joueur personnalisé (blouse blanche / verte / pharmacien, marche, course, se baisse, tient objet)
  const playerOutfit = getOutfitColors(state.player.avatar.outfit);
  drawTopDownPerson(ctx, {
    x: state.player.x,
    y: state.player.y,
    angle: state.player.angle,
    walkPhase: state.player.walkPhase,
    isMoving: state.player.isMoving,
    isRunning: state.player.isRunning,
    crouchFactor: state.player.crouchFactor,
    skinTone: state.player.avatar.skinTone,
    hairStyle: state.player.avatar.hairStyle,
    hairColor: state.player.avatar.hairColor,
    clothColor: playerOutfit.coat,
    secondaryColor: playerOutfit.accent,
    outfit: state.player.avatar.outfit,
    gender: state.player.avatar.gender,
    heldItem: state.player.activeItem,
    careAnimKind: state.player.careAnimKind,
    careAnimProgress: state.player.careAnimProgress,
    hasGloves: state.player.shield > 0,
    timeMs: state.timeNowMs,
  });

  // 10. Ambulance mobile appelée sur la route
  drawAmbulanceVehicle(ctx, state.ambulance, state.timeNowMs);

  // 11. Toits des bâtiments non ouverts + arbres
  state.map.buildings.forEach((b) => {
    if (!isInsideBuilding(state.player.x, state.player.y, b)) {
      drawBuilding(ctx, b, false);
    }
  });

  state.map.trees.forEach((t) => {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.arc(t.x + 5, t.y + 7, t.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2F6F31';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3E8E3E';
    ctx.beginPath();
    ctx.arc(t.x - 6, t.y - 6, t.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 12. Particules (confettis, gouttes d'eau, coeurs) & textes courts
  state.particles.forEach((pt) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'confetti') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.life * 0.2);
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.65);
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  state.floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life / 25);
    ctx.font = '800 16px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  // 13. Zone rouge brumeuse qui se rétrécit
  ctx.save();
  ctx.beginPath();
  ctx.rect(-1000, -1000, WORLD_SIZE + 2000, WORLD_SIZE + 2000);
  ctx.arc(state.safeZone.x, state.safeZone.y, Math.max(20, state.safeZone.radius), 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
  ctx.fill('evenodd');

  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(state.safeZone.x, state.safeZone.y, Math.max(20, state.safeZone.radius), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.restore();
}

export function renderMinimap(ctx: CanvasRenderingContext2D, size: number, state: RenderState) {
  ctx.clearRect(0, 0, size, size);
  const scale = size / WORLD_SIZE;

  ctx.fillStyle = '#539040';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#D6B88A';
  state.map.roads.forEach((r) => {
    ctx.fillRect(r.x * scale, r.y * scale, r.w * scale, r.h * scale);
  });

  state.map.buildings.forEach((b) => {
    ctx.fillStyle = b.kind === 'hopital' ? '#FFFFFF' : '#E2E8F0';
    ctx.fillRect(b.x * scale, b.y * scale, Math.max(4, b.w * scale), Math.max(4, b.h * scale));
  });

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.arc(
    state.safeZone.x * scale,
    state.safeZone.y * scale,
    Math.max(3, state.safeZone.radius * scale),
    0,
    Math.PI * 2,
    true,
  );
  ctx.fillStyle = 'rgba(220, 38, 38, 0.42)';
  ctx.fill('evenodd');

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(
    state.safeZone.x * scale,
    state.safeZone.y * scale,
    Math.max(3, state.safeZone.radius * scale),
    0,
    Math.PI * 2,
  );
  ctx.stroke();
  ctx.restore();

  state.patients.forEach((p) => {
    if (p.healed) return;
    ctx.fillStyle = p.collapsed ? '#EF4444' : p.color;
    ctx.beginPath();
    ctx.arc(p.x * scale, p.y * scale, 2.3, 0, Math.PI * 2);
    ctx.fill();
  });

  state.aiMedics.forEach((ai) => {
    if (!ai.alive) return;
    ctx.fillStyle = ai.isAlly ? '#14B8A6' : '#94A3B8';
    ctx.beginPath();
    ctx.arc(ai.x * scale, ai.y * scale, 1.8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(state.player.x * scale, state.player.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
