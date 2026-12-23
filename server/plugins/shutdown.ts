// No container o Bun roda como PID 1, e o Linux não dá ao PID 1 o tratamento
// padrão de sinais: sem isto, `docker stop` e Ctrl+C no `docker run` são ignorados
// e o container só morre por SIGKILL depois do timeout.
// Só em produção: no dev quem cuida dos sinais é o CLI do Nuxt.
export default defineNitroPlugin(() => {
  if (import.meta.dev) return

  const shutdown = (): void => process.exit(0)
  process.once('SIGTERM', shutdown)
  process.once('SIGINT', shutdown)
})
