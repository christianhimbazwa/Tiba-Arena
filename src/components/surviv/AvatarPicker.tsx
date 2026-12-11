import React from 'react';
import { BriefcaseMedical, Stethoscope, User, UserCheck } from 'lucide-react';
import type {
  AvatarConfig,
  AvatarGender,
  AvatarHairStyle,
  AvatarOutfit,
} from '../../types/surviv';
import { MEDIA_CATALOG } from '../../utils/mediaRegistry';

interface AvatarPickerProps {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
}

const SKIN_TONES = ['#5C3820', '#8D5524', '#B97A57', '#D8A273', '#F1C27D'];
const HAIR_STYLES: AvatarHairStyle[] = ['courte', 'afro', 'tresses', 'foulard', 'ondules'];
const OUTFITS: { id: AvatarOutfit; coat: string; accent: string }[] = [
  { id: 'blouse_blanche', coat: '#FFFFFF', accent: '#0F766E' },
  { id: 'tenue_verte', coat: '#10B981', accent: '#065F46' },
  { id: 'pharmacien', coat: '#E0F2FE', accent: '#0284C7' },
];

function getActorPhotoForAvatar(avatar: AvatarConfig): string {
  if (avatar.outfit === 'tenue_verte' && avatar.gender === 'femme') {
    return MEDIA_CATALOG.characters.tutor.posterImage;
  }
  if (avatar.gender === 'femme') {
    return MEDIA_CATALOG.characters.player_femme.posterImage;
  }
  if (avatar.outfit === 'blouse_blanche') {
    return MEDIA_CATALOG.characters.patient_homme.posterImage;
  }
  return MEDIA_CATALOG.characters.player_homme.posterImage;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({ value, onChange }) => {
  const actorPhoto = getActorPhotoForAvatar(value);
  const currentOutfit = OUTFITS.find((o) => o.id === value.outfit) || OUTFITS[0];

  const handleGender = (gender: AvatarGender) => {
    const defaultHair: AvatarHairStyle =
      gender === 'femme' && value.hairStyle === 'courte' ? 'tresses' : value.hairStyle;
    onChange({ ...value, gender, hairStyle: defaultHair });
  };

  return (
    <div className="rounded-2xl border-2 border-slate-900 bg-white p-4 flex flex-col sm:flex-row items-center gap-5">
      {/* Aperçu photo réaliste du soignant */}
      <div
        className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-3 bg-slate-100"
        style={{ borderColor: currentOutfit.accent }}
      >
        <img
          src={actorPhoto}
          alt="Profil soignant"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top"
        />
        <span
          className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-white shadow-xs"
          style={{ backgroundColor: value.skinTone }}
        />
      </div>

      {/* Boutons d'icônes uniquement (zéro texte) */}
      <div className="flex-1 space-y-2.5 w-full">
        <div className="flex flex-wrap items-center gap-2">
          {(['femme', 'homme'] as AvatarGender[]).map((g) => (
            <button
              key={g}
              type="button"
              aria-label={g}
              onClick={() => handleGender(g)}
              className={`h-11 w-11 rounded-xl border-2 flex items-center justify-center transition-transform active:scale-95 ${
                value.gender === g
                  ? 'border-slate-900 bg-amber-300'
                  : 'border-slate-200 bg-slate-50 hover:border-slate-400'
              }`}
            >
              {g === 'femme' ? (
                <UserCheck className="h-5 w-5 text-slate-900" />
              ) : (
                <User className="h-5 w-5 text-slate-900" />
              )}
            </button>
          ))}

          <div className="h-6 w-px bg-slate-200 mx-0.5" />

          {SKIN_TONES.map((tone, idx) => (
            <button
              key={tone}
              type="button"
              aria-label={`Teinte ${idx + 1}`}
              onClick={() => onChange({ ...value, skinTone: tone })}
              className={`h-9 w-9 rounded-full border-3 transition-transform active:scale-90 ${
                value.skinTone === tone ? 'border-slate-900 scale-110' : 'border-white shadow-xs'
              }`}
              style={{ backgroundColor: tone }}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {HAIR_STYLES.map((style, idx) => (
            <button
              key={style}
              type="button"
              aria-label={style}
              onClick={() => onChange({ ...value, hairStyle: style })}
              className={`h-11 w-11 rounded-xl border-2 flex items-center justify-center transition-transform active:scale-95 ${
                value.hairStyle === style
                  ? 'border-slate-900 bg-teal-50'
                  : 'border-slate-200 bg-white hover:border-slate-400'
              }`}
            >
              <span className="font-mono text-xs font-extrabold text-slate-800">{idx + 1}</span>
            </button>
          ))}

          <div className="h-6 w-px bg-slate-200 mx-0.5" />

          {OUTFITS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-label={o.id}
              onClick={() => onChange({ ...value, outfit: o.id })}
              className={`h-11 w-11 rounded-xl border-2 flex items-center justify-center transition-transform active:scale-95 ${
                value.outfit === o.id
                  ? 'border-slate-900 bg-amber-300'
                  : 'border-slate-200 bg-white hover:border-slate-400'
              }`}
            >
              {o.id === 'blouse_blanche' ? (
                <Stethoscope className="h-5 w-5 text-teal-800" />
              ) : o.id === 'tenue_verte' ? (
                <BriefcaseMedical className="h-5 w-5 text-emerald-700" />
              ) : (
                <UserCheck className="h-5 w-5 text-sky-700" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
