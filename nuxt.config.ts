// Static, single-page build. `pnpm artifact` inlines everything into one HTML file for sharing.
export default defineNuxtConfig({
  compatibilityDate: '2024-12-01',
  ssr: false,
  pages: false,
  components: [{ path: '~/components', pathPrefix: false }],
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/main.css'],
  experimental: { appManifest: false },
  app: {
    head: {
      title: 'Wire Maze',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'claude:search',
          content:
            'A grid path puzzle game prototype for kids: draw one route through a circuit board, collect data chips in order and reach the Core. Wires, spin nodes that rotate wires, boost arrows and portals add new rules across 40 levels. Includes a For Teachers page with learning outcomes and CSTA standards mapping.'
        }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Noto+Sans+Thai:wght@400;600&display=swap' }
      ]
    }
  },
  vite: {
    build: { assetsInlineLimit: 200_000, cssCodeSplit: false }
  },
  hooks: {
    'vite:extendConfig'(config, { isClient }) {
      if (!isClient) return
      const out = (config.build ??= {}).rollupOptions ??= {}
      const o = (out.output ??= {}) as Record<string, unknown>
      o.inlineDynamicImports = true
      delete o.manualChunks
    }
  },
  devServer: { port: 3300 }, // 3300 so it doesn't clash with other local apps on 3000
  devtools: { enabled: false }
})
