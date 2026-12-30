import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'

export default function ToastContainer() {
  const { toasts, dismissToast } = useHelpdesk()

  if (!toasts.length) return null

  return (
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[320px] max-w-[calc(100vw-2.5rem)] flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#F95738]" />
          ) : toast.tone === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-[#22D3EE]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          )

        return (
          <div
            key={toast.id}
            className="rx-animate-scale pointer-events-auto flex items-start gap-2.5 rounded-xl border border-white/[0.12] bg-[#10161F]/95 px-3.5 py-3 text-[12.5px] text-slate-100 shadow-2xl shadow-black/70 backdrop-blur-md"
          >
            <span className="mt-0.5">{icon}</span>
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-500 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
