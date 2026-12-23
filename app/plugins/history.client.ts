import { createLocalHistoryRepository, HISTORY_STORAGE_KEY } from '~/repositories/local-history'

/**
 * Liga a store do histórico ao adaptador localStorage. Roda só no navegador.
 * A leitura em si (`load`) fica para depois da hidratação, no `onMounted` da página,
 * para o HTML do servidor (lista vazia) e o do cliente baterem.
 */
export default defineNuxtPlugin(() => {
  const history = useHistoryStore()
  history.connect(createLocalHistoryRepository(() => window.localStorage))

  // Outra aba mexeu no histórico: relê para as duas mostrarem o mesmo.
  window.addEventListener('storage', (event) => {
    if (event.key === HISTORY_STORAGE_KEY || event.key === null) history.load()
  })
})
