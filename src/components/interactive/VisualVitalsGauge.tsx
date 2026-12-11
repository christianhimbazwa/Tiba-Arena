import React from 'react';
import { Hand, Heart } from 'lucide-react';

interface ThermometerGaugeProps {
  temperatureText?: string;
}

export const ThermometerGauge: React.FC<ThermometerGaugeProps> = ({ temperatureText }) => {
  if (!temperatureText) return null;
  const parsed = parseFloat(temperatureText.replace(',', '.').replace(/[^0-9.]/g, ''));
  const temp = Number.isNaN(parsed) ? 37 : parsed;
  const isFever = temp >= 38.0;
  const isWarm = temp >= 37.5 && temp < 38.0;
  const fillPct = Math.min(100, Math.max(20, ((temp - 35) / 6) * 100));

  const fillColor = isFever ? '#DC2626' : isWarm ? '#D97706' : '#0F766E';

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2">
      <svg viewBox="0 0 28 48" className="h-9 w-5 shrink-0" aria-hidden="true">
        <rect x="10" y="3" width="8" height="30" rx="4" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="14" cy="37" r="8" fill={fillColor} />
        <rect
          x="11.5"
          y={31 - (fillPct / 100) * 24}
          width="5"
          height={(fillPct / 100) * 24 + 4}
          rx="2.5"
          fill={fillColor}
        />
      </svg>
      <div>
        <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
          {temperatureText}
        </div>
        <div
          className={`text-[11px] font-semibold ${
            isFever ? 'text-red-700' : isWarm ? 'text-amber-700' : 'text-teal-800'
          }`}
        >
          {isFever ? 'Fièvre' : isWarm ? 'Subfébrile' : 'Normale'}
        </div>
      </div>
    </div>
  );
};

interface MoodFaceProps {
  emotion: string;
  safety: number;
}

export const PatientMoodFace: React.FC<MoodFaceProps> = ({ emotion, safety }) => {
  const isDistress = safety <= 45 || emotion === 'presse';
  const isWorried = emotion === 'inquiet' || emotion === 'mefiant';
  const isHappy = emotion === 'rassure' || (emotion === 'cooperatif' && safety >= 80);

  const bg = isDistress ? '#FEE2E2' : isWorried ? '#FEF3C7' : '#CCFBF1';
  const stroke = isDistress ? '#B91C1C' : isWorried ? '#B45309' : '#0F766E';

  return (
    <div className="inline-flex items-center gap-2" title={emotion}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill={bg} stroke={stroke} strokeWidth="2" />
        {/* Yeux */}
        {isDistress ? (
          <>
            <path d="M11 14 L16 17 L11 19" stroke={stroke} strokeWidth="2" strokeLinecap="round" fill="none" />
            <path d="M29 14 L24 17 L29 19" stroke={stroke} strokeWidth="2" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <>
            <circle cx="14" cy="16" r="2.2" fill={stroke} />
            <circle cx="26" cy="16" r="2.2" fill={stroke} />
          </>
        )}
        {/* Bouche expressive */}
        {isHappy ? (
          <path d="M13 24 Q20 31 27 24" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        ) : isDistress ? (
          <path d="M13 28 Q16.5 23 20 26 Q23.5 29 27 24" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M14 27 Q20 23 26 27" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        )}
        {/* Goutte de sueur si fièvre/stress */}
        {isDistress && (
          <path d="M31 10 C31 10 34 14 32 16 C30 17 29 14 31 10Z" fill="#0284C7" />
        )}
      </svg>
    </div>
  );
};

interface LifeHeartGaugeProps {
  safety: number;
  label: string;
  stateLabel: string;
}

export const LifeHeartGauge: React.FC<LifeHeartGaugeProps> = ({
  safety,
  label,
  stateLabel,
}) => {
  const isDanger = safety <= 40;
  const isWarn = safety > 40 && safety < 80;
  const barColor = isDanger ? 'bg-red-600' : isWarn ? 'bg-amber-500' : 'bg-teal-600';
  const textColor = isDanger ? 'text-red-700' : isWarn ? 'text-amber-700' : 'text-teal-800';

  return (
    <div className="flex items-center gap-2.5 min-w-[190px]">
      <Heart
        className={`h-5 w-5 shrink-0 ${textColor} ${isDanger ? 'fill-red-600' : 'fill-current'}`}
      />
      <div className="flex-1">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-slate-700">{label}</span>
          <span className={`font-mono tabular-nums ${textColor}`}>
            {safety}% · {stateLabel}
          </span>
        </div>
        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full transition-all duration-300 ${barColor}`}
            style={{ width: `${safety}%` }}
          />
        </div>
      </div>
    </div>
  );
};

interface TutorialHandProps {
  stepLabel: string;
}

export const TutorialHandPointer: React.FC<TutorialHandProps> = ({ stepLabel }) => {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white animate-bounce">
      <Hand className="h-3.5 w-3.5" />
      <span>{stepLabel}</span>
    </div>
  );
};
