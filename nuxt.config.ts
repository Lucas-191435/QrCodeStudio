// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'
import { GOQR_BASE_URL } from './shared/utils/qr-url'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-22',

  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxt/eslint',
    'nuxt-security'
  ],

  typescript: {
    strict: true,
    // Checagem de tipos fica no script `typecheck`: no dev o checker falha no Windows (EPERM)
    // e no build deixaria a imagem Docker mais lenta.
    typeCheck: false
  },

  runtimeConfig: {
    // Sobrescrevível por NUXT_GOQR_BASE_URL. Só no servidor (não vai para o navegador).
    goqrBaseUrl: GOQR_BASE_URL,
    // Limite de requisições do /api/qr, por IP (token bucket). Cada campo é sobrescrevível:
    // NUXT_RATE_LIMIT_ENABLED, NUXT_RATE_LIMIT_CAPACITY, NUXT_RATE_LIMIT_REFILL_PER_MINUTE e
    // NUXT_RATE_LIMIT_TRUST_PROXY (ler o X-Forwarded-For; só atrás de um proxy reverso confiável).
    rateLimit: {
      enabled: true,
      capacity: 60,
      refillPerMinute: 60,
      trustProxy: false
    }
  },

  // Componentes agrupados em pastas (ui/, form/, highlight/, history/), mas usados pelo nome do arquivo:
  // sem pathPrefix, history/QrHistory.vue continua sendo <QrHistory>, e não <HistoryQrHistory>.
  components: [{ path: '~/components', pathPrefix: false }],

  css: ['~/assets/css/main.css'],

  // Cabeçalhos de segurança (nuxt-security). Os middlewares que não servem aqui ficam desligados:
  // o limite de requisições é o nosso (server/utils/rate-limit.ts), e o validador de XSS rejeitaria
  // QR Codes com "<" no conteúdo, que é válido (o Vue já escapa tudo o que exibe).
  security: {
    rateLimiter: false,
    xssValidator: false,
    // A app só chama a si mesma: sem CORS. O padrão do módulo manda Access-Control-Allow-Origin: *,
    // que deixaria qualquer site usar o /api/qr pelo navegador dos visitantes dele.
    corsHandler: false,
    headers: {
      // A CSP vale só em produção (bloco $production abaixo): no dev, o HMR do Vite a violaria.
      contentSecurityPolicy: false,
      // Sem isolamento entre origens: a app não precisa, e ele pode bloquear as fontes do Google.
      crossOriginEmbedderPolicy: false,
      // A app roda em HTTP (avaliação e rede local). HSTS só faz sentido atrás de HTTPS.
      strictTransportSecurity: false,
      // O "off" anularia o preconnect das fontes do Google.
      xDNSPrefetchControl: false,
      xFrameOptions: 'DENY'
    }
  },

  $production: {
    security: {
      headers: {
        // Montada a partir do que a página carrega. Scripts só com o nonce de cada requisição
        // (o script inline do Nuxt muda com o runtimeConfig, então hash não serve).
        contentSecurityPolicy: {
          'default-src': ["'self'"],
          'script-src': ["'self'", "'strict-dynamic'", "'nonce-{{nonce}}'"],
          // 'unsafe-inline': atributos style das cores, renderizados no SSR.
          'style-src': ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
          'font-src': ["'self'", 'https://fonts.gstatic.com'],
          // blob: o QR do Destaque e o download são object URLs.
          'img-src': ["'self'", 'blob:'],
          'connect-src': ["'self'"],
          'object-src': ["'none'"],
          'base-uri': ["'none'"],
          'form-action': ["'self'"],
          'frame-ancestors': ["'none'"],
          'script-src-attr': ["'none'"],
          // Em HTTP, fora do localhost (ex.: pelo IP na rede local), trocaria os assets para https.
          'upgrade-insecure-requests': false
        }
      }
    }
  },

  vite: {
    plugins: [tailwindcss()]
  },

  app: {
    head: {
      title: 'QR Code Studio',
      htmlAttrs: { lang: 'pt-BR' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Gere QR Codes personalizados a partir de textos, links, redes Wi-Fi, contatos, WhatsApp e Pix, com tamanho, cores e formato à sua escolha.' },
        { name: 'theme-color', content: '#012d3d' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Titillium+Web:wght@400;600;700&display=swap' }
      ]
    }
  },

  nitro: {
    preset: 'bun'
  }
})
