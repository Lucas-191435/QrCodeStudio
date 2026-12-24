export type ToastKind = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  kind: ToastKind
  message: string
}

/** Quanto tempo cada aviso fica na tela. Erros ficam mais, para dar tempo de ler. */
const DURATION_MS: Record<ToastKind, number> = { success: 3500, info: 3500, error: 6000 }
/** Mais que isso, os mais antigos saem. */
const MAX_VISIBLE = 3

let nextId = 0

/**
 * Avisos curtos de feedback (toasts). O estado fica em `useState`, que é por requisição no
 * servidor e compartilhado no navegador; os avisos só são criados no navegador.
 * Quem mostra é o AppToasts, no layout.
 */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  function dismiss(id: number): void {
    toasts.value = toasts.value.filter(toast => toast.id !== id)
  }

  function show(kind: ToastKind, message: string, duration = DURATION_MS[kind]): void {
    if (import.meta.server) return
    const id = ++nextId
    toasts.value = [...toasts.value, { id, kind, message }].slice(-MAX_VISIBLE)
    setTimeout(() => dismiss(id), duration)
  }

  return {
    toasts: readonly(toasts),
    dismiss,
    success: (message: string) => show('success', message),
    error: (message: string) => show('error', message),
    /** `duration` em ms, para avisos mais longos que o comum. */
    info: (message: string, duration?: number) => show('info', message, duration)
  }
}
