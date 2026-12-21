import { CheckCircle2, Info, RotateCcw, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  message: string;
  variant?: 'success' | 'info' | 'warning';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const Icon =
    toast.variant === 'warning'
      ? AlertCircle
      : toast.variant === 'info'
        ? Info
        : CheckCircle2;

  const iconColor =
    toast.variant === 'warning'
      ? 'text-amber-500'
      : toast.variant === 'info'
        ? 'text-sky-500'
        : 'text-emerald-500';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 animate-toast-in px-4 w-full max-w-md pointer-events-none"
    >
      <div className="pointer-events-auto flex items-center gap-3 rounded-xl bg-[#18181B] dark:bg-[#F4F4F5] text-white dark:text-[#18181B] px-4 py-3 shadow-xl border border-white/10 dark:border-black/10">
        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
        <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB8B47] dark:text-[#EA5512] hover:underline whitespace-nowrap shrink-0 px-2 py-1 rounded-md hover:bg-white/10 dark:hover:bg-black/5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar notificação"
          className="text-white/60 dark:text-black/50 hover:text-white dark:hover:text-black p-1 rounded-md transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
