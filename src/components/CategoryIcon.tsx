import React from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  Car,
  Fuel,
  Gamepad2,
  Gift,
  HeartPulse,
  Laptop,
  Package,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { getCategoryDef } from '../data/defaults';
import type { TransactionType } from '../types/finance';

export const CategoryIcon: React.FC<{
  category: string;
  type?: TransactionType;
  size?: 'sm' | 'md';
}> = ({ category, type, size = 'md' }) => {
  const def = getCategoryDef(category);
  const color = type === 'transfer' ? '#0ea5e9' : def.color;

  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const boxClass = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-10 h-10 rounded-xl';

  const renderGlyph = () => {
    if (type === 'transfer') return <ArrowLeftRight className={iconClass} />;
    switch (category) {
      case 'Makan & Minum':
        return <Utensils className={iconClass} />;
      case 'Transport & Bensin':
        return <Fuel className={iconClass} />;
      case 'Belanja Harian':
        return <ShoppingBag className={iconClass} />;
      case 'Tagihan & Kuota':
        return <Zap className={iconClass} />;
      case 'Hiburan & Game':
        return <Gamepad2 className={iconClass} />;
      case 'Kesehatan':
        return <HeartPulse className={iconClass} />;
      case 'Gaji':
        return <Briefcase className={iconClass} />;
      case 'Freelance':
        return <Laptop className={iconClass} />;
      case 'Bonus & Hadiah':
        return <Gift className={iconClass} />;
      case 'Investasi':
        return <TrendingUp className={iconClass} />;
      case 'Pemasukan Lain':
        return <Sparkles className={iconClass} />;
      case 'Kendaraan':
        return <Car className={iconClass} />;
      default:
        return <Package className={iconClass} />;
    }
  };

  return (
    <div
      className={`${boxClass} flex items-center justify-center shrink-0 transition-transform`}
      style={{
        backgroundColor: `${color}18`,
        color,
      }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </div>
  );
};
