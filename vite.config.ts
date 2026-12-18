import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defaultSiteCopy } from './src/content/site-copy.ts';
import { readRegular, snapshotPath, sum } from './tools/studio/release/transaction.ts';
import { readPublicBuild, scanPublicOutput } from './tools/studio/release/build.ts';
import { renderSiteSeo } from './src/content/site-seo.ts';
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite'

// https://vite.dev/config/
function publicSeo(): Plugin {
  let snapshotPath: string;
  return {
    name: 'studio-public-seo',
    configResolved(config) { snapshotPath = resolve(config.root, 'src/content/public/site.json'); },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const data: { site?: { seo?: { title?: unknown; description?: unknown } } } = JSON.parse(readFileSync(snapshotPath, 'utf8'));
        const seo = data.site?.seo ?? defaultSiteCopy.seo;
        if (typeof seo.title !== 'string' || typeof seo.description !== 'string') {
          throw new Error('Studio public SEO requires a title and description.');
        }
        return renderSiteSeo(html, { title: seo.title, description: seo.description });
      },
    },
  };
}

function publicBuildChecks(): Plugin {
  let config: ResolvedConfig;
  let approved: Awaited<ReturnType<typeof readPublicBuild>>;
  return {
    name: 'studio-public-build-checks',
    apply: 'build',
    configResolved(resolved) { config = resolved; },
    async buildStart() {
      approved = await readPublicBuild(config.root, config.publicDir || resolve(config.root, 'public'));
    },
    writeBundle: {
      order: 'post',
      sequential: true,
      async handler(output, bundle) {
        const directory = resolve(config.root, output.dir ?? config.build.outDir);
        const currentSnapshot = await readRegular(resolve(config.root, snapshotPath));
        if (!currentSnapshot || sum(currentSnapshot) !== approved.snapshotDigest) throw new Error('公开快照在构建期间发生变化。');
        console.info(await scanPublicOutput(directory, approved.media, { generated: new Set(Object.keys(bundle)) }));
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), publicSeo(), publicBuildChecks()],
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/gsap') || id.includes('node_modules/@gsap')) {
            return 'gsap-vendor'
          }
          if (
            id.includes('node_modules/react') ||
            id.includes('node_modules/scheduler')
          ) {
            return 'react-vendor'
          }
          return undefined
        },
      },
    },
  },
})
