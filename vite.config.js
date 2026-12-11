import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PUBLIC_DIR = 'public';
// Identifica esta versão do app. O mesmo valor vai para o service worker e para a página.
const BUILD_ID = new Date().toISOString();

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

/**
 * Gera dist/sw.js com a lista de todos os arquivos do build para funcionar
 * offline. A versão do cache muda a cada build.
 */
function serviceWorkerPlugin() {
  return {
    name: 'ordem-chegada-sw',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const bundleFiles = Object.keys(bundle).filter((file) => !file.endsWith('.map'));
      const publicFiles = listFiles(PUBLIC_DIR)
        .map((file) => relative(PUBLIC_DIR, file).split(sep).join('/'))
        .filter((file) => !file.split('/').some((part) => part.startsWith('.')))
        .filter((file) => !file.startsWith('screenshots/')); // só usadas na tela de instalação
      const files = [...new Set([...bundleFiles, ...publicFiles])].filter((file) => file !== 'sw.js').sort();
      const precache = ['./', ...files.map((file) => `./${file}`)];

      const source = readFileSync('sw-template.js', 'utf8')
        .replace('__VERSION__', BUILD_ID)
        .replace('__PRECACHE__', JSON.stringify(precache, null, 2));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Caminhos relativos: funciona em qualquer subpasta do GitHub Pages.
  base: './',
  plugins: [react(), serviceWorkerPlugin()],
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  resolve: {
    // jsPDF carrega sob demanda html2canvas/canvg/dompurify só para html() e SVG; não usamos.
    alias: Object.fromEntries(
      ['html2canvas', 'canvg', 'dompurify'].map((name) => [name, fileURLToPath(new URL('./src/lib/stubs/empty.js', import.meta.url))]),
    ),
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    target: 'es2020',
  },
});
