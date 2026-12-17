import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { InstallGate } from './components/InstallGate.jsx';
import { isInstalledApp, onDisplayModeChange } from './lib/install.js';
import './styles.css';

/**
 * O app só abre instalado. Aberto como site, mostra apenas a tela de instalação:
 * o App (e com ele a leitura/gravação dos dados) nem é carregado.
 */
function Root() {
  const [installed, setInstalled] = useState(isInstalledApp);
  useEffect(() => onDisplayModeChange(() => setInstalled(isInstalledApp())), []);
  return installed ? <App /> : <InstallGate />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);

// O service worker é registrado e atualizado em src/lib/update.js (iniciado pelo App ou pela tela de instalação).
