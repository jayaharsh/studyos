import React from 'react';

interface RingChartProps {
  value?: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  label?: React.ReactNode;
  sublabel?: string;
}

export function RingChart({
  value = 0,
  size = 64,
  stroke = 6,
  color = '#7F77DD',
  track = 'rgba(255,255,255,0.07)',
  label,
  sublabel,
}: RingChartProps) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, value)) / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={color} strokeWidth={stroke} fill="none"
          strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {label != null ? (
          <span
            className="ring-num font-semibold tracking-tightest"
            style={{ fontSize: Math.round(size * 0.26) }}
          >
            {label}
          </span>
        ) : null}
        {sublabel ? (
          <span className="text-[10px] text-ink3 uppercase tracking-wider mt-0.5">{sublabel}</span>
        ) : null}
      </div>
    </div>
  );
}
