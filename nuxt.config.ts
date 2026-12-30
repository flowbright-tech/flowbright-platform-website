// nuxt.config.ts
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const googleTagId = (
  process.env.NUXT_PUBLIC_GOOGLE_TAG_ID ||
  process.env.NUXT_PUBLIC_GA_MEASUREMENT_ID ||
  ''
).trim()
const isValidBuildGoogleTagId = /^(GTM|GT|G|AW)-[A-Z0-9]+$/i.test(googleTagId)

const clarityProjectId = (process.env.NUXT_PUBLIC_CLARITY_PROJECT_ID || '').trim()

const headScripts: Array<Record<string, any>> = []
if (isValidBuildGoogleTagId) {
  headScripts.push(
    {
      id: 'srp-google-tag-script',
      async: true,
      src: `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(googleTagId)}`
    },
    {
      id: 'srp-google-tag-init',
      innerHTML: `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());`
    }
  )
}

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',

  future: {
    compatibilityVersion: 4
  },

  ssr: false,

  modules: [
    async (_options, nuxt: any) => {
      try {
        const { resolvePath } = await import('nuxt/kit')
        const uiPath = await resolvePath('@nuxt/ui')
        const iconPath = await resolvePath('@nuxt/icon', { cwd: dirname(uiPath) })
        const devtoolsKitPath = await resolvePath('@nuxt/devtools-kit', { cwd: dirname(iconPath) })
        const devtoolsKit: any = await import(pathToFileURL(devtoolsKitPath).href)

        if (nuxt && !nuxt.devtools && typeof devtoolsKit.registerHostDiagnostics === 'function') {
          const tempCtx = {
            __tempSuppressDep0005: true,
            devtoolsKit: {
              diagnostics: {
                defineDiagnostics: ({ codes }: any) => {
                  const handlers: Record<string, () => void> = {}
                  for (const key of Object.keys(codes || {})) {
                    handlers[key] = () => {}
                  }
                  return handlers
                },
                register: () => {}
              }
            }
          }
          nuxt.devtools = tempCtx
          devtoolsKit.registerHostDiagnostics(tempCtx)
          nuxt.hook('modules:done', () => {
            if (nuxt.devtools?.__tempSuppressDep0005) {
              delete nuxt.devtools
            }
          })
        }
      } catch {
        // Ignore if upstream devtools-kit structure changes
      }
    },
    '@nuxt/ui',
    '@nuxtjs/i18n',
    '@vite-pwa/nuxt'
  ],

  icon: {
    clientBundle: {
      scan: {
        globInclude: ['**/*.{vue,jsx,tsx,ts,js,md,mdc,mdx,yml,yaml}']
      }
    },
    serverBundle: {
      collections: ['heroicons', 'lucide']
    }
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'SRP',
      short_name: 'SRP',
      description: 'SME Resource Planning Platform',
      theme_color: '#4f46e5',
      background_color: '#ffffff',
      icons: [
        {
          src: '/icon.svg',
          sizes: '512x512',
          type: 'image/svg+xml',
          purpose: 'any'
        },
        {
          src: '/icon.svg',
          sizes: '512x512',
          type: 'image/svg+xml',
          purpose: 'maskable'
        }
      ]
    },
    generateSW: {
      navigateFallback: '/',
      skipWaiting: true,
      clientsClaim: true,
      cleanupOutdatedCaches: true,
      globIgnores: ['_nuxt/builds/latest.json', '**/_nuxt/builds/latest.json'],
      runtimeCaching: [
        {
          urlPattern: /\/_nuxt\/builds\/latest\.json(\?.*)?$/,
          handler: 'NetworkOnly'
        }
      ]
    },
    client: {
      installPrompt: false,
      periodicSyncForUpdates: 60
    },
    devOptions: {
      enabled: false,
      type: 'module',
      suppressWarnings: true
    }
  },

  colorMode: {
    preference: 'light',
    fallback: 'light'
  },

  i18n: {
    locales: [
      {
        code: 'th',
        language: 'th-TH',
        name: 'ไทย',
        file: 'th.json'
      },
      {
        code: 'en',
        language: 'en-US',
        name: 'English',
        file: 'en.json'
      }
    ],
    defaultLocale: 'th',
    strategy: 'prefix_except_default',
    langDir: '../app/locales',
    lazy: false,
    detectBrowserLanguage: false
  },

  app: {
    head: {
      title: 'SRP - SME Resource Planning',
      meta: [
        { name: 'description', content: 'High-performance, multi-tenant SME Resource Planning (SRP) platform built with Nuxt, Nuxt UI, and static-first architecture.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap' }
      ],
      script: headScripts
    }
  },

  css: [
    '~/assets/styles/main.css'
  ],

  runtimeConfig: {
    public: {
      apiDomain: process.env.NUXT_PUBLIC_API_DOMAIN || 'https://flowbright-platform-api.onrender.com',
      googleTagId,
      gaMeasurementId: googleTagId,
      clarityProjectId
    }
  },

  typescript: {
    strict: true,
    typeCheck: false
  },

  hooks: {
    async 'app:templates'(app: any) {
      const { useNuxt } = await import('nuxt/kit')
      const nuxt: any = useNuxt()
      const templates = [...(app.templates || []), ...(nuxt.options?.build?.templates || [])]
      for (const tpl of templates) {
        const key = String(tpl.filename || tpl.dst || '')
        if (key.includes('pwa-icons/plugin') && typeof tpl.getContents === 'function') {
          const dst = tpl.dst || resolve(nuxt.options.buildDir, tpl.filename)
          if (!nuxt.vfs[dst]) {
            nuxt.vfs[dst] = await tpl.getContents({ nuxt, app, options: tpl.options })
          }
        }
      }
    },
    'vite:extendConfig'(config: any) {
      if (config.css && 'devSourcemap' in config.css) {
        const cssSourcemap = Boolean(config.css.devSourcemap)
        delete config.css.devSourcemap
        config.dev ||= {}
        if (typeof config.dev.sourcemap === 'object' && config.dev.sourcemap !== null) {
          config.dev.sourcemap.css ??= cssSourcemap
        } else if (cssSourcemap) {
          config.dev.sourcemap = { js: Boolean(config.dev.sourcemap ?? true), css: true }
        }
      }

      const devtoolsPlugin = config.plugins?.find((p: any) => p?.name === 'nuxt:devtools:config')
      if (devtoolsPlugin && devtoolsPlugin.applyToEnvironment && !devtoolsPlugin.__patchedForVite8) {
        devtoolsPlugin.__patchedForVite8 = true
        const originalApply = devtoolsPlugin.applyToEnvironment
        devtoolsPlugin.applyToEnvironment = function (env: any) {
          const res = originalApply.call(this, env)
          if (res && res.configResolved) {
            const fn = res.configResolved
            delete res.configResolved
            try {
              fn(env.config || (typeof env.getTopLevelConfig === 'function' ? env.getTopLevelConfig() : null) || config)
            } catch (e) {
              // Ignore any extraction error
            }
          }
          return res
        }
      }
    }
  }
})
