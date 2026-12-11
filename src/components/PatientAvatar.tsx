import React, { useState } from 'react';
import { UserRound } from 'lucide-react';
import type { AvatarType } from '../types/clinical';
import { MEDIA_CATALOG } from '../utils/mediaRegistry';

interface PatientAvatarProps {
  avatarType: AvatarType;
  prenom: string;
  size?: 'sm' | 'md' | 'lg';
}

const PHOTO_MAP: Record<AvatarType, string> = {
  enfant_mere: MEDIA_CATALOG.characters.patient_enfant_mere.posterImage,
  enfant_seul: MEDIA_CATALOG.characters.patient_enfant_mere.posterImage,
  femme_adulte: MEDIA_CATALOG.characters.patient_femme.posterImage,
  femme_enceinte: MEDIA_CATALOG.characters.patient_femme_enceinte.posterImage,
  homme_adulte: MEDIA_CATALOG.characters.patient_homme.posterImage,
  aine: MEDIA_CATALOG.characters.patient_aine.posterImage,
};

export const PatientAvatar: React.FC<PatientAvatarProps> = ({
  avatarType,
  prenom,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const photoSrc = PHOTO_MAP[avatarType];

  const sizeClasses =
    size === 'sm'
      ? 'w-14 h-14'
      : size === 'lg'
        ? 'w-24 h-24 sm:w-28 sm:h-28'
        : 'w-20 h-20';

  if (photoSrc && !imgFailed) {
    return (
      <div
        className={`${sizeClasses} shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100`}
      >
        <img
          src={photoSrc}
          alt={`Photo de ${prenom}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center`}
      aria-label={prenom}
    >
      <UserRound className="h-7 w-7 text-slate-500" />
    </div>
  );
};
