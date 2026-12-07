import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-white border border-[#DDDBDA] rounded-md shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DDDBDA] bg-[#F3F3F3]">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${tone === 'danger' ? 'text-[#BA0517]' : 'text-[#0176D3]'}`}
            />
            <h2 id="confirm-dialog-title" className="text-sm font-bold text-[#032D60]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-[#5C5C5C] hover:text-[#181818] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3]"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 text-sm text-[#3E3E3C] leading-relaxed">{description}</div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3 bg-[#F9F9FA] border-t border-[#DDDBDA]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-[#3E3E3C] bg-white border border-[#C9C7C5] rounded hover:bg-[#F3F3F3] transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-semibold text-white rounded transition-colors whitespace-nowrap ${
              tone === 'danger'
                ? 'bg-[#BA0517] hover:bg-[#8E030F]'
                : 'bg-[#0176D3] hover:bg-[#014486]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
