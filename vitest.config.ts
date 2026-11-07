import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// The plugin builds against the dsh v0.2.2-rc.1 checkout: every @deepseek-ai
// import resolves to that checkout's TypeScript sources (see the README
// Development section), whose lib entries are plain ESM where published.
const local = (rel: string): string => fileURLToPath(new URL(rel, import.meta.url))
// Source root of the v0.2.2-rc.1 checkout. Its TypeScript sources are the only
// ones that carry the new client packages (ui-context-menu) and the `src/*`
// modules the published test-runtime still deep-imports; both are absent from
// the npm tarballs.
const sourceRoot = (process.env.DSH_SOURCE_ROOT
  ?? 'C:/Users/huanlin/.dsh/source/0.2.2-rc.1')
  .replace(/[\\/]+$/, '')
const source = (rel: string): string => `${sourceRoot}/${rel}`

export default defineConfig({
  resolve: {
    alias: [
      // The test graph imports these /client entries at runtime; their lib
      // entries are window.__ModuleLoader__ browser closures, so point the
      // subpaths at the checkout's TypeScript sources instead.
      { find: /^@deepseek-ai\/dsh-client-ui-renderer\/client$/, replacement: source('packages/client/ui-renderer/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-session\/client$/, replacement: source('packages/client/ui-session/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-conversation\/client$/, replacement: source('packages/client/ui-conversation/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-chat\/client$/, replacement: source('packages/client/ui-chat/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-locale\/client$/, replacement: source('packages/client/locale/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-connection\/client$/, replacement: source('packages/client/connection/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-context-menu\/client$/, replacement: source('packages/client/ui-context-menu/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-session-controller\/client$/, replacement: source('packages/api/session-controller/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-workspace-controller\/client$/, replacement: source('packages/api/workspace-controller/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-remotes\/client$/, replacement: source('packages/api/remotes/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-gateway\/client$/, replacement: source('packages/api/gateway/src/client/index.ts') },
      // The published test-runtime deep-imports these `src/*` modules, but the
      // packages' `files` allowlist ships only lib/; resolve them against the
      // checkout.
      { find: /^@deepseek-ai\/dsh-client-ui-context-menu\/src\/(.*)$/, replacement: `${sourceRoot}/packages/client/ui-context-menu/src/$1` },
      { find: /^@deepseek-ai\/dsh-client-ui-renderer\/src\/(.*)$/, replacement: `${sourceRoot}/packages/client/ui-renderer/src/$1` },
      { find: /^@deepseek-ai\/dsh-api-session-controller\/src\/(.*)$/, replacement: `${sourceRoot}/packages/api/session-controller/src/$1` },
      // The linked dsh packages and this package's own modules must share one
      // cordis instance (cosmokit resolves naturally from each importer's own
      // dependency closure).
      { find: /^@deepseek-ai\/cordis$/, replacement: local('node_modules/@deepseek-ai/cordis') },
      // Pin the react family (and its uSES shim) to this package's instances
      // so the test runtime and the rendered components share one React.
      { find: /^react$/, replacement: local('node_modules/react') },
      { find: /^react\/jsx-runtime$/, replacement: local('node_modules/react/jsx-runtime') },
      { find: /^react-dom$/, replacement: local('node_modules/react-dom') },
      { find: /^react-dom\/client$/, replacement: local('node_modules/react-dom/client') },
      { find: /^use-sync-external-store$/, replacement: local('node_modules/use-sync-external-store') },
      { find: /^use-sync-external-store\/shim/, replacement: local('node_modules/use-sync-external-store/shim') },
    ],
  },
  server: {
    fs: {
      // The @deepseek-ai packages resolve into the dsh checkout; let vite
      // serve and transform them.
      allow: [sourceRoot],
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx'],
    server: {
      deps: {
        // Inline the @deepseek-ai packages so vite resolves them through the
        // aliases above and the react-family pins apply inside the inlined
        // graph (one React instance).
        inline: [/@deepseek-ai\//],
      },
    },
  },
})
