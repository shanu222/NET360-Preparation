import { defineConfig, type Plugin } from 'vite'
import { loadEnv } from 'vite'
import path from 'path'
import fs from 'fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import viteCompression from 'vite-plugin-compression'
import { visualizer } from 'rollup-plugin-visualizer'

function writeDistVersionJsonPlugin(): Plugin {
  return {
    name: 'net360-dist-version-json',
    closeBundle() {
      const dir = path.resolve(__dirname, 'dist')
      if (!fs.existsSync(dir)) return
      const version =
        String(process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || '').trim().slice(0, 12)
        || String(Math.floor(Date.now() / 1000))
      fs.writeFileSync(path.join(dir, 'version.json'), `${JSON.stringify({ version }, null, 2)}\n`)
    },
  }
}

function injectS3PreconnectPlugin(_mode: string): Plugin {
  return {
    name: 'inject-s3-preconnect',
    transformIndexHtml(html) {
      // Static media is bundled same-origin; no CDN preconnect.
      return html;
    },
  }
}

/** Google AdSense publisher (website only). */
const ADSENSE_CLIENT = 'ca-pub-3753880887983252'

/**
 * Adds the AdSense script to the website's <head>. Skipped for the Android app
 * build (`--mode android`), because AdSense is not allowed inside apps.
 */
function adsenseHeadPlugin(mode: string): Plugin {
  return {
    name: 'net360-adsense-head',
    transformIndexHtml(html) {
      if (mode === 'android' || html.includes('adsbygoogle.js')) return html
      const tag = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>`
      return html.replace('</head>', `    ${tag}\n  </head>`)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devApiOrigin = String(env.VITE_API_URL || env.VITE_API_BASE_URL || '').trim()
  const analyzeBundle = mode === 'analyze' || mode === 'android'
  const isAndroidMode = mode === 'android'

  return {
    plugins: [
      // The React and Tailwind plugins are both required for Make, even if
      // Tailwind is not being actively used – do not remove them
      react(),
      tailwindcss(),
      injectS3PreconnectPlugin(mode),
      adsenseHeadPlugin(mode),
      writeDistVersionJsonPlugin(),
      ...(analyzeBundle
        ? [
            visualizer({
              filename: path.resolve(__dirname, 'dist/stats.html'),
              gzipSize: true,
              brotliSize: true,
              open: false,
              template: 'treemap',
            }),
          ]
        : []),
      ...(!isAndroidMode
        ? [
            viteCompression({
              threshold: 1024,
              algorithm: 'gzip',
              ext: '.gz',
            }),
            viteCompression({
              threshold: 1024,
              algorithm: 'brotliCompress',
              ext: '.br',
            }),
          ]
        : []),
    ],
    resolve: {
      alias: {
        // Alias @ to the src directory
        '@': path.resolve(__dirname, './src'),
        '@shared': path.resolve(__dirname, './shared'),
      },
    },

    // Allow Render-assigned domains when serving the production build via `vite preview`.
    preview: {
      allowedHosts: true,
    },

    server: {
      // Default 3000 matches many IDE “Simple Browser” / live preview URLs (127.0.0.1:3000).
      // Override: VITE_DEV_SERVER_PORT=5173 npm run dev
      port: Number(process.env.VITE_DEV_SERVER_PORT || 3000),
      strictPort: false,
      host: '127.0.0.1',
      ...(devApiOrigin
        ? {
            proxy: {
              '/api': {
                target: devApiOrigin,
                changeOrigin: true,
              },
            },
          }
        : {}),
    },

    // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
    assetsInclude: ['**/*.svg', '**/*.csv'],

    build: {
      target: 'es2020',
      modulePreload: { polyfill: true },
      reportCompressedSize: false,
      minify: 'terser',
      terserOptions: {
        compress: {
          passes: 2,
          ecma: 2020,
          drop_debugger: true,
          pure_funcs: ['console.log', 'console.debug', 'console.info'],
        },
        format: {
          comments: false,
          ecma: 2020,
        },
      },
      // Linked maps satisfy Lighthouse "missing source maps"; maps ship as separate files (not inline).
      sourcemap: true,
      cssCodeSplit: true,
      cssMinify: true,
      rollupOptions: {
        output: {
          /** Smaller merges on HTTP/2+ CDNs — improves cache granularity for lazy routes */
          experimentalMinChunkSize: 12_000,
          manualChunks(id) {
            const normalizedId = id.split(path.sep).join('/')

            if (normalizedId.endsWith('/src/admin/AdminApp.tsx')) return 'admin'
            if (
              normalizedId.endsWith('/src/app/components/Community.tsx')
            ) {
              return 'community'
            }
            if (
              normalizedId.endsWith('/src/app/components/Tests.tsx')
              || normalizedId.endsWith('/src/app/components/TestInterfacePage.tsx')
            ) {
              return 'tests'
            }

            if (!normalizedId.includes('/node_modules/')) return
            if (
              /node_modules[\\/]react-dom[\\/]/.test(normalizedId)
              || /node_modules[\\/]scheduler[\\/]/.test(normalizedId)
              || /node_modules[\\/]react[\\/]/.test(normalizedId)
            ) {
              return 'react'
            }
            if (/node_modules[\\/]firebase[\\/]/.test(normalizedId)) {
              return 'firebase'
            }
            if (normalizedId.includes('recharts')) return 'charts'
            if (normalizedId.includes('mathlive')) return 'mathlive'
            if (normalizedId.includes('katex')) return 'editor'
            return 'vendor-core'
          },
        },
      },
    },
  }
})
