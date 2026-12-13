import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// The plugin builds against the dsh v0.2.3 checkout: every @deepseek-ai import
// resolves to that checkout's TypeScript sources (see the README Development
// section), whose lib entries are plain ESM where published.
const local = (rel: string): string => fileURLToPath(new URL(rel, import.meta.url))
// Source root of the v0.2.3 checkout (`~/.dsh/source/current`, the tree the
// `dsh` CLI runs). Its TypeScript sources are the only ones that carry the
// `src/*` modules the published test-runtime deep-imports — 0.2.3 added
// `src/client/sessions/facets.ts`, which the 0.2.2-rc.1 checkout lacks.
const sourceRoot = (process.env.DSH_SOURCE_ROOT
  ?? 'C:/Users/huanlin/.dsh/source/current')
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
      // 0.2.3: ui-slots / ui-primitives / ui-dockkit are `immediately` dynamic
      // plugin packages; their package root ships a browser closure that calls
      // window.__ModuleLoader__.load(), which jsdom does not provide. Resolve the
      // root specifier to the checkout sources like the /client entries above.
      { find: /^@deepseek-ai\/dsh-client-ui-slots$/, replacement: source('packages/client/ui-slots/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-slots\/client$/, replacement: source('packages/client/ui-slots/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-primitives$/, replacement: source('packages/client/ui-primitives/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-primitives\/client$/, replacement: source('packages/client/ui-primitives/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-dockkit$/, replacement: source('packages/client/ui-dockkit/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-client-ui-session-status\/client$/, replacement: source('packages/client/ui-session-status/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-session-controller\/client$/, replacement: source('packages/api/session-controller/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-workspace-controller\/client$/, replacement: source('packages/api/workspace-controller/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-remotes\/client$/, replacement: source('packages/api/remotes/src/client/index.ts') },
      { find: /^@deepseek-ai\/dsh-api-gateway\/client$/, replacement: source('packages/api/gateway/src/client/index.ts') },
      // The published test-runtime deep-imports these `src/*` modules; resolve
      // them against the same checkout as the `/client` aliases above so the
      // test graph holds one copy of each package.
      { find: /^@deepseek-ai\/dsh-client-ui-context-menu\/src\/(.*)$/, replacement: `${sourceRoot}/packages/client/ui-context-menu/src/$1` },
      { find: /^@deepseek-ai\/dsh-client-ui-renderer\/src\/(.*)$/, replacement: `${sourceRoot}/packages/client/ui-renderer/src/$1` },
      { find: /^@deepseek-ai\/dsh-api-session-controller\/src\/(.*)$/, replacement: `${sourceRoot}/packages/api/session-controller/src/$1` },
      { find: /^@deepseek-ai\/dsh-client-modules\/src\/(.*)$/, replacement: `${sourceRoot}/packages/client/modules/src/$1` },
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
