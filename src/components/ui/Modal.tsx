import React, { useEffect } from 'react';
import { Icon } from './Icon';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  title?: string;
  footer?: React.ReactNode;
  width?: string;
}

export function Modal({ open, onClose, children, title, footer, width = 'max-w-lg' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm fade-up" />
      <div
        className={`relative w-full ${width} bg-surface border border-border rounded-2xl shadow-2xl fade-up`}
        onClick={(e) => e.stopPropagation()}
      >
        {title ? (
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h3 className="text-[14px] font-semibold tracking-tighter2">{title}</h3>
            <button onClick={onClose} className="text-ink4 hover:text-ink">
              <Icon name="x" size={16} />
            </button>
          </div>
        ) : null}
        <div className="p-5">{children}</div>
        {footer ? (
          <div className="px-5 py-4 border-t border-border flex items-center justify-end gap-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
