/**
 * Atualização do app instalado (PWA).
 *
 * - Procura versão nova ao abrir, ao voltar para o app, ao voltar a internet
 *   e a cada 15 minutos.
 * - Quando a versão nova assume, o service worker avisa a página (SW_ACTIVATED).
 * - Os dados das pessoas ficam em localStorage: atualizar NÃO apaga nada.
 */
export const BUILD_ID = __BUILD_ID__;
export const updatesSupported = import.meta.env.PROD && 'serviceWorker' in navigator;

const AUTO_CHECK_MS = 15 * 60_000;
const MIN_GAP_MS = 30_000;

let registration = null;
let manualPending = false;
let lastCheck = 0;

async function runCheck() {
  if (!registration) return 'unsupported';
  lastCheck = Date.now();
  try {
    await registration.update();
  } catch {
    return 'offline';
  }
  return registration.installing || registration.waiting ? 'installing' : 'current';
}

/** Verificação pedida pelo usuário. Se houver versão nova, a página recarrega sozinha. */
export async function checkForUpdate() {
  manualPending = true;
  const result = await runCheck();
  if (result !== 'installing') manualPending = false;
  return result;
}

/**
 * @param {(info: { manual: boolean }) => void} onUpdateReady chamada quando uma versão nova já está ativa
 * @returns {() => void} desfaz os ouvintes
 */
export function startUpdates(onUpdateReady) {
  if (!updatesSupported) return () => {};

  const onMessage = (event) => {
    const data = event.data;
    if (data?.type !== 'SW_ACTIVATED' || data.build === BUILD_ID) return; // mesma versão: nada a fazer
    const manual = manualPending;
    manualPending = false;
    onUpdateReady({ manual });
  };
  navigator.serviceWorker.addEventListener('message', onMessage);

  const maybeCheck = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > MIN_GAP_MS) runCheck();
  };
  const timer = setInterval(maybeCheck, AUTO_CHECK_MS);
  document.addEventListener('visibilitychange', maybeCheck);
  window.addEventListener('online', maybeCheck);
  window.addEventListener('focus', maybeCheck);

  let cancelled = false;
  const register = () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        if (cancelled) return;
        registration = reg;
        runCheck();
      })
      .catch(() => {});
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });

  return () => {
    cancelled = true;
    clearInterval(timer);
    navigator.serviceWorker.removeEventListener('message', onMessage);
    document.removeEventListener('visibilitychange', maybeCheck);
    window.removeEventListener('online', maybeCheck);
    window.removeEventListener('focus', maybeCheck);
  };
}

/** Há algo sendo digitado/aberto? Então não recarregamos sozinhos. */
export function isUserBusy() {
  if (document.querySelector('dialog[open]')) return true;
  if (document.querySelector('.item--lifted, .item--placeholder')) return true;
  const el = document.activeElement;
  if (el?.matches?.('input, textarea') && el.value) return true;
  const name = document.getElementById('nameInput');
  return Boolean(name?.value);
}
