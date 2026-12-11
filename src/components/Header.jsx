import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TABS, countText } from '../lib/constants.js';
import { formatBR } from '../lib/date.js';
import { Icon } from './Icon.jsx';
import crest from '../assets/brasao-monte-aprazivel.jpg';

export function Header({ dateISO, isManualDate, onOpenDate, activeTab, counts, onSelectTab, installPrompt, onInstall }) {
  const headerRef = useRef(null);

  // Publica a altura do cabeçalho fixo (usada em scroll-padding-top).
  useEffect(() => {
    const el = headerRef.current;
    const update = () => document.documentElement.style.setProperty('--header-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header className="app-header" id="appHeader" ref={headerRef}>
      <div className="app-header__bar container">
        <img className="brand__crest" src={crest} alt="Brasão de Monte Aprazível" width="44" height="44" decoding="async" />
        <div className="brand">
          <p className="brand__name">Gestão de fila UBS</p>
          <button
            className="date-button"
            type="button"
            aria-haspopup="dialog"
            aria-label={`Data: ${formatBR(dateISO)}${isManualDate ? ' (escolhida manualmente)' : ''}. Toque para alterar.`}
            onClick={onOpenDate}
          >
            <time className="date-button__value" dateTime={dateISO}>{formatBR(dateISO)}</time>
            <span className="date-button__label" data-manual={isManualDate || undefined}>
              {isManualDate ? 'Data escolhida' : 'Hoje'}
            </span>
            <Icon name="calendar" className="icon date-button__icon" />
          </button>
        </div>
        {installPrompt ? (
          <button className="btn btn--secondary btn--compact install-button" type="button" onClick={onInstall} aria-label="Instalar app">
            <Icon name="download" />
            <span className="install-button__text" aria-hidden="true">Instalar</span>
          </button>
        ) : null}
      </div>
      <Tabs activeTab={activeTab} counts={counts} onSelect={onSelectTab} />
    </header>
  );
}

function Tabs({ activeTab, counts, onSelect }) {
  const scrollerRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdges((prev) => {
      const next = { left: el.scrollLeft > 2, right: el.scrollLeft < max - 2 };
      return prev.left === next.left && prev.right === next.right ? prev : next;
    });
  }, []);

  useEffect(() => {
    updateEdges();
    const el = scrollerRef.current;
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateEdges]);

  // Mantém a aba ativa visível na rolagem horizontal.
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    const tab = el?.querySelector('[aria-selected="true"]');
    if (!tab) return;
    const pad = 24;
    const left = tab.offsetLeft - pad;
    const right = tab.offsetLeft + tab.offsetWidth + pad - el.clientWidth;
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (el.scrollLeft > left) el.scrollTo({ left: Math.max(0, left), behavior });
    else if (el.scrollLeft < right) el.scrollTo({ left: right, behavior });
  }, [activeTab]);

  const onKeyDown = (event) => {
    const index = TABS.findIndex((t) => t.id === activeTab);
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    if (next == null) return;
    event.preventDefault();
    onSelect(TABS[next].id);
    requestAnimationFrame(() => document.getElementById(`tab-${TABS[next].id}`)?.focus());
  };

  return (
    <nav className={`tabs${edges.left ? ' tabs--more-left' : ''}${edges.right ? ' tabs--more-right' : ''}`} aria-label="Filas">
      <div className="tabs__scroller container" role="tablist" aria-label="Filas" ref={scrollerRef} onScroll={updateEdges} onKeyDown={onKeyDown}>
        {TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              className="tab"
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="queuePanel"
              tabIndex={selected ? 0 : -1}
              style={{ '--tab-color': `var(--tab-${tab.id})` }}
              onClick={() => onSelect(tab.id)}
            >
              <span className="tab__dot" aria-hidden="true" />
              <span className="tab__label">
                {(tab.lines ?? [tab.label]).map((line, i) => (
                  <span key={line} className="tab__line">{i > 0 ? ' ' : null}{line}</span>
                ))}
              </span>
              <span className="tab__count" aria-hidden="true">{counts[tab.id]}</span>
              <span className="visually-hidden">, {countText(counts[tab.id])}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
