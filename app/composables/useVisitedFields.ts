/**
 * Os campos (`data-field`) de que a pessoa já saiu, para mostrar o erro deles antes do "Gerar".
 *
 * Com o ponteiro pressionado, a saída só conta quando o clique termina: o erro que surge empurra
 * o resto do formulário para baixo, e o botão que está sendo clicado sairia de baixo do ponteiro.
 */
export function useVisitedFields() {
  const visited = ref<ReadonlySet<string>>(new Set())
  let pointerDown = false
  let pending: string | null = null

  function visit(field: string): void {
    visited.value = new Set(visited.value).add(field)
  }

  function onFocusout(event: FocusEvent): void {
    const field = (event.target as HTMLElement).dataset.field
    if (!field) return
    if (pointerDown) pending = field
    else visit(field)
  }

  function reset(): void {
    visited.value = new Set()
    pending = null
  }

  const onPointerDown = (): void => {
    pointerDown = true
  }
  const onPointerEnd = (): void => {
    pointerDown = false
    // O click vem depois do pointerup: espera ele passar.
    setTimeout(() => {
      if (pending) visit(pending)
      pending = null
    })
  }

  onMounted(() => {
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('pointerup', onPointerEnd, true)
    document.addEventListener('pointercancel', onPointerEnd, true)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('pointerup', onPointerEnd, true)
    document.removeEventListener('pointercancel', onPointerEnd, true)
  })

  return { visited: shallowReadonly(visited), onFocusout, reset }
}
