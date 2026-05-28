import React from 'react';
import { Icon } from './Icon';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  children?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  as?: React.ElementType;
  icon?: string;
  iconRight?: string;
  full?: boolean;
  className?: string;
  onClick?: React.MouseEventHandler;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  [key: string]: unknown;
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12.5px] gap-1.5 rounded-md',
  md: 'h-9 px-3.5 text-[13px] gap-2 rounded-md',
  lg: 'h-11 px-5 text-[14px] gap-2 rounded-lg',
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white hover:brightness-110 active:brightness-95 shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_8px_24px_-12px_rgba(127,119,221,0.65)]',
  secondary:
    'bg-elev text-ink border border-border hover:bg-elev2 hover:border-borderStrong',
  ghost: 'text-ink2 hover:text-ink hover:bg-white/[0.04]',
  outline: 'border border-border text-ink hover:border-borderStrong hover:bg-white/[0.03]',
  danger: 'bg-danger/90 text-white hover:bg-danger',
  success: 'bg-ok/90 text-white hover:bg-ok',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  as: Tag = 'button',
  icon,
  iconRight,
  full,
  className = '',
  ...rest
}: ButtonProps) {
  const iconSize = size === 'lg' ? 16 : 14;
  return (
    <Tag
      className={`inline-flex items-center justify-center font-medium tracking-tighter2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${SIZES[size]} ${VARIANTS[variant]} ${full ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {icon ? <Icon name={icon} size={iconSize} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={iconSize} /> : null}
    </Tag>
  );
}
