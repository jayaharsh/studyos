import React from 'react';

interface SectionTitleProps {
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function SectionTitle({ children, action, className = '' }: SectionTitleProps) {
  return (
    <div className={`flex items-end justify-between mb-4 ${className}`}>
      <h3 className="text-[14px] font-semibold tracking-tighter2 text-ink">{children}</h3>
      {action}
    </div>
  );
}
