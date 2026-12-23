import { createLocalPreferencesRepository } from '~/repositories/local-preferences'

/**
 * Liga a store das Preferências ao adaptador localStorage. Roda só no navegador.
 * A leitura fica para depois da hidratação, no `onMounted` da página, para o HTML do
 * servidor (Padrão original) e o do cliente baterem.
 */
export default defineNuxtPlugin(() => {
  usePreferencesStore().connect(createLocalPreferencesRepository(() => window.localStorage))
})
