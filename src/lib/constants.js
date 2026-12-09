/** As 5 filas do app. A ordem aqui é a ordem das abas. */
export const TABS = Object.freeze([
  { id: 'hb', label: 'HB' },
  { id: 'recoleta', label: 'RECOLETA' },
  { id: 'encaixe', label: 'ENCAIXE' },
  { id: 'baciloscopia', label: 'BACILOSCOPIA' },
  {
    id: 'dengue',
    label: 'DENGUE / CHIKUNGUNYA / ZIKA / IGRA / ESPOROTRICOSE',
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
