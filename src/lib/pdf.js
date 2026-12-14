/**
 * Geração do PDF com todas as filas: na mesma ordem das abas do app
 * (COLETA, HB, RECOLETA, ENCAIXE, BACILOSCOPIA, DENGUE...); os nomes de cada
 * fila em ordem alfabética.
 * Tudo é feito no próprio aparelho, sem internet. Este módulo é carregado
 * sob demanda (import dinâmico) para não pesar na abertura do app.
 */
import { jsPDF } from 'jspdf';
import logoUrl from '../assets/brasao-monte-aprazivel.jpg';
import { collator } from './constants.js';
import { formatBR } from './date.js';

// Cores tiradas do brasão de Monte Aprazível.
const COLOR = {
  green: '#2e9a3f',
  greenDark: '#14532d',
  greenTint: '#e8f5ea',
  yellow: '#f2cf1f',
  red: '#d62828',
  ink: '#141a11',
  muted: '#5b6559',
  line: '#d5ddd3',
  box: '#7d8c7f', // contorno da caixa para o número escrito à mão
};
const ACCENTS = [COLOR.green, COLOR.yellow, COLOR.red];

const PAGE = { w: 210, h: 297 };
const M = 16; // margem lateral
const CONTENT_W = PAGE.w - M * 2;
const FOOTER_Y = PAGE.h - 12;
const BOTTOM = PAGE.h - 20; // limite do conteúdo
const ROW_H = 7;
const BOX_W = 22; // caixa vazia para escrever o número à mão
const BOX_H = 10;
const NAME_X = M + BOX_W + 6;
const LOGO_RATIO = 297 / 302;
const CENTER_X = PAGE.w / 2;

/** Identificação do posto, centralizada no topo (como no papel timbrado). */
const UNIT_LINES = ['ESF EVERALDO ALVES NAZARETH', 'JARDIM DO LAGO', 'MONTE APRAZÍVEL-SP'];

/** Linha do fim da lista (como na folha de papel), preenchida à mão. */
const TOTALS = [
  { label: 'COLETAS REALIZADAS', field: 'blank' },
  { label: 'FALTAS', field: 'blank' },
  { label: 'SIS', field: 'box' },
  { label: 'PEC', field: 'box' },
];
const BLANK_W = 24; // traço para escrever o número
const CHECK_W = 9; // quadradinho para marcar
const CHECK_H = 8;
const TOTALS_H = 18; // linha de cima + texto + linha de baixo
const PEOPLE_H = 11; // faixa do total de pessoas da lista

const pad = (n) => String(n).padStart(2, '0');

/** Mantém só caracteres que a fonte padrão do PDF (WinAnsi) sabe desenhar. */
const WIN_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');
export function toPdfText(value) {
  let out = '';
  for (const ch of String(value)) {
    const code = ch.codePointAt(0);
    if (code <= 0xff || WIN_EXTRA.has(ch)) out += ch;
    else {
      const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      out += base && base.codePointAt(0) <= 0xff ? base : '?';
    }
  }
  return out;
}

/**
 * Filas na mesma ordem das abas (TABS). Nomes em ordem alfabética.
 * Filas vazias continuam aparecendo.
 */
export function buildSections(tabs, queues) {
  return tabs.map((tab) => ({
    title: tab.pdfLabel ?? tab.label,
    names: (queues[tab.id] ?? []).map((person) => person.name).sort((a, b) => collator.compare(a, b)),
  }));
}

