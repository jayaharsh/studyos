import React from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  className?: string;
}

export function Textarea({ className = '', ...rest }: TextareaProps) {
  return (
    <textarea
      className={`w-full bg-elev border border-border rounded-lg text-[13.5px] text-ink placeholder:text-ink4 p-3 focus:border-brand/60 hover:border-borderStrong transition-colors resize-none outline-none ${className}`}
      {...rest}
    />
  );
}
