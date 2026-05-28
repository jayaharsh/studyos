interface AvatarProps {
  name: string;
  size?: number;
  color?: string;
  className?: string;
}

export function Avatar({ name, size = 32, color = '#7F77DD', className = '' }: AvatarProps) {
  const initials = (name || '')
    .split(' ')
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full font-semibold tracking-tighter2 text-white ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: `linear-gradient(135deg, ${color}, ${color}cc 60%, ${color}88)`,
      }}
    >
      {initials || '?'}
    </div>
  );
}
