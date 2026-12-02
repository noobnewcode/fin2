import React from 'react';
import {
  Utensils,
  Car,
  Receipt,
  ShoppingBag,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  Home,
  MoreHorizontal,
  Briefcase,
  Gift,
  TrendingUp,
  Sparkles,
  PlusCircle,
  Banknote,
  Landmark,
  Smartphone,
  ShieldCheck,
  Laptop,
  Plane,
  Coffee,
  Music,
  Dumbbell,
  BookOpen,
  Wrench,
  CreditCard,
  PiggyBank,
  Target,
  Star,
  Zap,
  Heart,
  PawPrint,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
  Utensils,
  Car,
  Receipt,
  ShoppingBag,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  Home,
  MoreHorizontal,
  Briefcase,
  Gift,
  TrendingUp,
  Sparkles,
  PlusCircle,
  Banknote,
  Landmark,
  Smartphone,
  ShieldCheck,
  Laptop,
  Plane,
  Coffee,
  Music,
  Dumbbell,
  BookOpen,
  Wrench,
  CreditCard,
  PiggyBank,
  Target,
  Star,
  Zap,
  Heart,
  PawPrint,
  Wallet,
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export const DynamicIcon: React.FC<{
  name: string;
  size?: number;
  className?: string;
}> = ({ name, size = 18, className = '' }) => {
  const Comp = ICON_MAP[name] || Wallet;
  return <Comp size={size} className={className} />;
};
