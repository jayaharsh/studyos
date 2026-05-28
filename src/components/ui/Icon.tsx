import * as Icons from 'lucide-react';
import type { LucideProps } from 'lucide-react';

interface IconProps {
  name: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

function toPascalCase(kebab: string): string {
  return kebab.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
}

export function Icon({ name, size = 16, strokeWidth = 1.75, className = '' }: IconProps) {
  const key = toPascalCase(name) as keyof typeof Icons;
  const LucideIcon = Icons[key] as React.ComponentType<LucideProps> | undefined;
  if (!LucideIcon) {
    return <span className={className} style={{ width: size, height: size, display: 'inline-flex' }} />;
  }
  return <LucideIcon size={size} strokeWidth={strokeWidth} className={className} />;
}
