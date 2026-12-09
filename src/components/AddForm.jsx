import { useEffect, useRef, useState } from 'react';
import { MAX_NAME_LENGTH, TABS, cleanName, getTab } from '../lib/constants.js';
import { Icon } from './Icon.jsx';

export function AddForm({ activeTab, onAdd }) {
  const [name, setName] = useState('');
  const [target, setTarget] = useState(activeTab);
  const inputRef = useRef(null);

  // O destino acompanha a aba aberta; o usuário pode trocar antes de adicionar.
  useEffect(() => setTarget(activeTab), [activeTab]);

  const canAdd = cleanName(name).length > 0;

  const submit = (event) => {
    event.preventDefault();
    if (!canAdd) return;
    onAdd(cleanName(name), target);
    setName('');
    inputRef.current?.focus();
  };

  return (
    <section className="card add-card" aria-labelledby="addTitle">
      <h2 className="visually-hidden" id="addTitle">Cadastrar pessoa</h2>
      <form className="add-form" autoComplete="off" noValidate onSubmit={submit}>
        <div className="field add-form__name">
          <label className="field__label" htmlFor="nameInput">Nome da pessoa</label>
          <input
            ref={inputRef}
            className="input"
            id="nameInput"
            name="name"
            type="text"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            maxLength={MAX_NAME_LENGTH}
            placeholder="Digite o nome"
            enterKeyHint="done"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="field add-form__tab">
          <label className="field__label" htmlFor="tabSelect">Fila de destino</label>
          <div className="select-wrap">
            <span className="input select-display" aria-hidden="true" style={{ '--tab-color': `var(--tab-${target})` }}>
              <span className="tab__dot" />
              <span>{getTab(target).label}</span>
            </span>
            <select className="select-native" id="tabSelect" value={target} onChange={(event) => setTarget(event.target.value)}>
              {TABS.map((tab) => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
            </select>
          </div>
        </div>
        <button className="btn btn--primary add-form__submit" type="submit" disabled={!canAdd}>
          <Icon name="plus" />
          <span>Adicionar</span>
        </button>
      </form>
    </section>
  );
}
