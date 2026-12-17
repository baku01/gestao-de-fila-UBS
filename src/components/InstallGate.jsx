import { useEffect, useState, useSyncExternalStore } from 'react';
import { detectPlatform, installState, promptInstall, subscribeInstall, waitForPrompt } from '../lib/install.js';
import { startUpdates } from '../lib/update.js';
import { Icon } from './Icon.jsx';
import crest from '../assets/brasao-monte-aprazivel.jpg';

const ICON_NAME = 'Chegada'; // short_name do manifest: nome do ícone na tela inicial

let snapshot = installState();
const getSnapshot = () => {
  const next = installState();
  if (next.canPrompt !== snapshot.canPrompt || next.installed !== snapshot.installed) snapshot = next;
  return snapshot;
};

/**
 * O iPhone/iPad não permite instalar por botão (regra da Apple): só pelo Compartilhar do Safari.
 * Nos demais, o botão abre direto a janela de instalação do navegador.
 */
const IOS_STEPS = [
  <>Toque em <strong>Compartilhar</strong> (quadrado com seta para cima) na barra do Safari.</>,
  <>Escolha <strong>Adicionar à Tela de Início</strong> e toque em <strong>Adicionar</strong>.</>,
];

/**
 * Tela mostrada quando o app é aberto como site (no navegador): ele só funciona instalado.
 * Aqui nada é lido nem gravado; os nomes só existem dentro do app instalado.
 */
export function InstallGate() {
  const { canPrompt, installed } = useSyncExternalStore(subscribeInstall, getSnapshot);
  const [platform] = useState(detectPlatform);
  const [dismissed, setDismissed] = useState(false);
  const [help, setHelp] = useState(null); // null | 'ios' | 'retry' | 'unavailable'
  const [busy, setBusy] = useState(false);

  // Mantém o service worker: o app instalado precisa dele para abrir offline e se atualizar.
  useEffect(() => startUpdates(() => window.location.reload()), []);

  // Abre direto a janela de instalação do navegador. Se ela ainda não estiver pronta
  // (a página acabou de abrir), espera alguns segundos por ela antes de desistir.
  const install = async () => {
    if (platform === 'ios') {
      setHelp('ios');
      return;
    }
    setDismissed(false);
    setHelp(null);
    if (!canPrompt) {
      setBusy(true);
      const ready = await waitForPrompt(3000);
      setBusy(false);
      if (!ready) {
        setHelp('unavailable');
        return;
      }
    }
    const outcome = await promptInstall();
    setDismissed(outcome === 'dismissed');
    if (outcome === 'retry') setHelp('retry');
    else if (outcome === 'unavailable') setHelp('unavailable');
  };

  return (
    <main className="install-gate">
      <div className="install-gate__card">
        <img className="install-gate__crest" src={crest} alt="Brasão de Monte Aprazível" width="88" height="88" />
        <p className="install-gate__eyebrow">Gestão de fila UBS</p>

        {installed ? (
          <>
            <h1 className="install-gate__title">App instalado</h1>
            <p className="install-gate__text">
              Feche esta página e abra o app pelo ícone <strong>{ICON_NAME}</strong> na tela inicial.
            </p>
          </>
        ) : (
          <>
            <h1 className="install-gate__title">Instale o app para usar</h1>
            <p className="install-gate__text">
              A Gestão de fila UBS só funciona instalada no aparelho. Assim os nomes das filas ficam guardados apenas
              dentro do app, e nada fica salvo no navegador.
            </p>

            <button className="btn btn--primary btn--block install-gate__cta" type="button" aria-busy={busy} disabled={busy} onClick={install}>
              <Icon name="download" />
              <span>{busy ? 'Preparando…' : 'Instalar app'}</span>
            </button>

            {help === 'ios' ? (
              <ol className="install-gate__steps">
                {IOS_STEPS.map((step, index) => <li key={index}>{step}</li>)}
              </ol>
            ) : null}

            <p className="install-gate__hint" role="status">
              {dismissed
                ? 'A instalação foi cancelada. Toque em Instalar app quando quiser continuar.'
                : help === 'retry'
                  ? 'O navegador está pronto. Toque em Instalar app de novo.'
                  : help === 'unavailable'
                  ? 'Este navegador não liberou a instalação. Abra o link no Chrome (Android) ou no Edge e toque em Instalar app de novo.'
                  : ''}
            </p>
            <p className="install-gate__hint">
              Já instalou? Abra pelo ícone <strong>{ICON_NAME}</strong> na tela inicial.
            </p>
          </>
        )}

        <p className="install-gate__privacy">
          <Icon name="lock" />
          Os dados ficam salvos somente no aparelho. Nada é enviado para a internet.
        </p>
      </div>
    </main>
  );
}
