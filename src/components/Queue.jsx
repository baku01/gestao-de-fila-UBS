import { forwardRef, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { collator, countText } from '../lib/constants.js';
import { Icon } from './Icon.jsx';

/* Elementos marcados com data-no-dnd (ex.: botão de opções) não iniciam o arrastar. */
const startsDrag = (event) => !(event.target instanceof Element && event.target.closest('[data-no-dnd]'));

class AppMouseSensor extends MouseSensor {
  static activators = [{ eventName: 'onMouseDown', handler: ({ nativeEvent }) => nativeEvent.button === 0 && startsDrag(nativeEvent) }];
}
class AppTouchSensor extends TouchSensor {
  static activators = [{ eventName: 'onTouchStart', handler: ({ nativeEvent }) => startsDrag(nativeEvent) }];
}

const LONG_PRESS_MS = 300;

export function Queue({ tab, queue, view, onChangeView, onReorder, onOpenPerson, highlightId, announce }) {
  const isAlpha = view === 'alpha';
  const [activeId, setActiveId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [pressingId, setPressingId] = useState(null);

  const sensors = useSensors(
    // Mouse: segurar o botão e arrastar.
    useSensor(AppMouseSensor, { activationConstraint: { distance: 5 } }),
    // Toque: pressionar e segurar (long press) antes de arrastar; mover o dedo antes disso rola a página.
    useSensor(AppTouchSensor, { activationConstraint: { delay: LONG_PRESS_MS, tolerance: 8 } }),
  );

  const ids = useMemo(() => queue.map((p) => p.id), [queue]);
  const manualPos = useMemo(() => new Map(queue.map((p, i) => [p.id, i + 1])), [queue]);

  // Numeração ao vivo durante o arrastar (mostra onde o item vai ficar).
  const livePos = useMemo(() => {
    if (!activeId || !overId) return manualPos;
    const from = ids.indexOf(activeId);
    const to = ids.indexOf(overId);
    if (from < 0 || to < 0) return manualPos;
    return new Map(arrayMove(ids, from, to).map((id, i) => [id, i + 1]));
  }, [activeId, overId, ids, manualPos]);

  const displayed = useMemo(
    () => (isAlpha ? [...queue].sort((a, b) => collator.compare(a.name, b.name)) : queue),
    [isAlpha, queue],
  );

  const nameOf = (id) => queue.find((p) => p.id === id)?.name ?? '';
  const resetDrag = () => { setActiveId(null); setOverId(null); setPressingId(null); };

  const handleDragEnd = ({ active, over }) => {
    resetDrag();
    if (!over || active.id === over.id) return;
    onReorder(ids.indexOf(active.id), ids.indexOf(over.id));
  };

  const handleKeyMove = (personId, delta) => {
    const from = ids.indexOf(personId);
    const to = from + delta;
    if (to < 0 || to >= ids.length) return;
    onReorder(from, to);
    announce(`${nameOf(personId)} agora está na posição ${to + 1} de ${ids.length}.`);
  };

  const activePerson = activeId ? queue.find((p) => p.id === activeId) : null;

  let hint = null;
  if (queue.length > 0 && isAlpha) {
    hint = 'Ordem alfabética apenas para consulta: os números mostram a ordem de chegada. Para reordenar, volte para “Chegada”.';
  } else if (queue.length > 1) {
    hint = 'Segure um nome e arraste para mudar a ordem (no toque, pressione por um instante antes de arrastar).';
  }

  const announcements = {
    onDragStart: ({ active }) => `${nameOf(active.id)} levantado. Posição ${manualPos.get(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} sobre a posição ${ids.indexOf(over.id) + 1}.` : `${nameOf(active.id)} fora da lista.`),
    onDragEnd: ({ active, over }) => (over ? `${nameOf(active.id)} solto na posição ${ids.indexOf(over.id) + 1}.` : `${nameOf(active.id)} solto.`),
    onDragCancel: ({ active }) => `Movimento cancelado. ${nameOf(active.id)} voltou à posição ${manualPos.get(active.id)}.`,
  };

  return (
    <section className="queue" id="queuePanel" role="tabpanel" aria-labelledby={`tab-${tab.id}`} style={{ '--tab-color': `var(--tab-${tab.id})` }}>
      <div className="queue__head">
        <h2 className="queue__title" id="queueTitle">{tab.label}</h2>
        <p className="queue__count">{countText(queue.length)}</p>
      </div>

      <div className="queue__toolbar">
        <span className="queue__toolbar-label" id="sortLabel">Ordenar por</span>
        <div className="segmented" role="group" aria-labelledby="sortLabel">
          <button className="segmented__btn" type="button" aria-pressed={!isAlpha} onClick={() => onChangeView('manual')}>
            <Icon name="list" />
            <span>Chegada</span>
          </button>
          <button className="segmented__btn" type="button" aria-pressed={isAlpha} onClick={() => onChangeView('alpha')}>
            <Icon name="az" />
            <span>A–Z</span>
          </button>
        </div>
      </div>

      {hint ? (
        <p className="queue__hint">
          <Icon name="info" />
          <span>{hint}</span>
        </p>
      ) : null}

      {queue.length === 0 ? (
        <div className="empty">
          <span className="empty__icon" aria-hidden="true"><Icon name="users" /></span>
          <p className="empty__title">Nenhuma pessoa nesta fila</p>
          <p className="empty__text">Cadastre um nome acima para começar a organizar a ordem de chegada.</p>
        </div>
      ) : isAlpha ? (
        <ol className="list" data-view="alpha" aria-labelledby="queueTitle">
          {displayed.map((person) => (
            <QueueItem
              key={person.id}
              person={person}
              position={manualPos.get(person.id)}
              isNew={person.id === highlightId}
              onOpen={onOpenPerson}
            />
          ))}
        </ol>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
          autoScroll={{ threshold: { x: 0, y: 0.18 }, acceleration: 12 }}
          accessibility={{
            announcements,
            screenReaderInstructions: { draggable: 'Para reordenar com o teclado, foque a alça e use as setas para cima e para baixo.' },
          }}
          onDragPending={({ id }) => setPressingId(id)}
          onDragAbort={() => setPressingId(null)}
          onDragStart={({ active }) => {
            // Com o teclado aberto, o navegador rolaria a página de volta ao campo
            // focado no meio do arrasto. Tirar o foco fecha o teclado e evita o salto.
            const focused = document.activeElement;
            if (focused instanceof HTMLInputElement || focused instanceof HTMLSelectElement) focused.blur();
            setPressingId(null);
            setActiveId(active.id);
            setOverId(active.id);
            try { navigator.vibrate?.(15); } catch { /* sem vibração */ }
          }}
          onDragOver={({ over }) => setOverId(over?.id ?? null)}
          onDragEnd={handleDragEnd}
          onDragCancel={resetDrag}
        >
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <ol className="list" data-view="manual" aria-labelledby="queueTitle">
              {queue.map((person) => (
                <SortableQueueItem
                  key={person.id}
                  person={person}
                  position={livePos.get(person.id)}
                  isNew={person.id === highlightId}
                  isPressing={person.id === pressingId}
                  onOpen={onOpenPerson}
                  onKeyMove={handleKeyMove}
                />
              ))}
            </ol>
          </SortableContext>
          <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }} zIndex={1000}>
            {activePerson ? (
              <QueueItem as="div" person={activePerson} position={livePos.get(activePerson.id)} withHandle lifted />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}
    </section>
  );
}

function SortableQueueItem({ person, position, isNew, isPressing, onOpen, onKeyMove }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: person.id });
  return (
    <QueueItem
      ref={setNodeRef}
      person={person}
      position={position}
      isNew={isNew}
      withHandle
      isPlaceholder={isDragging}
      isPressing={isPressing}
      onOpen={onOpen}
      onKeyMove={onKeyMove}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      dragListeners={listeners}
    />
  );
}

