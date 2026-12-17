import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TABS, getTab, uid } from './lib/constants.js';
import { formatBR, todayISO, useToday } from './lib/date.js';
import { findPerson, usePersistentStore } from './lib/store.js';
import { Header } from './components/Header.jsx';
import { AddForm } from './components/AddForm.jsx';
import { Queue } from './components/Queue.jsx';
import { ConfirmClearDialog, DateDialog, PersonDialog } from './components/Dialogs.jsx';
import { PdfReadyDialog } from './components/PdfReadyDialog.jsx';
import { ToastRegion, useToast } from './components/Toast.jsx';
import { Icon } from './components/Icon.jsx';
import { UpdateBanner, UpdateStatus } from './components/UpdateStatus.jsx';
import { isUserBusy, startUpdates } from './lib/update.js';

export default function App() {
  const { toast, show: showToast, hide: hideToast } = useToast();
  const [state, dispatch] = usePersistentStore(() => showToast('Não foi possível salvar neste aparelho (armazenamento cheio ou bloqueado).'));
  const today = useToday();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [personId, setPersonId] = useState(null);
  const [highlightId, setHighlightId] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdf, setPdf] = useState(null); // PDF gerado aguardando: compartilhar ou baixar
  const [updateReady, setUpdateReady] = useState(false);
  const highlightTimer = useRef(0);

  const activeTab = getTab(state.activeTab);
  const isManualDate = state.date.mode === 'manual';
  const dateISO = isManualDate ? state.date.value : today;
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, state.queues[t.id].length])), [state.queues]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const announce = useCallback((text) => {
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(text));
  }, []);

  // Desfazer: guarda uma cópia das filas antes da alteração.
  const undoable = (message) => {
    const snapshot = state.queues;
    showToast(message, { label: 'Desfazer', onClick: () => dispatch({ type: 'restoreQueues', queues: snapshot }) });
  };

  // Instalação (Android/desktop). No iOS: Compartilhar → Adicionar à Tela de Início.
  useEffect(() => {
    const onPrompt = (event) => { event.preventDefault(); setInstallPrompt(event); };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Versão nova: recarrega sozinho se não houver nada em andamento; senão avisa.
  // Os nomes ficam em localStorage e sobrevivem à atualização.
  useEffect(() => startUpdates(({ manual }) => {
    if (manual || !isUserBusy()) window.location.reload();
    else setUpdateReady(true);
  }), []);

  useEffect(() => () => clearTimeout(highlightTimer.current), []);

  const handleAdd = (name, tabId) => {
    const id = uid();
    dispatch({ type: 'add', id, name, tabId });
    clearTimeout(highlightTimer.current);
    setHighlightId(id);
    highlightTimer.current = setTimeout(() => setHighlightId(null), 1400);
    navigator.storage?.persist?.().catch(() => {});
    const position = state.queues[tabId].length + 1;
    if (tabId === state.activeTab) {
      showToast(`${name} adicionado(a) na posição ${position}.`);
    } else {
      showToast(`${name} adicionado(a) em ${getTab(tabId).label} (posição ${position}).`, {
        label: 'Ver fila',
        onClick: () => dispatch({ type: 'setActiveTab', tabId }),
      });
    }
  };

  const personInfo = useMemo(() => {
    if (!personId) return null;
    const found = findPerson(state, personId);
    return found ? { person: found.person, tab: getTab(found.tabId), position: found.index + 1 } : null;
  }, [personId, state]);

  const closePerson = () => setPersonId(null);

  // PDF: filas na ordem das abas (módulo carregado só quando usado).
  // Depois de gerado, abre a janela "PDF pronto": compartilhar (WhatsApp…) ou baixar.
  const handleExportPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    try {
      const { createQueuesPdf } = await import('./lib/pdf.js');
      const blob = await createQueuesPdf({ tabs: TABS, queues: state.queues, dateISO });
      setPdf({ blob, filename: `gestao-de-fila-ubs-${dateISO}.pdf`, title: `Lista de ${formatBR(dateISO)}` });
    } catch (error) {
      console.error(error);
      showToast('Não foi possível gerar o PDF. Tente novamente.');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    const { downloadBlob } = await import('./lib/pdf.js');
    downloadBlob(pdf.blob, pdf.filename);
    setPdf(null);
    showToast('PDF baixado.');
  };

  return (
    <>
      <a className="skip-link" href="#nameInput">Ir para o cadastro</a>
      <Header
        dateISO={dateISO}
        isManualDate={isManualDate}
        onOpenDate={() => setDateOpen(true)}
        activeTab={activeTab.id}
        counts={counts}
        onSelectTab={(tabId) => dispatch({ type: 'setActiveTab', tabId })}
        installPrompt={installPrompt}
        onInstall={async () => {
          const prompt = installPrompt;
          setInstallPrompt(null);
          prompt?.prompt();
          await prompt?.userChoice.catch(() => {});
        }}
      />

      <main className="main container" id="main">
        <AddForm activeTab={activeTab.id} onAdd={handleAdd} />

        <Queue
          key={activeTab.id}
          tab={activeTab}
          queue={state.queues[activeTab.id]}
          view={state.view[activeTab.id]}
          onChangeView={(view) => dispatch({ type: 'setView', tabId: activeTab.id, view })}
          onReorder={(from, to) => dispatch({ type: 'reorder', tabId: activeTab.id, from, to })}
          onOpenPerson={setPersonId}
          highlightId={highlightId}
          announce={announce}
        />

        <section className="export-zone" aria-labelledby="exportTitle">
          <div className="export-zone__text">
            <h2 className="export-zone__title" id="exportTitle">Lista em PDF</h2>
            <p className="export-zone__desc">Filas na ordem das abas (Coleta, HB, Recoleta…), nomes em ordem alfabética, total de pessoas e linha de coletas, faltas, SIS e PEC no final.</p>
          </div>
          <button className="btn btn--primary" type="button" aria-busy={pdfBusy} disabled={total === 0} onClick={handleExportPdf}>
            <Icon name="pdf" />
            <span>{pdfBusy ? 'Gerando…' : 'Gerar PDF'}</span>
          </button>
        </section>

        <section className="danger-zone" aria-labelledby="dangerTitle">
          <div className="danger-zone__text">
            <h2 className="danger-zone__title" id="dangerTitle">Limpar todas as filas</h2>
            <p className="danger-zone__desc">Apaga os nomes de todas as abas. As abas continuam disponíveis.</p>
          </div>
          <button className="btn btn--danger" type="button" aria-haspopup="dialog" disabled={total === 0} onClick={() => setConfirmOpen(true)}>
            <Icon name="trash" />
            <span>Limpar tudo</span>
          </button>
        </section>

        <footer className="app-footer">
          <Icon name="lock" />
          <p>Os dados ficam salvos somente neste aparelho. Nada é enviado para a internet. Funciona sem conexão.</p>
        </footer>
        <UpdateStatus />
      </main>

      {updateReady ? <UpdateBanner onUpdate={() => window.location.reload()} /> : null}

      <ToastRegion toast={toast} onHide={hideToast} />
      <div className="visually-hidden" aria-live="assertive" aria-atomic="true">{announcement}</div>

      <PdfReadyDialog
        pdf={pdf}
        onDownload={handleDownloadPdf}
        onClose={() => setPdf(null)}
        onError={() => showToast('Não foi possível compartilhar. Tente baixar o PDF.')}
      />

      <ConfirmClearDialog
        open={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          undoable('Todas as filas foram limpas.');
          dispatch({ type: 'clearAll' });
        }}
      />

      <PersonDialog
        info={personInfo}
        onClose={closePerson}
        onRename={(id, name) => {
          dispatch({ type: 'rename', id, name });
          closePerson();
          showToast('Nome atualizado.');
        }}
        onMove={(id, toTab) => {
          closePerson();
          undoable(`Movido(a) para o fim da fila ${getTab(toTab).label}.`);
          dispatch({ type: 'move', id, toTab });
        }}
        onRemove={(id) => {
          closePerson();
          undoable('Pessoa removida da fila.');
          dispatch({ type: 'remove', id });
        }}
      />

      <DateDialog
        open={dateOpen}
        currentISO={dateISO}
        onClose={() => setDateOpen(false)}
        onSave={(value) => {
          setDateOpen(false);
          dispatch({ type: 'setDate', value: value && value !== todayISO() ? value : null });
        }}
      />
    </>
  );
}
