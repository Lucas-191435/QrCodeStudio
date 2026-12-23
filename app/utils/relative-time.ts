/** "agora", "há 5 min", "há 3 h" e, depois de um dia, a data (dd/mm/aaaa). */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((now - Date.parse(iso)) / 1000)
  if (seconds < 45) return 'agora'
  if (seconds < 3600) return `há ${Math.max(1, Math.round(seconds / 60))} min`
  if (seconds < 86_400) return `há ${Math.round(seconds / 3600)} h`
  return new Date(iso).toLocaleDateString('pt-BR')
}
