import React, { useEffect, useState } from 'react';
import { MEDIA_CATALOG } from '../../utils/mediaRegistry';

interface PhotorealisticActorClipProps {
  actionKey: string;
  characterKey?: string;
  stillOnly?: boolean;
  captionOverride?: string;
  className?: string;
}

/**
 * Affiche un clip vidéo WebM (chargé à la demande) ou bascule automatiquement
 * vers la photo photoréaliste (si WebM absent ou en mode téléphone peu puissant).
 */
export const PhotorealisticActorClip: React.FC<PhotorealisticActorClipProps> = ({
  actionKey,
  characterKey,
  stillOnly = false,
  captionOverride,
  className = '',
}) => {
  const [videoFailed, setVideoFailed] = useState(false);

  const action = MEDIA_CATALOG.actions[actionKey] || MEDIA_CATALOG.actions.walk;
  const charEntry = characterKey ? MEDIA_CATALOG.characters[characterKey] : undefined;
  const poster = charEntry?.posterImage || action.posterImage;
  const videoSrc = action.videoWebm;
  const caption = captionOverride || action.shortLabel;

  useEffect(() => {
    setVideoFailed(false);
  }, [videoSrc]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border-2 border-slate-900 bg-slate-900 ${className}`}
    >
      {!stillOnly && !videoFailed ? (
        <video
          src={videoSrc}
          poster={poster}
          autoPlay
          muted
          playsInline
          loop={action.loop}
          preload="none"
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <img
          src={poster}
          alt={caption}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top"
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent px-3 py-2 flex items-end justify-between gap-2">
        <span className="text-xs font-bold text-white leading-tight">{caption}</span>
      </div>
    </div>
  );
};
