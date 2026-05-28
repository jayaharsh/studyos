import { SUBJECT_PALETTE } from '../../data/mockData';

interface SubjectDotProps {
  subject: string;
  size?: number;
}

export function SubjectDot({ subject, size = 8 }: SubjectDotProps) {
  const c = (SUBJECT_PALETTE[subject] ?? { dot: '#7F77DD' }).dot;
  return (
    <span
      className="inline-block rounded-full"
      style={{ width: size, height: size, background: c, boxShadow: `0 0 0 3px ${c}22` }}
    />
  );
}
