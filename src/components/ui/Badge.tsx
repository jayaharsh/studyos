import React from 'react';
import { Icon } from './Icon';

type BadgeTone = 'neutral' | 'brand' | 'ok' | 'warn' | 'danger' | 'soft';
type BadgeSize = 'xs' | 'sm' | 'md';

interface BadgeProps {
  children?: React.ReactNode;
  tone?: BadgeTone;
  size?: BadgeSize;
  icon?: string;
  className?: string;
}

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-white/[0.05] text-ink2 border-white/[0.06]',
  brand:   'bg-brandSoft text-brand border-brand/30',
  ok:      'bg-ok/[0.12] text-[#5ed1a6] border-ok/25',
  warn:    'bg-warn/[0.12] text-[#e1b85a] border-warn/30',
  danger:  'bg-danger/[0.12] text-[#e57163] border-danger/30',
  soft:    'bg-white/[0.03] text-ink3 border-transparent',
};

const SIZES: Record<BadgeSize, string> = {
  xs: 'text-[10.5px] px-1.5 py-0.5 gap-1',
  sm: 'text-[11px] px-2 py-0.5 gap-1.5',
  md: 'text-[12px] px-2.5 py-1 gap-1.5',
};

export function Badge({ children, tone = 'neutral', size = 'sm', icon, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium tracking-tighter2 ${TONES[tone]} ${SIZES[size]} ${className}`}
    >
      {icon ? <Icon name={icon} size={11} /> : null}
      {children}
    </span>
  );
}
