import React from 'react';
import {
  Bandage,
  Droplets,
  Hand,
  Pill,
  Shield,
  Syringe,
  Thermometer,
} from 'lucide-react';
import type { SurvivItemType } from '../../types/surviv';

interface SurvivItemIconProps {
  type: SurvivItemType;
  className?: string;
}

export const SurvivItemIcon: React.FC<SurvivItemIconProps> = ({ type, className = 'h-6 w-6' }) => {
  switch (type) {
    case 'thermometre':
      return <Thermometer className={`${className} text-red-600`} />;
    case 'gants':
      return <Hand className={`${className} text-sky-600`} />;
    case 'sro':
      return <Droplets className={`${className} text-sky-500`} />;
    case 'bandage':
      return <Bandage className={`${className} text-rose-600`} />;
    case 'asaq':
      return <Pill className={`${className} text-amber-600`} />;
    case 'seringue':
      return <Syringe className={`${className} text-teal-700`} />;
    case 'moustiquaire':
      return <Shield className={`${className} text-indigo-600`} />;
  }
};
