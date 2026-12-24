<script setup lang="ts">
/**
 * Tour: explica as partes da tela em passos, sem mudar nada nela. Abre ao montar.
 *
 * O <dialog> nativo prende o foco, deixa a página inerte e fecha com Esc. Ele ocupa a tela, transparente;
 * dentro dele ficam o anel em volta do alvo (a sombra dele escurece o resto) e o balão com o texto.
 */
const emit = defineEmits<{ close: [] }>()

const id = useId()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const balloon = useTemplateRef<HTMLElement>('balloon')
const nextButton = useTemplateRef<HTMLButtonElement>('nextButton')

const index = ref(0)
const step = computed(() => TOUR_STEPS[index.value]!)
const isLast = computed(() => index.value === TOUR_STEPS.length - 1)

const ring = ref<Box>({ left: 0, top: 0, right: 0, bottom: 0 })
const place = ref({ left: 0, top: 0 })
/** Desliza de um passo para o outro, mas acompanha a rolagem sem atraso. */
const animated = ref(false)

/** Para onde a rolagem volta ao fechar. */
let startY = 0

/** A área do passo atual, ou null se o alvo saiu da tela. */
function measureTarget(): Box | null {
  const elements = document.querySelectorAll(`[data-tour="${step.value.target}"]`)
  return targetArea(Array.from(elements, element => element.getBoundingClientRect()))
}

function measureScreen(): { balloon: Size, viewport: Size } {
  return {
    balloon: { width: balloon.value?.offsetWidth ?? 0, height: balloon.value?.offsetHeight ?? 0 },
    // Sem a barra de rolagem.
    viewport: { width: document.documentElement.clientWidth, height: window.innerHeight }
  }
}

function moveTo(area: Box): void {
  const screen = measureScreen()
  ring.value = area
  place.value = placeBalloon(area, screen.balloon, screen.viewport)
}

async function goTo(next: number): Promise<void> {
  // No primeiro passo não há de onde deslizar.
  animated.value = next !== index.value
  index.value = next
  // O tamanho do balão depende do texto.
  await nextTick()
  if (!dialog.value) return
  // O "Voltar" some no primeiro passo, e o foco ia junto.
  if (next === 0) nextButton.value?.focus({ preventScroll: true })

  const before = measureTarget()
  if (!before) return dialog.value.close()
  const screen = measureScreen()
  window.scrollBy({ top: scrollDelta(before, screen.balloon, screen.viewport), behavior: 'instant' })
  // Mede de novo: o Destaque é fixo na rolagem e não anda junto com a página.
  moveTo(measureTarget() ?? before)
}

/** A página rolou ou mudou de tamanho: acompanha o alvo. A rolagem do próprio `goTo` cai no "não mudou". */
function follow(): void {
  const area = measureTarget()
  if (!area) return dialog.value?.close()
  const screen = measureScreen()
  const next = placeBalloon(area, screen.balloon, screen.viewport)
  if (sameNumbers(area, ring.value) && sameNumbers(next, place.value)) return
  animated.value = false
  ring.value = area
  place.value = next
}

function sameNumbers<T extends object>(a: T, b: T): boolean {
  return (Object.keys(a) as (keyof T)[]).every(key => a[key] === b[key])
}

function onNext(): void {
  if (isLast.value) dialog.value?.close()
  else goTo(index.value + 1)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowRight' && !isLast.value) goTo(index.value + 1)
  else if (event.key === 'ArrowLeft' && index.value > 0) goTo(index.value - 1)
}

/** Esc, "×" e "Concluir" passam por aqui. A troca de página só desmonta, sem mexer na rolagem. */
function onClose(): void {
  window.scrollTo({ top: startY, behavior: 'instant' })
  emit('close')
}

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  startY = window.scrollY
  dialog.value?.showModal()
  goTo(0)
  // Na janela, e não no <dialog>: um clique no fundo tira o foco dele, e as setas continuam valendo.
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', follow, { passive: true })
  window.addEventListener('resize', follow)
  // Uma Geração que termina com o tour aberto muda a altura da página.
  resizeObserver = new ResizeObserver(follow)
  resizeObserver.observe(document.body)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', follow)
  window.removeEventListener('resize', follow)
  resizeObserver?.disconnect()
})
</script>

<template>
  <dialog
    ref="dialog"
    class="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-ink backdrop:bg-transparent"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="`${id}-text`"
    @close="onClose"
  >
    <div
      class="pointer-events-none fixed rounded-2xl shadow-spotlight"
      :class="{ 'transition-[left,top,width,height] duration-250': animated }"
      :style="{
        left: `${ring.left}px`,
        top: `${ring.top}px`,
        width: `${ring.right - ring.left}px`,
        height: `${ring.bottom - ring.top}px`
      }"
      aria-hidden="true"
    />
    <div
      ref="balloon"
      class="fixed max-h-[calc(100dvh-24px)] w-[min(340px,calc(100vw-32px))] overflow-auto rounded-card bg-surface px-5 py-4.5 shadow-raised"
      :class="{ 'transition-[left,top] duration-250': animated }"
      :style="{ left: `${place.left}px`, top: `${place.top}px` }"
    >
      <div class="flex items-center justify-between text-xs font-bold text-ink-3">
        <span>Passo {{ index + 1 }} de {{ TOUR_STEPS.length }}</span>
        <button
          class="btn-icon"
          type="button"
          aria-label="Fechar o tour"
          @click="dialog?.close()"
        >
          <AppIcon name="close" />
        </button>
      </div>
      <!-- O foco continua no "Próximo" ao trocar de passo: é esta região que anuncia o texto novo. -->
      <div
        aria-live="polite"
        aria-atomic="true"
      >
        <h2
          :id="`${id}-title`"
          class="mt-1 text-xl font-bold text-navy"
        >
          {{ step.title }}
        </h2>
        <p
          :id="`${id}-text`"
          class="mt-1.5 text-ink-2"
        >
          {{ step.text }}
        </p>
      </div>
      <div class="mt-4 flex justify-end gap-2">
        <button
          v-if="index > 0"
          class="btn btn-ghost btn-sm"
          type="button"
          @click="goTo(index - 1)"
        >
          Voltar
        </button>
        <button
          ref="nextButton"
          class="btn btn-primary btn-sm"
          type="button"
          autofocus
          @click="onNext"
        >
          {{ isLast ? 'Concluir' : 'Próximo' }}
        </button>
      </div>
    </div>
  </dialog>
</template>
