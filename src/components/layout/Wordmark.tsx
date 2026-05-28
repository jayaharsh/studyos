interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = { sm: 'text-[14px]', md: 'text-[15px]', lg: 'text-[17px]' };

export function Wordmark({ size = 'md' }: WordmarkProps) {
  return (
    <div className="inline-flex items-center gap-2 select-none">
      <span className="relative inline-flex items-center justify-center" style={{ width: 18, height: 18 }}>
        <span className="absolute inset-0 rounded-md" style={{ background: 'linear-gradient(135deg, #7F77DD, #5b54a8)' }} />
        <span className="absolute" style={{ width: 6, height: 6, borderRadius: 999, background: '#f0ede6' }} />
      </span>
      <span className={`font-semibold tracking-tightest ${SIZES[size]}`}>
        Study<span className="text-brand">OS</span>
      </span>
    </div>
  );
}
