import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Content } from '../../shared/types/content'
import type { HistoryItem, HistoryRepository } from '../../shared/types/history'
import type { QrConfig } from '../../shared/types/qr'
import { addToHistory, createHistoryItem, replaceInHistory } from '../../shared/utils/history'

const SAVE_ERROR = 'Não foi possível salvar o histórico neste navegador. Ele vale só até você fechar esta aba.'

/**
 * Histórico de QR Codes. Depende só da interface HistoryRepository: quem escolhe o adaptador
 * é o plugin `history.client.ts` (localStorage hoje; HTTP/SQLite no futuro, sem mudar esta store).
 *
 * O armazenamento só existe no navegador: no servidor a lista fica vazia e `ready` falso,
 * e `load()` roda depois da hidratação (ADR-0001).
 */
export const useHistoryStore = defineStore('history', () => {
  const items = ref<HistoryItem[]>([])
  /** Falso até a primeira leitura do armazenamento. A UI mostra um esqueleto enquanto isso. */
  const ready = ref(false)
  /** Mensagem da última falha de gravação, ou null. A lista continua valendo em memória. */
  const saveError = ref<string | null>(null)

  let repository: HistoryRepository | null = null

  function connect(next: HistoryRepository): void {
    repository = next
  }

  async function load(): Promise<void> {
    if (!repository) return
    items.value = await repository.list()
    ready.value = true
  }

  /** Grava pelo repositório; se falhar, aplica a mudança só em memória e avisa. */
  async function persist(save: (repo: HistoryRepository) => Promise<HistoryItem[]>, inMemory: () => HistoryItem[]): Promise<void> {
    if (!repository) {
      items.value = inMemory()
      return
    }
    try {
      items.value = await save(repository)
      saveError.value = null
    }
    catch {
      items.value = inMemory()
      saveError.value = SAVE_ERROR
    }
  }

  /** Salva um QR Code. A mesma Configuração sobe para o topo, sem duplicar. */
  function add(config: QrConfig, content: Content): Promise<void> {
    const item = createHistoryItem(config, content)
    return persist(repo => repo.add(item), () => addToHistory(items.value, item))
  }

  /** Edição: troca a Configuração e o conteúdo do item `id` e o põe no topo, mantendo o id. */
  function replace(id: string, config: QrConfig, content: Content): Promise<void> {
    const item = createHistoryItem(config, content, new Date(), id)
    return persist(repo => repo.replace(item), () => replaceInHistory(items.value, item))
  }

  function remove(id: string): Promise<void> {
    return persist(repo => repo.remove(id), () => items.value.filter(item => item.id !== id))
  }

  function clear(): Promise<void> {
    return persist(async (repo) => {
      await repo.clear()
      return []
    }, () => [])
  }

  return { items, ready, saveError, connect, load, add, replace, remove, clear }
})
