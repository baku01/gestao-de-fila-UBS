import { useState } from 'react';
import { MAX_NAME_LENGTH, TABS, cleanName } from '../lib/constants.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

export function ConfirmClearDialog({ open, onCancel, onConfirm }) {
  return (
    <Dialog open={open} onClose={onCancel} role="alertdialog" aria-labelledby="confirmTitle" aria-describedby="confirmText">
      <div className="dialog__inner">
        <span className="dialog__icon dialog__icon--danger" aria-hidden="true"><Icon name="alert" /></span>
        <h2 className="dialog__title" id="confirmTitle">Limpar tudo?</h2>
        <p className="dialog__text" id="confirmText">Tem certeza? Isso apagará todos os nomes de todas as abas.</p>
        <div className="dialog__actions">
          <button className="btn btn--secondary" type="button" onClick={onCancel}>Cancelar</button>
          <button className="btn btn--danger" type="button" onClick={onConfirm}>
            <Icon name="trash" />
            <span>Apagar tudo</span>
          </button>
        </div>
      </div>
    </Dialog>
  );
}

/** Painel de ações de uma pessoa: editar nome, mover de fila, remover. */
export function PersonDialog({ info, onClose, onRename, onMove, onRemove }) {
  return (
    <Dialog open={Boolean(info)} onClose={onClose} className="dialog--sheet" aria-labelledby="personDialogTitle">
      {info ? <PersonDialogBody key={info.person.id} info={info} onClose={onClose} onRename={onRename} onMove={onMove} onRemove={onRemove} /> : null}
    </Dialog>
  );
}

function PersonDialogBody({ info, onClose, onRename, onMove, onRemove }) {
  const { person, tab, position } = info;
  const [name, setName] = useState(person.name);
  const [invalid, setInvalid] = useState(false);
  const cleaned = cleanName(name);
  const unchanged = cleaned === person.name;

  const submit = (event) => {
    event.preventDefault();
    if (!cleaned) { setInvalid(true); return; }
    if (unchanged) { onClose(); return; }
    onRename(person.id, cleaned);
  };

  return (
    <form className="dialog__inner" noValidate onSubmit={submit}>
      <div className="dialog__header">
        <div className="dialog__heading">
          <h2 className="dialog__title" id="personDialogTitle">Gerenciar pessoa</h2>
          <p className="dialog__meta">Posição {position} na fila {tab.label}</p>
        </div>
        <button className="btn btn--ghost btn--icon" type="button" aria-label="Fechar" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>

      <div className="dialog__section">
        <div className="field">
          <label className="field__label" htmlFor="editInput">Editar nome</label>
          <input
            className="input"
            id="editInput"
            type="text"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            maxLength={MAX_NAME_LENGTH}
            enterKeyHint="done"
            value={name}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? 'editError' : undefined}
            onChange={(event) => { setName(event.target.value); setInvalid(false); }}
          />
          {invalid ? <p className="field__error" id="editError">Digite um nome.</p> : null}
        </div>
        <button className="btn btn--primary btn--block" type="submit" disabled={!cleaned || unchanged}>
          <Icon name="check" />
          <span>Salvar nome</span>
        </button>
      </div>

      <div className="dialog__section">
        <h3 className="dialog__subtitle" id="moveTitle">Mover para outra fila</h3>
        <p className="dialog__hint">A pessoa entra no fim da fila escolhida.</p>
        <div className="move-list" role="group" aria-labelledby="moveTitle">
          {TABS.filter((t) => t.id !== tab.id).map((t) => (
            <button
              key={t.id}
              className="btn btn--secondary btn--block move-option"
              type="button"
              style={{ '--tab-color': `var(--tab-${t.id})` }}
              onClick={() => onMove(person.id, t.id)}
            >
              <span className="tab__dot" aria-hidden="true" />
              <span className="move-option__label">{t.label}</span>
              <Icon name="arrow" />
            </button>
          ))}
        </div>
      </div>

      <div className="dialog__section">
        <button className="btn btn--danger btn--block" type="button" onClick={() => onRemove(person.id)}>
          <Icon name="trash" />
          <span>Remover da fila</span>
        </button>
      </div>
    </form>
  );
}

export function DateDialog({ open, currentISO, onClose, onSave }) {
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="dateDialogTitle">
      {open ? <DateDialogBody currentISO={currentISO} onClose={onClose} onSave={onSave} /> : null}
    </Dialog>
  );
}

function DateDialogBody({ currentISO, onClose, onSave }) {
  const [value, setValue] = useState(currentISO);
  return (
    <form
      className="dialog__inner"
      noValidate
      onSubmit={(event) => { event.preventDefault(); if (value) onSave(value); }}
    >
      <div className="dialog__header">
        <h2 className="dialog__title" id="dateDialogTitle">Data exibida</h2>
        <button className="btn btn--ghost btn--icon" type="button" aria-label="Fechar" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <p className="dialog__text">Por padrão, o app mostra a data de hoje e atualiza sozinho. Escolha outra data apenas se precisar.</p>
      <div className="field">
        <label className="field__label" htmlFor="dateInput">Data</label>
        <input className="input" id="dateInput" type="date" required value={value} onChange={(event) => setValue(event.target.value)} />
      </div>
      <div className="dialog__actions">
        <button className="btn btn--secondary" type="button" onClick={() => onSave(null)}>Usar data de hoje</button>
        <button className="btn btn--primary" type="submit" disabled={!value}>Salvar data</button>
      </div>
    </form>
  );
}
