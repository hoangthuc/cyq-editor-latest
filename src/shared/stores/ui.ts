import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

export type DialogVariant = 'info' | 'success' | 'warning' | 'danger'
export type LoadingScope = 'fullscreen' | 'canvas'

export interface DialogOptions {
  title?: string
  variant?: DialogVariant
  confirmText?: string
  cancelText?: string
}

export interface ToastOptions {
  title?: string
  variant?: DialogVariant
  /** ms — mặc định 3000 success/info, 5000 warning/danger */
  duration?: number
}

export interface ToastItem {
  id: number
  message: string
  title?: string
  variant: DialogVariant
}

interface LoadingState {
  active: boolean
  message?: string
  scope: LoadingScope
}

interface DialogState extends DialogOptions {
  open: boolean
  message: string
  mode: 'alert' | 'confirm'
  variant: DialogVariant
  title: string
}

const DEFAULT_TOAST_DURATION: Record<DialogVariant, number> = {
  success: 3000,
  info: 3000,
  warning: 5000,
  danger: 5000,
}

export const useUiStore = defineStore('ui', () => {
  const loadingCount = ref(0)
  const toasts = ref<ToastItem[]>([])

  const loading = reactive<LoadingState>({
    active: false,
    message: undefined,
    scope: 'fullscreen',
  })

  const dialog = reactive<DialogState>({
    open: false,
    mode: 'alert',
    variant: 'info',
    title: '',
    message: '',
    confirmText: undefined,
    cancelText: undefined,
  })

  let dialogResolve: ((value: boolean) => void) | null = null
  let toastSeq = 0
  const toastTimers = new Map<number, ReturnType<typeof setTimeout>>()

  function showLoading(message?: string, scope: LoadingScope = 'fullscreen'): void {
    loadingCount.value++
    loading.active = true
    loading.message = message
    loading.scope = scope
  }

  function hideLoading(): void {
    loadingCount.value = Math.max(0, loadingCount.value - 1)
    if (loadingCount.value === 0) {
      loading.active = false
      loading.message = undefined
    }
  }

  function dismissToast(id: number): void {
    const timer = toastTimers.get(id)
    if (timer) {
      clearTimeout(timer)
      toastTimers.delete(id)
    }
    toasts.value = toasts.value.filter((item) => item.id !== id)
  }

  function scheduleToastDismiss(id: number, duration: number): void {
    const existing = toastTimers.get(id)
    if (existing) clearTimeout(existing)
    toastTimers.set(
      id,
      setTimeout(() => dismissToast(id), duration),
    )
  }

  function toast(message: string, options: ToastOptions = {}): void {
    const variant = options.variant ?? 'success'
    const duration = options.duration ?? DEFAULT_TOAST_DURATION[variant]

    const duplicate = toasts.value.find(
      (item) => item.message === message && item.variant === variant,
    )
    if (duplicate) {
      scheduleToastDismiss(duplicate.id, duration)
      return
    }

    const id = ++toastSeq
    toasts.value.push({ id, message, title: options.title, variant })
    scheduleToastDismiss(id, duration)
  }

  function closeDialog(result: boolean): void {
    dialog.open = false
    dialogResolve?.(result)
    dialogResolve = null
  }

  function alert(message: string, options: DialogOptions = {}): Promise<void> {
    return new Promise((resolve) => {
      dialogResolve = () => resolve()
      dialog.open = true
      dialog.mode = 'alert'
      dialog.message = message
      dialog.title = options.title ?? ''
      dialog.variant = options.variant ?? 'info'
      dialog.confirmText = options.confirmText
      dialog.cancelText = undefined
    })
  }

  function confirm(message: string, options: DialogOptions = {}): Promise<boolean> {
    return new Promise((resolve) => {
      dialogResolve = resolve
      dialog.open = true
      dialog.mode = 'confirm'
      dialog.message = message
      dialog.title = options.title ?? ''
      dialog.variant = options.variant ?? 'warning'
      dialog.confirmText = options.confirmText
      dialog.cancelText = options.cancelText
    })
  }

  return {
    loading,
    toasts,
    dialog,
    showLoading,
    hideLoading,
    toast,
    dismissToast,
    closeDialog,
    alert,
    confirm,
  }
})
