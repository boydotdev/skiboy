/// <reference types="vitest" />
import { cpSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

type RegionId = 'japan' | 'colorado' | 'wa-or' | 'northeast'

const rootDir = dirname(fileURLToPath(import.meta.url))
const requestedRegion = process.env.VITE_REGION || 'japan'
const validRegions: RegionId[] = ['japan', 'colorado', 'wa-or', 'northeast']

if (!validRegions.includes(requestedRegion as RegionId)) {
  throw new Error(`Unknown VITE_REGION "${requestedRegion}". Expected one of: ${validRegions.join(', ')}`)
}

const region = requestedRegion as RegionId
const timezones: Record<string, { tz: string; label: string }> = {
  japan: { tz: 'Asia/Tokyo', label: 'JST' },
  colorado: { tz: 'America/Denver', label: 'MST' },
  'wa-or': { tz: 'America/Los_Angeles', label: 'PST' },
  northeast: { tz: 'America/New_York', label: 'EST' },
};
const { tz, label } = timezones[region] || timezones.japan;

const regionLabels: Record<RegionId, string> = {
  japan: 'Japan',
  colorado: 'Colorado',
  'wa-or': 'Pacific Northwest',
  northeast: 'Northeast',
}

/**
 * Each deployment only needs one region's resort catalogue. Virtual modules keep
 * the other three catalogues out of the browser bundle instead of asking Rollup
 * to infer a runtime choice from four eager imports.
 */
function activeRegionModules(): Plugin {
  const configId = '\0virtual:region-config'
  const resortsId = '\0virtual:region-resorts'

  return {
    name: 'active-region-modules',
    resolveId(id) {
      if (id === 'virtual:region-config') return configId
      if (id === 'virtual:region-resorts') return resortsId
    },
    load(id) {
      if (id === configId) {
        const configPath = resolve(rootDir, `src/config/regions/${region}.ts`)
        const exportName = region === 'wa-or' ? 'waOrConfig' : `${region}Config`
        return `export { ${exportName} as config } from ${JSON.stringify(configPath)}`
      }
      if (id === resortsId) {
        const resortsPath = resolve(rootDir, `src/data/regions/${region}.ts`)
        return `export { resorts } from ${JSON.stringify(resortsPath)}`
      }
    },
  }
}

/**
 * Vite normally copies the entire 139 MB trail-map library into every regional
 * build. Copy common public files plus only the maps referenced by the active
 * catalogue; every source map stays in the repository and remains available on
 * its corresponding site.
 */
function regionalPublicAssets(): Plugin {
  const publicDir = resolve(rootDir, 'public')
  const outputDir = resolve(rootDir, 'dist')

  return {
    name: 'regional-public-assets',
    apply: 'build',
    closeBundle() {
      mkdirSync(outputDir, { recursive: true })

      for (const entry of readdirSync(publicDir, { withFileTypes: true })) {
        if (entry.name === 'trail-maps') continue
        cpSync(join(publicDir, entry.name), join(outputDir, entry.name), {
          recursive: entry.isDirectory(),
        })
      }

      const resortSource = readFileSync(
        resolve(rootDir, `src/data/regions/${region}.ts`),
        'utf8',
      )
      const trailMapPaths = [...resortSource.matchAll(/trailMapImage:\s*['"]([^'"]+)['"]/g)]
        .map((match) => match[1])

      if (trailMapPaths.length === 0) {
        throw new Error(`No trail-map assets found for ${region}`)
      }

      for (const publicPath of trailMapPaths) {
        const expectedPrefix = `/trail-maps/${region}/`
        if (!publicPath.startsWith(expectedPrefix)) {
          throw new Error(`Unexpected ${region} trail-map path: ${publicPath}`)
        }

        const relativePath = publicPath.slice(1)
        const sourcePath = join(publicDir, relativePath)
        const destinationPath = join(outputDir, relativePath)
        mkdirSync(dirname(destinationPath), { recursive: true })
        cpSync(sourcePath, destinationPath)
      }
    },
    transformIndexHtml(html) {
      return html.replace(
        /<title>.*?<\/title>/,
        `<title>${regionLabels[region]} Ski Conditions</title>`,
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [activeRegionModules(), react(), regionalPublicAssets()],
  publicDir: false,
  define: {
    __BUILD_TIME__: JSON.stringify(
      new Date().toLocaleString('en-US', {
        timeZone: tz,
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }) + ' ' + label
    ),
  },
  build: {
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (id.includes('node_modules/leaflet') || id.includes('node_modules/react-leaflet')) {
            return 'map-vendor'
          }
        },
      },
    },
  },
  server: {
    proxy: {
      // Proxy all API calls to the backend server
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
  },
})
