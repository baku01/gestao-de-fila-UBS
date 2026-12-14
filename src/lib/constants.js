/**
 * As 6 filas do app. A ordem aqui vale para TODOS os lugares: abas,
 * seletor de fila, "mover para" e PDF. COLETA (fila normal) vem primeiro.
 */
export const TABS = Object.freeze([
  { id: 'coleta', label: 'COLETA', pdfLabel: 'Coleta' },
  { id: 'hb', label: 'HB', pdfLabel: 'HB' },
  { id: 'recoleta', label: 'RECOLETA', pdfLabel: 'Recoleta' },
  { id: 'encaixe', label: 'ENCAIXE', pdfLabel: 'Encaixe' },
  { id: 'baciloscopia', label: 'BACILOSCOPIA', pdfLabel: 'Baciloscopia' },
  {
    id: 'dengue',
    label: 'DENGUE / CHIKUNGUNYA / ZIKA / IGRA / ESPOROTRICOSE',
    pdfLabel: 'Dengue / Chikungunya / Zika / IGRA / Esporotricose',
    // Na barra de abas o nome longo aparece em 2 linhas compactas.
    lines: ['DENGUE / CHIKUNGUNYA /', 'ZIKA / IGRA / ESPOROTRICOSE'],
  },
]);

export const TAB_IDS = TABS.map((tab) => tab.id);

export const getTab = (id) => TABS.find((tab) => tab.id === id) ?? TABS[0];

export const MAX_NAME_LENGTH = 120;

export const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true, ignorePunctuation: true });

export const cleanName = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);

export const countText = (n) => (n === 0 ? 'Nenhuma pessoa' : n === 1 ? '1 pessoa' : `${n} pessoas`);

export const uid = () => {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};