async function loadLogo() {
  const blob = await (await fetch(logoUrl)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function stripe(doc) {
  doc.setFillColor(COLOR.green);
  doc.rect(0, 0, PAGE.w, 5, 'F');
  doc.setFillColor(COLOR.yellow);
  doc.rect(PAGE.w - 62, 0, 40, 5, 'F');
  doc.setFillColor(COLOR.red);
  doc.rect(PAGE.w - 22, 0, 22, 5, 'F');
}

/** Cabeçalho completo (1ª página), centralizado. Devolve o y onde o conteúdo começa. */
function firstHeader(doc, logo, dateText) {
  stripe(doc);
  const logoH = 24;
  const logoW = logoH / LOGO_RATIO;
  doc.addImage(logo, 'JPEG', CENTER_X - logoW / 2, 9, logoW, logoH);
  doc.setFont('times', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(COLOR.ink);
  let y = 9 + logoH + 6;
  for (const line of UNIT_LINES) {
    doc.text(toPdfText(line), CENTER_X, y, { align: 'center' });
    y += 5.6;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(COLOR.greenDark);
  doc.text(toPdfText(dateText), CENTER_X, y + 2.4, { align: 'center' });
  y += 7;
  doc.setDrawColor(COLOR.green);
  doc.setLineWidth(0.6);
  doc.line(M, y, PAGE.w - M, y);
  return y + 8;
}

/** Cabeçalho reduzido (demais páginas), também centralizado. */
function compactHeader(doc, logo, dateText) {
  stripe(doc);
  const h = 10;
  doc.addImage(logo, 'JPEG', CENTER_X - h / LOGO_RATIO / 2, 7.5, h / LOGO_RATIO, h);
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(COLOR.ink);
  doc.text(toPdfText(UNIT_LINES.join(' · ')), CENTER_X, 22, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(COLOR.muted);
  doc.text(toPdfText(dateText), CENTER_X, 26.5, { align: 'center' });
  doc.setDrawColor(COLOR.line);
  doc.setLineWidth(0.3);
  doc.line(M, 30, PAGE.w - M, 30);
  return 37;
}

/** Linha "COLETAS REALIZADAS ___ FALTAS ___ SIS [ ] PEC [ ]" entre dois traços. */
function totalsLine(doc, top) {
  doc.setDrawColor(COLOR.ink);
  doc.setLineWidth(0.4);
  doc.line(M, top, PAGE.w - M, top);
  doc.line(M, top + TOTALS_H, PAGE.w - M, top + TOTALS_H);

  doc.setFont('times', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(COLOR.ink);
  const labelGap = 2.5;
  const widths = TOTALS.map(({ label, field }) =>
    doc.getTextWidth(label) + labelGap + (field === 'blank' ? BLANK_W : CHECK_W));
  const inner = CONTENT_W - 4;
  const gap = (inner - widths.reduce((a, b) => a + b, 0)) / (TOTALS.length - 1);
  const baseline = top + TOTALS_H / 2 + 1.6;
  let x = M + 2;
  TOTALS.forEach(({ label, field }, i) => {
    doc.text(label, x, baseline);
    const fx = x + doc.getTextWidth(label) + labelGap;
    if (field === 'blank') {
      doc.setLineWidth(0.4);
      doc.line(fx, baseline + 0.6, fx + BLANK_W, baseline + 0.6);
    } else {
      doc.setDrawColor(COLOR.box);
      doc.setLineWidth(0.35);
      doc.rect(fx, baseline - CHECK_H + 1.6, CHECK_W, CHECK_H, 'S');
      doc.setDrawColor(COLOR.ink);
    }
    x += widths[i] + gap;
  });
}

function footers(doc, generatedText) {
  const total = doc.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(COLOR.line);
    doc.setLineWidth(0.3);
    doc.line(M, FOOTER_Y - 4.5, PAGE.w - M, FOOTER_Y - 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(COLOR.muted);
    doc.text(generatedText, M, FOOTER_Y);
    doc.text(`Página ${page} de ${total}`, PAGE.w - M, FOOTER_Y, { align: 'right' });
  }
}

function countLabel(n) {
  return n === 0 ? 'nenhuma pessoa' : n === 1 ? '1 pessoa' : `${n} pessoas`;
}

/**
 * @param {{ tabs: {id:string,label:string,pdfLabel?:string}[],
 *           queues: Record<string, {name:string}[]>,
 *           dateISO: string, now?: Date }} input
 * @returns {Promise<Blob>}
 */
export async function createQueuesPdf({ tabs, queues, dateISO, now = new Date() }) {
  const logo = await loadLogo();
  const sections = buildSections(tabs, queues);
  const rawDate = formatBR(dateISO);
  const dateText = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);
  const generatedText = `Gerado em ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} às ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  doc.setProperties({
    title: `Gestão de fila UBS — ${dateText}`,
    subject: 'Filas na ordem das abas, nomes em ordem alfabética',
    author: 'Gestão de fila UBS',
    creator: 'Gestão de fila UBS',
  });
  doc.setLanguage?.('pt-BR');

  let y = firstHeader(doc, logo, dateText);
  const newPage = () => {
    doc.addPage();
    y = compactHeader(doc, logo, dateText);
  };

  sections.forEach((section, index) => {
    const accent = ACCENTS[index % ACCENTS.length];
    const heading = (continued) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12.5);
      const count = continued ? 'continuação' : countLabel(section.names.length);
      const titleLines = doc.splitTextToSize(toPdfText(section.title), CONTENT_W - 50);
      const h = Math.max(10, titleLines.length * 5.6 + 4.4);
      doc.setFillColor(COLOR.greenTint);
      doc.rect(M, y, CONTENT_W, h, 'F');
      doc.setFillColor(accent);
      doc.rect(M, y, 2.4, h, 'F');
      doc.setTextColor(COLOR.greenDark);
      doc.text(titleLines, M + 6, y + 6.6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(COLOR.muted);
      doc.text(count, PAGE.w - M - 3, y + 6.6, { align: 'right' });
      y += h + 2;
    };

    // Título nunca fica sozinho no fim da página.
    if (y + 26 > BOTTOM && y > 40) newPage();
    heading(false);

    if (section.names.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(10.5);
      doc.setTextColor(COLOR.muted);
      doc.text('Nenhuma pessoa nesta fila.', M + 6, y + 5);
      y += ROW_H + 2;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11.5);
    for (const name of section.names) {
      const lines = doc.splitTextToSize(toPdfText(name), PAGE.w - M - NAME_X);
      const h = Math.max(BOX_H + 3, lines.length * 5 + 6);
      if (y + h > BOTTOM) {
        newPage();
        heading(true);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11.5);
      }
      // Caixa vazia na frente do nome: o número é escrito à mão depois de imprimir.
      doc.setDrawColor(COLOR.box);
      doc.setLineWidth(0.4);
      doc.roundedRect(M + 2, y + 1.5, BOX_W, BOX_H, 1.5, 1.5, 'S');
      doc.setTextColor(COLOR.ink);
      doc.text(lines, NAME_X, y + 1.5 + BOX_H / 2 + 1.5);
      doc.setDrawColor(COLOR.line);
      doc.setLineWidth(0.2);
      doc.line(M + 2, y + h, PAGE.w - M, y + h);
      y += h + 0.6;
    }
    y += 6;
  });

  // Total de pessoas da lista, logo depois da última fila.
  const totalPeople = sections.reduce((sum, section) => sum + section.names.length, 0);
  if (y + PEOPLE_H > BOTTOM) newPage();
  doc.setFillColor(COLOR.greenDark);
  doc.rect(M, y, CONTENT_W, PEOPLE_H, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor('#ffffff');
  doc.text('Total de pessoas na lista', M + 6, y + 7.2);
  doc.text(countLabel(totalPeople), PAGE.w - M - 4, y + 7.2, { align: 'right' });
  y += PEOPLE_H + 6;

  // Linha de coletas/faltas/SIS/PEC logo no fim da lista.
  if (y + TOTALS_H > BOTTOM) newPage();
  totalsLine(doc, y);

  footers(doc, generatedText);
  return doc.output('blob');
}

/** Baixa o arquivo (iOS Safari abre a visualização do PDF). */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
