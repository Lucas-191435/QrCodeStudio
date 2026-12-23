// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'
import { GOQR_BASE_URL } from './shared/utils/qr-url'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-22',

  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxt/eslint'
  ],

  typescript: {
    strict: true,
    // Checagem de tipos fica no script `typecheck`: no dev o checker falha no Windows (EPERM)
    // e no build deixaria a imagem Docker mais lenta.
    typeCheck: false
  },

  runtimeConfig: {
    // Sobrescrevível por NUXT_GOQR_BASE_URL. Só no servidor (não vai para o navegador).
    goqrBaseUrl: GOQR_BASE_URL
  },

  // Componentes agrupados em pastas (ui/, form/, highlight/, history/), mas usados pelo nome do arquivo:
  // sem pathPrefix, history/QrHistory.vue continua sendo <QrHistory>, e não <HistoryQrHistory>.
  components: [{ path: '~/components', pathPrefix: false }],

  css: ['~/assets/css/main.css'],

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
        { name: 'description', content: 'Gere QR Codes personalizados a partir de textos e links, com tamanho, cores e formato à sua escolha.' },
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
