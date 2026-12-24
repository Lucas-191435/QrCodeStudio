<script setup lang="ts">
const route = useRoute()
const error = useError()

/** O Tour explica a página principal. A Página do link e a de erro usam este layout, mas não têm o que ele aponta. */
const canTour = computed(() => route.path === '/' && !error.value)
const touring = ref(false)
// Saiu da página com o Tour aberto (o "Voltar" do navegador): não reabre sozinho na volta.
watch(canTour, (can) => {
  if (!can) touring.value = false
})

const tourButton = useTemplateRef<HTMLButtonElement>('tourButton')

function onTourClose(): void {
  touring.value = false
  tourButton.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <AppIconSprite />
    <a
      class="absolute -top-12 left-3 z-50 rounded-full bg-white px-3.5 py-2 font-bold text-navy focus:top-3"
      href="#conteudo"
    >Ir para o conteúdo</a>

    <header class="sticky top-0 z-30 bg-navy text-white">
      <div class="page-x flex h-16 items-center">
        <NuxtLink
          to="/"
          class="flex items-center gap-2.5 text-white no-underline"
          aria-label="QR Code Studio, início"
        >
          <span
            class="grid size-8.5 shrink-0 place-items-center rounded-[10px] bg-brand"
            aria-hidden="true"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
            >
              <g
                fill="none"
                stroke="#fff"
                stroke-width="2.2"
              >
                <rect
                  x="2"
                  y="2"
                  width="6"
                  height="6"
                  rx="1.2"
                />
                <rect
                  x="12"
                  y="2"
                  width="6"
                  height="6"
                  rx="1.2"
                />
                <rect
                  x="2"
                  y="12"
                  width="6"
                  height="6"
                  rx="1.2"
                />
              </g>
              <rect
                x="12.5"
                y="12.5"
                width="2.4"
                height="2.4"
                fill="#fff"
              />
              <rect
                x="15.6"
                y="15.6"
                width="2.4"
                height="2.4"
                fill="#fff"
              />
            </svg>
          </span>
          <span>
            <b class="block text-xl leading-none font-bold tracking-[-0.01em]">QR Code Studio</b>
            <small class="mt-0.75 block text-2xs font-semibold tracking-[0.14em] text-navy-accent uppercase max-sm:hidden">gerador de QR Codes</small>
          </span>
        </NuxtLink>
        <button
          v-if="canTour"
          ref="tourButton"
          class="ml-auto inline-flex h-9 shrink-0 items-center gap-1.75 rounded-full border border-white/28 px-3.5 text-sm font-semibold whitespace-nowrap hover:bg-white/10"
          type="button"
          aria-haspopup="dialog"
          @click="touring = true"
        >
          <AppIcon name="help" />Como funciona
        </button>
      </div>
    </header>

    <main
      id="conteudo"
      class="page-x flex-1 pt-7 pb-12"
    >
      <slot />
    </main>

    <footer class="page-x border-t border-line pt-4.5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] text-sm text-ink-3">
      <p>
        Imagens geradas pela API pública do
        <a
          href="https://goqr.me/api/"
          target="_blank"
          rel="noopener noreferrer"
        >goQR.me</a>.
      </p>
    </footer>

    <AppToasts />
    <AppTour
      v-if="touring && canTour"
      @close="onTourClose"
    />
  </div>
</template>

