import { Icon } from './Icon';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
}

export function Select({ value, onChange, options, className = '' }: SelectProps) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`appearance-none w-full h-10 bg-elev border border-border rounded-lg text-[13.5px] text-ink pl-3.5 pr-9 focus:border-brand/60 hover:border-borderStrong transition-colors outline-none ${className}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-elev text-ink">
            {o.label}
          </option>
        ))}
      </select>
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink4 pointer-events-none">
        <Icon name="chevron-down" size={14} />
      </span>
    </div>
  );
}
