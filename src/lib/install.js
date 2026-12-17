/**
 * O app só funciona instalado (aberto pelo ícone na tela inicial).
 *
 * Aberto como site no navegador, ele mostra apenas a tela de instalação e não lê
 * nem grava nenhum dado: assim nada do que a pessoa digitar fica salvo no navegador.
 */

const STANDALONE_MODES = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'];
const modeQueries = STANDALONE_MODES.map((mode) => window.matchMedia(`(display-mode: ${mode})`));

/** true quando o app foi aberto instalado (ícone da tela inicial / janela de app). */
export function isInstalledApp() {
  if (modeQueries.some((query) => query.matches)) return true;
  if (window.navigator.standalone === true) return true; // iPhone/iPad (Safari)
  if (document.referrer.startsWith('android-app://')) return true; // Android (TWA)
  // Só no desenvolvimento: http://localhost:5173/?app abre o app no navegador.
  return import.meta.env.DEV && new URLSearchParams(window.location.search).has('app');
}

/** Avisa quando o modo de exibição muda (ex.: a aba passa a ser janela do app). */
export function onDisplayModeChange(callback) {
  modeQueries.forEach((query) => query.addEventListener?.('change', callback));
  return () => modeQueries.forEach((query) => query.removeEventListener?.('change', callback));
}

/** 'ios' | 'android' | 'desktop' */
export function detectPlatform() {
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOs) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

/* O navegador pode oferecer a instalação antes de o React montar: guardamos o evento já aqui. */
let deferredPrompt = null;
let installed = false;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredPrompt = event;
  notify();
});
window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  installed = true;
  notify();
});

export function installState() {
  return { canPrompt: Boolean(deferredPrompt), installed };
}

export function subscribeInstall(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Espera o navegador liberar a instalação direta (até `ms`). */
export function waitForPrompt(ms = 3000) {
  if (deferredPrompt) return Promise.resolve(true);
  return new Promise((resolve) => {
    const done = (ok) => { clearTimeout(timer); listeners.delete(check); resolve(ok); };
    const check = () => { if (deferredPrompt) done(true); };
    const timer = setTimeout(() => done(Boolean(deferredPrompt)), ms);
    listeners.add(check);
  });
}

/**
 * Abre a janela de instalação do navegador.
 * @returns 'accepted' | 'dismissed' | 'retry' (o navegador recusou abrir; tocar de novo funciona) | 'unavailable'
 */
export async function promptInstall() {
  const event = deferredPrompt;
  if (!event) return 'unavailable';
  try {
    await event.prompt();
  } catch {
    // Ex.: o toque "expirou" enquanto esperávamos o navegador. O evento continua válido para o próximo toque.
    notify();
    return 'retry';
  }
  deferredPrompt = null;
  const choice = await event.userChoice.catch(() => null);
  if (choice?.outcome === 'accepted') installed = true;
  notify();
  return choice?.outcome ?? 'dismissed';
}
