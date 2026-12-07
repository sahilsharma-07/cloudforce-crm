import React from 'react';
import { CheckCircle2, Info, AlertCircle, X, ArrowRight } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useCrm();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-full max-w-lg px-4 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const bgStyles =
          toast.type === 'success'
            ? 'bg-[#2E844A] text-white'
            : toast.type === 'error'
            ? 'bg-[#BA0517] text-white'
            : 'bg-[#032D60] text-white';

        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
            ? AlertCircle
            : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-md shadow-lg border border-black/10 ${bgStyles}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-white/90 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    dismissToast(toast.id);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2 text-white hover:text-white/85"
                >
                  {toast.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 text-white/80 hover:text-white rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
