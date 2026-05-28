import React from 'react';

interface CardProps {
  children?: React.ReactNode;
  className?: string;
  padded?: boolean;
  hover?: boolean;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  [key: string]: unknown;
}

export function Card({ children, className = '', padded = true, hover = false, ...rest }: CardProps) {
  return (
    <div
      className={`bg-surface border border-border rounded-xl ${padded ? 'p-5' : ''} ${hover ? 'card-hover cursor-pointer' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
