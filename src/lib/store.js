import { useEffect, useReducer, useRef } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import { TAB_IDS, cleanName, uid } from './constants.js';
import { ISO_DATE } from './date.js';

/*
 * Estado salvo SOMENTE no aparelho (localStorage). Nada é enviado à internet.
 * queues[tabId] é a ORDEM MANUAL (ordem de chegada). A visualização A–Z é
 * calculada na hora da exibição e nunca altera esse array.
 */
export const STORAGE_KEY = 'ordem-chegada:v1';

const emptyQueues = () => Object.fromEntries(TAB_IDS.map((id) => [id, []]));

export const defaultState = () => ({
  version: 1,
  activeTab: TAB_IDS[0],
  date: { mode: 'auto', value: null },
  view: Object.fromEntries(TAB_IDS.map((id) => [id, 'manual'])),
  queues: emptyQueues(),
});

/** Valida e normaliza qualquer coisa lida do armazenamento. */
export function sanitize(raw) {
  const state = defaultState();
  if (!raw || typeof raw !== 'object') return state;
  if (TAB_IDS.includes(raw.activeTab)) state.activeTab = raw.activeTab;
  if (raw.date?.mode === 'manual' && ISO_DATE.test(raw.date.value ?? '')) {
    state.date = { mode: 'manual', value: raw.date.value };
  }
  const seen = new Set();
  for (const id of TAB_IDS) {
    if (raw.view?.[id] === 'alpha') state.view[id] = 'alpha';
    const list = Array.isArray(raw.queues?.[id]) ? raw.queues[id] : [];
    state.queues[id] = list
      .filter((p) => p && typeof p.name === 'string' && cleanName(p.name))
      .map((p) => {
        let pid = typeof p.id === 'string' && p.id ? p.id : uid();
        if (seen.has(pid)) pid = uid();
        seen.add(pid);
        return { id: pid, name: cleanName(p.name), createdAt: Number(p.createdAt) || Date.now() };
      });
  }
  return state;
}

export function loadState() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return sanitize(text ? JSON.parse(text) : null);
  } catch {
    return defaultState();
  }
}

export function findPerson(state, personId) {
  for (const tabId of TAB_IDS) {
    const index = state.queues[tabId].findIndex((p) => p.id === personId);
    if (index >= 0) return { tabId, index, person: state.queues[tabId][index] };
  }
  return null;
}

const withQueue = (state, tabId, queue) => ({ ...state, queues: { ...state.queues, [tabId]: queue } });

export function reducer(state, action) {
  switch (action.type) {
    case 'add': {
      const name = cleanName(action.name);
      if (!name || !TAB_IDS.includes(action.tabId)) return state;
      const person = { id: action.id ?? uid(), name, createdAt: Date.now() };
      return withQueue(state, action.tabId, [...state.queues[action.tabId], person]);
    }
    case 'rename': {
      const found = findPerson(state, action.id);
      const name = cleanName(action.name);
      if (!found || !name) return state;
      const queue = state.queues[found.tabId].map((p) => (p.id === action.id ? { ...p, name } : p));
      return withQueue(state, found.tabId, queue);
    }
    case 'remove': {
      const found = findPerson(state, action.id);
      if (!found) return state;
      return withQueue(state, found.tabId, state.queues[found.tabId].filter((p) => p.id !== action.id));
    }
    case 'move': {
      const found = findPerson(state, action.id);
      if (!found || found.tabId === action.toTab || !TAB_IDS.includes(action.toTab)) return state;
      const from = state.queues[found.tabId].filter((p) => p.id !== action.id);
      const to = [...state.queues[action.toTab], found.person]; // entra no fim da outra fila
      return { ...state, queues: { ...state.queues, [found.tabId]: from, [action.toTab]: to } };
    }
    case 'reorder': {
      const queue = state.queues[action.tabId];
      const { from, to } = action;
      if (!queue || from === to || from < 0 || to < 0 || from >= queue.length || to >= queue.length) return state;
      return withQueue(state, action.tabId, arrayMove(queue, from, to));
    }
    case 'clearAll':
      return { ...state, queues: emptyQueues() };
    case 'restoreQueues':
      return { ...state, queues: action.queues };
    case 'setActiveTab':
      return TAB_IDS.includes(action.tabId) ? { ...state, activeTab: action.tabId } : state;
    case 'setView':
      return { ...state, view: { ...state.view, [action.tabId]: action.view === 'alpha' ? 'alpha' : 'manual' } };
    case 'setDate':
      return {
        ...state,
        date: action.value && ISO_DATE.test(action.value) ? { mode: 'manual', value: action.value } : { mode: 'auto', value: null },
      };
    case 'replace':
      // Sincronização entre janelas: mantém a aba aberta nesta janela.
      return { ...action.state, activeTab: state.activeTab };
    default:
      return state;
  }
}

/**
 * Estado global persistido automaticamente a cada alteração e sincronizado
 * entre janelas/abas do navegador abertas no mesmo aparelho.
 */
export function usePersistentStore(onSaveError) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const lastSaved = useRef(null);
  const errorRef = useRef(onSaveError);
  errorRef.current = onSaveError;

  useEffect(() => {
    const json = JSON.stringify(state);
    if (json === lastSaved.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, json);
      lastSaved.current = json;
    } catch {
      errorRef.current?.();
    }
  }, [state]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY || event.newValue == null) return;
      try {
        lastSaved.current = event.newValue;
        dispatch({ type: 'replace', state: sanitize(JSON.parse(event.newValue)) });
      } catch { /* ignora dados inválidos */ }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return [state, dispatch];
}
