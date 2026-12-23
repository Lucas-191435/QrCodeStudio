<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)

useHead({ title: computed(() => (notFound.value ? 'Página não encontrada' : 'Algo deu errado') + ' · QR Code Studio') })

const goHome = () => clearError({ redirect: '/' })
</script>

<template>
  <NuxtLayout>
    <div class="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <div class="grid size-16 place-items-center rounded-card border border-line bg-surface text-ink-3 shadow-soft">
        <AppIcon
          :name="notFound ? 'qr' : 'alert'"
          class="size-7.5 stroke-[1.5]"
        />
      </div>
      <p class="text-xs font-bold tracking-[0.14em] text-brand-ink uppercase">
        Erro {{ error.statusCode }}
      </p>
      <h1 class="text-2xl font-bold text-navy">
        {{ notFound ? 'Página não encontrada' : 'Algo deu errado' }}
      </h1>
      <p class="text-ink-2">
        {{ notFound ? 'O endereço que você abriu não existe aqui.' : 'Tente de novo em instantes. Se continuar, recarregue a página.' }}
      </p>
      <button
        class="btn btn-primary mt-2"
        type="button"
        @click="goHome"
      >
        <AppIcon name="qr" />Voltar para o Studio
      </button>
    </div>
  </NuxtLayout>
</template>
