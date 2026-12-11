import type {
  AvatarGender,
  AvatarHairStyle,
  AvatarOutfit,
  CareActionKind,
  EmotionBubbleKind,
  PatientDemographic,
  PatientPosture,
  SurvivItemType,
} from '../../types/surviv';
import { getPortraitForDemographic, MEDIA_CATALOG } from '../../utils/mediaRegistry';

const OUTLINE = '#1E293B';

const photoCache = new Map<string, HTMLImageElement>();

function getCachedPhoto(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = photoCache.get(src);
  if (!img) {
    img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = src;
    photoCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export interface TopDownPersonDrawOptions {
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  isMoving: boolean;
  isRunning?: boolean;
  crouchFactor?: number;
  skinTone: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  clothColor: string;
  secondaryColor?: string;
  outfit?: AvatarOutfit;
  gender?: AvatarGender;
  demographic?: PatientDemographic;
  posture?: PatientPosture;
  heldItem?: SurvivItemType | null;
  careAnimKind?: CareActionKind | null;
  careAnimProgress?: number;
  flinchTimer?: number;
  collapsed?: boolean;
  healed?: boolean;
  healedBounce?: number;
  waveSmile?: boolean;
  pointAngle?: number | null;
  isTutor?: boolean;
  hasGloves?: boolean;
  bubble?: EmotionBubbleKind | null;
  timeMs: number;
}

export function drawItemInHand(
  ctx: CanvasRenderingContext2D,
  type: SurvivItemType,
  x: number,
  y: number,
  scale = 1,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'thermometre') {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-3, -10, 6, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(0, 6, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-1.3, -5, 2.6, 9);
  } else if (type === 'gants') {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-6.5, -4, 13, 12, 4);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'sro') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-7.5, -8.5, 15, 17, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.quadraticCurveTo(4.5, 1, 0, 5.5);
    ctx.quadraticCurveTo(-4.5, 1, 0, -4.5);
    ctx.fill();
  } else if (type === 'bandage') {
    ctx.rotate(-Math.PI / 6);
    ctx.fillStyle = '#FFE4E6';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-9, -4.5, 18, 9, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-3, -3.5, 6, 7);
  } else if (type === 'asaq') {
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(-8.5, -6.5, 17, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(-3.2, 0, 2.3, 0, Math.PI * 2);
    ctx.arc(3.2, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'seringue') {
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#CCFBF1';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-7.5, -3.2, 12, 6.4, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(-4.5, -1.8, 5.5, 3.6);
  } else if (type === 'moustiquaire') {
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(9, 7);
    ctx.lineTo(-9, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawEmotionBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: EmotionBubbleKind,
  timeMs: number,
) {
  const floatY = y + Math.sin(timeMs / 250) * 2;
  ctx.save();
  ctx.translate(x, floatY);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (kind === 'smile') {
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.arc(-4, -2.5, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -2.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (kind === 'grimace') {
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(-2, -2);
    ctx.moveTo(5, -4);
    ctx.lineTo(2, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, 4);
    ctx.lineTo(-2, 2);
    ctx.lineTo(1, 5);
    ctx.lineTo(5, 3);
    ctx.stroke();
  } else if (kind === 'drop') {
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.quadraticCurveTo(5.5, 0, 0, 7);
    ctx.quadraticCurveTo(-5.5, 0, 0, -7);
    ctx.fill();
  } else if (kind === 'thermometer') {
    drawItemInHand(ctx, 'thermometre', 0, 0, 0.68);
  } else if (kind === 'exclamation') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-1.8, -7, 3.6, 8);
    ctx.beginPath();
    ctx.arc(0, 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'heart') {
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.moveTo(0, 5.5);
    ctx.bezierCurveTo(-7, 0.5, -7, -6, 0, -2.5);
    ctx.bezierCurveTo(7, -6, 7, 0.5, 0, 5.5);
    ctx.fill();
  }

  ctx.restore();
}

function resolvePhotoUrl(opts: TopDownPersonDrawOptions): string {
  if (opts.isTutor) return MEDIA_CATALOG.characters.tutor.posterImage;
  if (opts.demographic) return getPortraitForDemographic(opts.demographic);
  if (opts.outfit) {
    if (opts.outfit === 'tenue_verte' && opts.gender === 'femme') {
      return MEDIA_CATALOG.characters.tutor.posterImage;
    }
    if (opts.gender === 'homme') return MEDIA_CATALOG.characters.player_homme.posterImage;
    return MEDIA_CATALOG.characters.player_femme.posterImage;
  }
  return MEDIA_CATALOG.characters.patient_homme.posterImage;
}

/**
 * Rendu photoréaliste des personnes (photos réelles d'acteurs détourées en médaillon net),
 * avec animation fluide (marche, course, accroupissement, frisson, soin, direction).
 */
export function drawTopDownPerson(ctx: CanvasRenderingContext2D, opts: TopDownPersonDrawOptions) {
  const isChild = opts.demographic === 'enfant';
  const scale = isChild ? 0.84 : 1.0;

  let jitterX = 0;
  let jitterY = 0;
  if (!opts.healed && !opts.collapsed) {
    if (opts.posture === 'fievre') {
      jitterX = Math.sin(opts.timeMs / 35) * 1.8;
      jitterY = Math.cos(opts.timeMs / 40) * 1.2;
    } else if (opts.posture === 'deshydrate') {
      jitterX = Math.sin(opts.timeMs / 240) * 2.5;
    } else if (opts.posture === 'toux' && Math.sin(opts.timeMs / 480) > 0.7) {
      jitterY = -2;
    }
  }
  if (opts.flinchTimer && opts.flinchTimer > 0) {
    jitterX += Math.sin(opts.flinchTimer * 2.1) * 4;
  }

  const walkBob = opts.isMoving ? Math.abs(Math.sin(opts.walkPhase)) * (opts.isRunning ? 4 : 2.5) : 0;
  const crouchScale = 1 - (opts.crouchFactor || 0) * 0.16;
  const bounceY = (opts.healedBounce || 0) + walkBob;
  const radius = 23;

  ctx.save();
  ctx.translate(opts.x + jitterX, opts.y + jitterY - bounceY);
  ctx.scale(scale * crouchScale, scale * crouchScale);

  // Ombre réaliste au sol
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(2, 16 + bounceY, opts.collapsed ? 24 : 19, opts.collapsed ? 11 : 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flèche discrète de direction du regard (pour soignants / tuteur)
  if (opts.outfit || opts.pointAngle !== undefined) {
    const dirAngle = opts.pointAngle ?? opts.angle;
    ctx.save();
    ctx.rotate(dirAngle);
    ctx.fillStyle = opts.isTutor ? '#F59E0B' : opts.secondaryColor || '#0F766E';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(radius + 10, 0);
    ctx.lineTo(radius + 1, -6);
    ctx.lineTo(radius + 1, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Portrait photoréaliste dans un médaillon net
  const photoUrl = resolvePhotoUrl(opts);
  const img = getCachedPhoto(photoUrl);

  ctx.save();
  if (opts.collapsed) {
    ctx.rotate(0.45);
    ctx.scale(1.05, 0.72);
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (img) {
    ctx.drawImage(img, -radius, -radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = opts.skinTone;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  // Anneau de tenue / statut
  ctx.strokeStyle = opts.healed
    ? '#16A34A'
    : opts.isTutor
      ? '#F59E0B'
      : opts.secondaryColor || OUTLINE;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (opts.collapsed) {
    ctx.ellipse(0, 0, radius * 1.05, radius * 0.72, 0.45, 0, Math.PI * 2);
  } else {
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
  }
  ctx.stroke();

  // Objet tenu visible en main à côté du portrait
  if (opts.heldItem) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(radius - 1, 13, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawItemInHand(ctx, opts.heldItem, radius - 1, 13, 0.7);
  }

  // Gants bleus visibles si bouclier actif
  if (opts.hasGloves) {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-radius + 2, 13, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Effets visuels de soin (mousse, verre d'eau, brassard)
  if (opts.careAnimKind === 'handwash') {
    for (let i = 0; i < 4; i++) {
      const a = opts.timeMs / 180 + i * 1.5;
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 18, Math.sin(a) * 16 - 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (opts.careAnimKind === 'pill' || opts.careAnimKind === 'ors_drink') {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -26, 9, 11, 2);
    ctx.fill();
    ctx.stroke();
  }

  if (opts.bubble) {
    drawEmotionBubble(ctx, 0, -34, opts.bubble, opts.timeMs);
  }

  ctx.restore();
}
