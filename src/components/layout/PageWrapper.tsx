import React from 'react';

interface PageWrapperProps {
  children: React.ReactNode;
  max?: string;
  className?: string;
}

export function PageWrapper({ children, max = 'max-w-[1240px]', className = '' }: PageWrapperProps) {
  return (
    <main className={`${max} mx-auto px-6 py-8 ${className}`}>
      {children}
    </main>
  );
}