export const QueueItem = forwardRef(function QueueItem(
  { as: Tag = 'li', person, position, isNew, withHandle, lifted, isPlaceholder, isPressing, onOpen, onKeyMove, style, dragListeners },
  ref,
) {
  const className = [
    'item',
    position === 1 && 'item--first',
    isNew && 'item--new',
    isPressing && 'item--pressing',
    isPlaceholder && 'item--placeholder',
    lifted && 'item--lifted',
  ].filter(Boolean).join(' ');

  return (
    <Tag
      ref={ref}
      className={className}
      style={style}
      aria-hidden={lifted || undefined}
      onContextMenu={withHandle ? (event) => event.preventDefault() : undefined}
      {...dragListeners}
    >
      {withHandle ? (
        <button
          className="item__handle"
          type="button"
          aria-label={`Reordenar ${person.name}, posição ${position}. Use as setas para cima e para baixo.`}
          tabIndex={lifted ? -1 : 0}
          onKeyDown={(event) => {
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              onKeyMove?.(person.id, event.key === 'ArrowUp' ? -1 : 1);
            }
          }}
        >
          <Icon name="grip" />
        </button>
      ) : null}
      <span className="item__pos">
        <span className="visually-hidden">Posição </span>
        {position}
      </span>
      <span className="item__name">{person.name}</span>
      <button
        className="btn btn--ghost btn--icon item__more"
        type="button"
        data-no-dnd
        aria-haspopup="dialog"
        aria-label={`Opções para ${person.name}`}
        tabIndex={lifted ? -1 : 0}
        onClick={() => onOpen?.(person.id)}
      >
        <Icon name="more" />
      </button>
    </Tag>
  );
});
