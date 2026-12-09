/**
 * Gera todos os ícones do app a partir de um único desenho SVG.
 *
 *   npm i -D playwright-core   (ou use um já instalado)
 *   BROWSER="/caminho/do/Chrome" node scripts/render-icons.mjs
 *
 * Variantes geradas em public/icons/:
 *   icon.svg / favicon.svg        vetor (navegadores modernos, favicon)
 *   icon-192.png, icon-512.png    "any": cantos arredondados, fundo transparente
 *   icon-maskable-512.png         "maskable": fundo até a borda, desenho na zona segura (80%)
 *   icon-maskable-192.png
 *   icon-monochrome-512.png       "monochrome": silhueta para ícones temáticos do Android
 *   apple-touch-icon.png (180)    iOS: sem transparência (o iOS arredonda sozinho)
 *   favicon-32.png                aba do navegador (versão simplificada, sem números)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(OUT, { recursive: true });

const C = {
  bgTop: '#13877f',
  bgBottom: '#0a4f4b',
  accent: '#f2a541',      // destaque âmbar: 1º da fila
  onAccent: '#3a2200',
  chip: '#d9f1ed',
  onChip: '#0a4f4b',
  bar: '#ffffff',
};

const FONT = `font-family="-apple-system, 'SF Pro Rounded', 'Segoe UI', Roboto, Arial, sans-serif" font-weight="800"`;

/** Fila numerada (1, 2, 3) centrada em 256,256 num viewBox 512. */
function queue({ digits = true, mono = false } = {}) {
  const rows = [
    { y: 160, bar: 400, chip: mono ? '#fff' : C.accent, text: C.onAccent, r: 52, op: 1 },
    { y: 268, bar: 366, chip: mono ? '#fff' : C.chip, text: C.onChip, r: 44, op: mono ? 1 : 0.92 },
    { y: 364, bar: 322, chip: mono ? '#fff' : C.chip, text: C.onChip, r: 44, op: mono ? 1 : 0.8 },
  ];
  return rows.map((row, i) => {
    const cx = 152;
    const barX = 222;
    const h = i === 0 ? 40 : 34;
    const num = digits && !mono
      ? `<text x="${cx}" y="${row.y}" dy="0.35em" text-anchor="middle" font-size="${i === 0 ? 62 : 52}" ${FONT} fill="${row.text}">${i + 1}</text>`
      : '';
    return `<g opacity="${row.op}">
      <circle cx="${cx}" cy="${row.y}" r="${row.r}" fill="${row.chip}"/>
      ${num}
      <rect x="${barX}" y="${row.y - h / 2}" width="${row.bar - barX}" height="${h}" rx="${h / 2}" fill="${mono ? '#fff' : C.bar}"/>
    </g>`;
  }).join('\n');
}

const defs = `<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${C.bgTop}"/><stop offset="1" stop-color="${C.bgBottom}"/>
  </linearGradient>
  <clipPath id="round"><rect width="512" height="512" rx="114"/></clipPath>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#00201d" flood-opacity="0.28"/>
  </filter>
</defs>`;

/** scale < 1 encolhe o desenho para caber na zona segura do maskable. */
function svg({ rounded = true, scale = 1, digits = true, mono = false, background = true } = {}) {
  const t = `translate(256 256) scale(${scale}) translate(-256 -256)`;
  const bg = !background ? '' : rounded
    ? `<rect width="512" height="512" rx="114" fill="url(#bg)"/>
       <circle cx="96" cy="72" r="210" fill="#ffffff" opacity="0.06" clip-path="url(#round)"/>`
    : `<rect width="512" height="512" fill="url(#bg)"/>
       <circle cx="96" cy="72" r="230" fill="#ffffff" opacity="0.06"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}${bg}
  <g transform="${t}" ${mono ? '' : 'filter="url(#sh)"'}>${queue({ digits, mono })}</g></svg>`;
}

const variants = [
  { file: 'icon-192.png', size: 192, svg: svg() },
  { file: 'icon-512.png', size: 512, svg: svg() },
  { file: 'icon-maskable-192.png', size: 192, svg: svg({ rounded: false, scale: 0.78 }) },
  { file: 'icon-maskable-512.png', size: 512, svg: svg({ rounded: false, scale: 0.78 }) },
  { file: 'icon-monochrome-512.png', size: 512, svg: svg({ background: false, mono: true, scale: 0.78 }) },
  { file: 'apple-touch-icon.png', size: 180, svg: svg({ rounded: false, scale: 0.86 }) },
  { file: 'favicon-32.png', size: 32, svg: svg({ digits: false, scale: 1.08 }) },
];

writeFileSync(join(OUT, 'icon.svg'), svg());
writeFileSync(join(OUT, 'favicon.svg'), svg({ digits: false, scale: 1.08 }));

const browser = await chromium.launch(process.env.BROWSER ? { executablePath: process.env.BROWSER } : {});
const page = await browser.newPage();
for (const v of variants) {
  await page.setViewportSize({ width: v.size, height: v.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${v.svg.replace('<svg ', `<svg width="${v.size}" height="${v.size}" `)}</body></html>`);
  await page.screenshot({ path: join(OUT, v.file), omitBackground: true });
  console.log('ok', v.file);
}
await browser.close();
