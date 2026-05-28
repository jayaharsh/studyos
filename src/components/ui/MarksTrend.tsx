interface TrendItem {
  label: string;
  pct: number;
}

interface MarksTrendProps {
  data: TrendItem[];
  height?: number;
  color?: string;
}

export function MarksTrend({ data, height = 88, color = '#7F77DD' }: MarksTrendProps) {
  return (
    <div className="flex items-end gap-2 px-1" style={{ height }}>
      {data.map((d, i) => {
        const h = Math.max(4, (d.pct / 100) * (height - 22));
        const tone =
          d.pct >= 80 ? '#1D9E75' : d.pct >= 65 ? color : d.pct >= 50 ? '#C9922A' : '#C0392B';
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
            <span className="text-[10px] text-ink3 ring-num tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
              {d.pct}%
            </span>
            <div
              className="w-full rounded-md transition-colors"
              style={{ height: h, background: `${tone}cc`, boxShadow: `0 0 0 1px ${tone}33 inset` }}
            />
            <span className="text-[10px] text-ink4 tracking-tighter2 whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
