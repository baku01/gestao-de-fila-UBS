import { useState } from 'react';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

/** O aparelho consegue compartilhar arquivos (WhatsApp, e-mail, Drive…)? */
function canShareFile(file) {
  try {
    return Boolean(navigator.canShare?.({ files: [file] }));
  } catch {
    return false;
  }
}

/**
 * Depois de gerar o PDF: compartilhar (WhatsApp…) ou baixar.
 * O compartilhamento precisa de um toque da pessoa (regra dos navegadores),
 * por isso o PDF é gerado antes e esta janela oferece os botões.
 */
export function PdfReadyDialog({ pdf, onDownload, onClose, onError }) {
  return (
    <Dialog open={Boolean(pdf)} onClose={onClose} aria-labelledby="pdfReadyTitle" aria-describedby="pdfReadyText">
      {pdf ? <PdfReady pdf={pdf} onDownload={onDownload} onClose={onClose} onError={onError} /> : null}
    </Dialog>
  );
}

function PdfReady({ pdf, onDownload, onClose, onError }) {
  const [file] = useState(() => new File([pdf.blob], pdf.filename, { type: 'application/pdf' }));
  const [shareable] = useState(() => canShareFile(file));
  const [sharing, setSharing] = useState(false);

  const share = async () => {
    setSharing(true);
    try {
      await navigator.share({ files: [file], title: pdf.title });
      onClose();
    } catch (error) {
      if (error?.name !== 'AbortError') onError?.();
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="dialog__inner pdf-ready">
      <span className="dialog__icon dialog__icon--primary" aria-hidden="true"><Icon name="pdf" /></span>
      <h2 className="dialog__title" id="pdfReadyTitle">PDF pronto</h2>
      <p className="dialog__text" id="pdfReadyText">
        {pdf.title}. {shareable ? 'Envie pelo WhatsApp (ou outro app) ou baixe o arquivo.' : 'Baixe o arquivo para enviar depois.'}
      </p>
      <p className="pdf-ready__file">{pdf.filename}</p>
      <div className="pdf-ready__actions">
        {shareable ? (
          <button className="btn btn--primary btn--block" type="button" onClick={share} disabled={sharing} autoFocus>
            <Icon name="share" />
            <span>Compartilhar (WhatsApp…)</span>
          </button>
        ) : null}
        <button className={`btn ${shareable ? 'btn--secondary' : 'btn--primary'} btn--block`} type="button" onClick={onDownload} autoFocus={!shareable}>
          <Icon name="download" />
          <span>Baixar PDF</span>
        </button>
        <button className="btn btn--ghost btn--block" type="button" onClick={onClose}>Fechar</button>
      </div>
    </div>
  );
}
