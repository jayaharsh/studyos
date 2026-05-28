import React from 'react';
import { Icon } from './Icon';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: string;
  iconRight?: string;
  className?: string;
}

export function Input({ className = '', icon, iconRight, ...rest }: InputProps) {
  return (
    <div className="relative w-full">
      {icon ? (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink4">
          <Icon name={icon} size={14} />
        </span>
      ) : null}
      <input
        className={`w-full h-10 bg-elev border border-border rounded-lg text-[13.5px] text-ink placeholder:text-ink4 ${icon ? 'pl-9' : 'pl-3.5'} ${iconRight ? 'pr-9' : 'pr-3.5'} focus:border-brand/60 hover:border-borderStrong transition-colors outline-none ${className}`}
        {...rest}
      />
      {iconRight ? (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink4">
          <Icon name={iconRight} size={14} />
        </span>
      ) : null}
    </div>
  );
}
