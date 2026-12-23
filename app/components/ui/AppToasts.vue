<script setup lang="ts">
import type { ToastKind } from '~/composables/useToast'
import type { IconName } from '~/utils/icon'

const { toasts, dismiss } = useToast()

const VIEW: Record<ToastKind, { icon: IconName, color: string }> = {
  success: { icon: 'check', color: 'text-toast-ok' },
  error: { icon: 'alert', color: 'text-navy-accent' },
  info: { icon: 'history', color: 'text-toast-info' }
}
</script>

<template>
  <!-- A região existe desde o início: leitores de tela só anunciam mudanças em regiões já presentes. -->
  <div
    class="pointer-events-none fixed right-[max(20px,env(safe-area-inset-right,0px))] bottom-[calc(20px+env(safe-area-inset-bottom,0px))] z-40 flex flex-col items-end gap-2 max-sm:left-4 max-sm:right-4"
    role="status"
    aria-live="polite"
  >
    <TransitionGroup
      enter-active-class="transition duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1.2)]"
      enter-from-class="translate-y-3 opacity-0"
      leave-active-class="transition duration-200"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex max-w-[min(420px,100%)] items-center gap-2.5 rounded-[14px] bg-navy py-2.5 pr-2 pl-4 text-sm font-semibold text-white shadow-raised"
      >
        <AppIcon
          :name="VIEW[toast.kind].icon"
          :class="VIEW[toast.kind].color"
        />
        <span class="flex-1">{{ toast.message }}</span>
        <button
          type="button"
          class="grid size-8 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Fechar aviso"
          @click="dismiss(toast.id)"
        >
          <AppIcon
            name="close"
            class="size-4"
          />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
