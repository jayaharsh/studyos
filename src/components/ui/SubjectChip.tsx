import { SUBJECT_PALETTE } from '../../data/mockData';

type ChipSize = 'xs' | 'sm' | 'md';

interface SubjectChipProps {
  subject: string;
  size?: ChipSize;
  selected?: boolean;
  onClick?: () => void;
}

const SIZES: Record<ChipSize, string> = {
  xs: 'text-[10.5px] px-1.5 py-0.5 gap-1',
  sm: 'text-[11px] px-2 py-0.5 gap-1.5',
  md: 'text-[12.5px] px-2.5 py-1 gap-2',
};

export function SubjectChip({ subject, size = 'sm', selected, onClick }: SubjectChipProps) {
  const pal = SUBJECT_PALETTE[subject] ?? { dot: '#7F77DD', soft: 'rgba(127,119,221,0.14)' };
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      {...(onClick ? { onClick, type: 'button' as const } : {})}
      className={`inline-flex items-center rounded-full border ${SIZES[size]} font-medium tracking-tighter2 transition-all ${onClick ? 'cursor-pointer' : ''} ${selected ? 'ring-1 ring-current' : ''}`}
      style={{
        background: selected ? pal.dot : pal.soft,
        color: selected ? '#fff' : pal.dot,
        borderColor: `${pal.dot}40`,
      }}
    >
      <span className="inline-block rounded-full" style={{ width: 6, height: 6, background: selected ? '#fff' : pal.dot }} />
      {subject}
    </Tag>
  );
}
