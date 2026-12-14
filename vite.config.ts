import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';
export default defineConfig(() => {
  // The desktop app's page, built into its own folder, which Tauri bundles.
  return {
    plugins: [
      {
        name: 'wenpad-notices',
        generateBundle() {
          // Every bundled npm package needs a "<name> — <licence file>" entry in the notices.
          const [notices, crates] = readFileSync('THIRD_PARTY_NOTICES.txt', 'utf8').split('\n\nRust libraries in the desktop app\n\n');
          const packages = new Map<string, string>();
          for (const id of this.getModuleIds()) {
            const path = id.replace(/\\/g, '/'), match = [...path.matchAll(/\/node_modules\/((?:@[^/]+\/)?[^/]+)/g)].pop();
            if (match) packages.set(match[1], path.slice(0, match.index! + match[0].length));
          }
          const missing = [...packages].filter(([name]) => !notices.includes('\n' + name + ' — '));
          if (missing.length)
            throw Error(
              'THIRD_PARTY_NOTICES.txt has no entry for:\n' + missing.map(([, dir]) => dir).join('\n') +
                '\nAdd them with: node scripts/append-notices.mjs <the folders above>'
            );
          const rust = '\n' + crates;
          const unbuilt = /\nIn Cargo\.lock but not built into the app: (.*)\.\s*$/.exec(rust)?.[1].split(', ') ?? [];
          const uncredited = new Set(readFileSync('src-tauri/Cargo.lock', 'utf8').split('[[package]]').slice(1)
            .filter(block => block.includes('\nsource = ')).map(block => /name = "([^"]+)"/.exec(block)![1])
            .filter(name => !rust.includes('\n' + name + ' — ') && !unbuilt.includes(name)));
          if (uncredited.size)
            throw Error(
              'THIRD_PARTY_NOTICES.txt has no entry for:\n' + [...uncredited].join('\n') +
                '\nRegenerate it with: node scripts/rust-notices.mjs'
            );
        },
      },
    ],
    publicDir: 'src/native/public',
    server: { watch: { ignored: ['**/src-tauri/**'] } },
    // Pre-bundle Mermaid so its first dynamic import doesn't trigger a dev-server re-optimise and page reload.
    optimizeDeps: { include: ['mermaid'] },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src/editor', import.meta.url)),
      },
    },
    build: {
      outDir: 'dist-desktop',
      // Mermaid's on-demand diagram engines (ELK layout, its grammar parser) are third-party chunks
      // of up to about 1.5 MB that load only when a diagram needs them.
      chunkSizeWarningLimit: 1500,
      rolldownOptions: { input: 'src/native/index.html' },
    },
    test: {
      globals: true,
      maxWorkers: 2,
      environment: 'node',
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.{test,spec}.ts'],
    },
  };
});
