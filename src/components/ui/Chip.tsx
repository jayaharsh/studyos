import React from 'react';
import { Icon } from './Icon';

type ChipSize = 'sm' | 'md' | 'lg';

interface ChipProps {
  children?: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  icon?: string;
  className?: string;
  size?: ChipSize;
}

const SIZES: Record<ChipSize, string> = {
  sm: 'h-7 px-3 text-[12px] gap-1.5',
  md: 'h-9 px-3.5 text-[13px] gap-2',
  lg: 'h-11 px-4 text-[13.5px] gap-2',
};

export function Chip({ children, selected = false, onClick, icon, className = '', size = 'md' }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center rounded-full border font-medium tracking-tighter2 transition-colors ${SIZES[size]} ${
        selected
          ? 'bg-brandSoft text-ink border-brand/45 shadow-[0_0_0_1px_rgba(127,119,221,0.25)_inset]'
          : 'bg-elev text-ink2 border-border hover:text-ink hover:border-borderStrong'
      } ${className}`}
    >
      {icon ? <Icon name={icon} size={13} /> : null}
      {children}
    </button>
  );
}
