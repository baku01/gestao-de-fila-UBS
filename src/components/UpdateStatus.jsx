import { useState } from 'react';
import { BUILD_ID, checkForUpdate, updatesSupported } from '../lib/update.js';
import { Icon } from './Icon.jsx';

const MESSAGES = {
  checking: 'Procurando atualização…',
  current: 'Você já está na versão mais recente.',
  installing: 'Atualizando… o app vai reiniciar. Seus nomes continuam salvos.',
  offline: 'Sem conexão para verificar. Tente novamente com internet.',
  unsupported: 'Atualização automática indisponível neste modo.',
};

const buildLabel = new Date(BUILD_ID).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Rodapé: versão instalada e botão para forçar a busca por atualização. */
export function UpdateStatus() {
  const [status, setStatus] = useState(null);

  const onCheck = async () => {
    setStatus('checking');
    setStatus(await checkForUpdate());
  };

  return (
    <div className="app-version">
      <p className="app-version__text">Versão de {buildLabel}</p>
      {updatesSupported ? (
        <button className="btn btn--ghost btn--compact" type="button" disabled={status === 'checking' || status === 'installing'} onClick={onCheck}>
          <Icon name="refresh" />
          <span>Verificar atualizações</span>
        </button>
      ) : null}
      <p className="app-version__status" role="status">{status ? MESSAGES[status] : ''}</p>
    </div>
  );
}

/** Aviso fixo quando há versão nova, mas o usuário está no meio de algo. */
export function UpdateBanner({ onUpdate }) {
  return (
    <div className="toast-region toast-region--update" role="status">
      <div className="toast">
        <p className="toast__msg">Nova versão disponível. Seus nomes continuam salvos.</p>
        <button className="toast__action" type="button" onClick={onUpdate}>Atualizar</button>
      </div>
    </div>
  );
}
