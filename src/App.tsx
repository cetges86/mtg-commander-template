import { useMemo, useState } from 'react';
import type { GroupBy, SortBy, ViewMode } from './types';
import { useDecks } from './useDecks';
import { validateDeck } from './lib/rules';
import { identityFilter } from './lib/scryfall';
import { DECK_SIZE } from './lib/template';
import { CommanderPanel } from './components/CommanderPanel';
import { CardSearch } from './components/CardSearch';
import { Board } from './components/Board';
import { Sidebar } from './components/Sidebar';
import { CardModal } from './components/CardModal';
import { ExportModal } from './components/ExportModal';
import { Icon } from './components/Icon';
import { DeckList } from './components/DeckList';

const GROUPS: { id: GroupBy; label: string }[] = [
  { id: 'template', label: 'Template' },
  { id: 'type', label: 'Card type' },
  { id: 'color', label: 'Color' },
  { id: 'mv', label: 'Mana value' },
];
const VIEWS: { id: ViewMode; label: string }[] = [
  { id: 'stacks', label: 'Stacks' },
  { id: 'grid', label: 'Grid' },
  { id: 'list', label: 'List' },
];

export default function App() {
  const api = useDecks();
  const { deck } = api;
  const [groupBy, setGroupBy] = useState<GroupBy>('template');
  const [sortBy, setSortBy] = useState<SortBy>('mv');
  const [view, setView] = useState<ViewMode>('stacks');
  const [showGhosts, setShowGhosts] = useState(true);
  const [openName, setOpenName] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [searchRequest, setSearchRequest] = useState<{ text: string; n: number }>();
  const runSearch = (text: string) => setSearchRequest((r) => ({ text, n: (r?.n ?? 0) + 1 }));

  const validation = useMemo(() => validateDeck(deck), [deck]);
  const inDeck = useMemo(() => new Map(deck.cards.map((c) => [c.card.name, c.qty])), [deck.cards]);

  const openEntry = openName ? deck.cards.find((c) => c.card.name === openName) : undefined;
  const openCommander = openName && !openEntry ? deck.commanders.find((c) => c.name === openName) : undefined;
  const closeModal = () => setOpenName(null);

  const total = validation.total;
  const totalState = total === DECK_SIZE ? 'ok' : total > DECK_SIZE ? 'over' : 'under';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="./favicon.svg" alt="" width={22} height={22} />
          <span>Commander Template</span>
        </div>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <div className="deck-controls">
          <label className="deck-switch">
            <select value={deck.id} onChange={(e) => api.selectDeck(e.target.value)} aria-label="Switch deck">
              {api.decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name || 'Untitled deck'}
                </option>
              ))}
            </select>
            <Icon name="chevron" size={14} />
          </label>
          <button className="btn ghost icon-only" onClick={api.createDeck} title="New deck" aria-label="New deck">
            <Icon name="plus" />
          </button>
          <button
            className="btn ghost icon-only"
            title="Delete deck"
            aria-label="Delete deck"
            onClick={() => confirm(`Delete "${deck.name}"? This can't be undone.`) && api.deleteDeck()}
          >
            <Icon name="trash" />
          </button>
        </div>
        <div className="top-right">
          <span className={`total total-${totalState}`} title="Commander decks are exactly 100 cards, including the commander">
            <span className="total-dot" />
            {total} / {DECK_SIZE}
          </span>
          <button className="btn primary" onClick={() => setExporting(true)}>
            <Icon name="export" /> Export
          </button>
        </div>
      </header>

      {api.saveFailed && (
        <div className="banner">Couldn't save to this browser's storage. Export your list to keep a copy.</div>
      )}

      <div className="layout">
        <main>
          <input
            className="deck-title"
            value={deck.name}
            placeholder="Untitled deck"
            onChange={(e) => api.renameDeck(e.target.value)}
            aria-label="Deck name"
          />
          <CommanderPanel
            key={`commander-${deck.id}`}
            commanders={deck.commanders}
            colorIdentity={validation.colorIdentity}
            flags={validation.flags}
            onSet={api.setCommander}
            onOpen={setOpenName}
            onSearch={runSearch}
          />

          <div className="add-cards">
            <CardSearch
              key={`search-${deck.id}`}
              baseQuery=""
              identityQuery={deck.commanders.length ? identityFilter(validation.colorIdentity) : undefined}
              placeholder="Add cards: search by name or Scryfall syntax"
              onPick={api.addCard}
              inDeck={inDeck}
              showCategory
              request={searchRequest}
            />
          </div>

          <div className="toolbar">
            <div className="control">
              <span className="control-label">Group</span>
              <div className="seg" role="group" aria-label="Group by">
                {GROUPS.map((g) => (
                  <button key={g.id} className={groupBy === g.id ? 'active' : ''} onClick={() => setGroupBy(g.id)}>
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="control sort">
              <span className="control-label">Sort</span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)}>
                <option value="mv">Mana value</option>
                <option value="name">Name</option>
                <option value="color">Color</option>
                <option value="type">Card type</option>
              </select>
            </label>
            <div className="control">
              <span className="control-label">View</span>
              <div className="seg" role="group" aria-label="View">
                {VIEWS.map((v) => (
                  <button key={v.id} className={view === v.id ? 'active' : ''} onClick={() => setView(v.id)}>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
            {groupBy === 'template' && (
              <label className="check switch" title="Faded copies show cards that also fit a second category. They aren't counted twice.">
                <input type="checkbox" checked={showGhosts} onChange={(e) => setShowGhosts(e.target.checked)} />
                Show secondary fits
              </label>
            )}
          </div>
          {groupBy === 'template' && (
            <p className="hint board-hint">
              Cards are sorted automatically. Drag a card to another group, or click it to change its category.
              The ranges are a guide, not a rule.
            </p>
          )}

          <Board
            deck={deck}
            groupBy={groupBy}
            sortBy={sortBy}
            view={view}
            showGhosts={showGhosts}
            flags={validation.flags}
            onOpen={setOpenName}
            onMove={api.moveCard}
          />
        </main>
        <Sidebar deck={deck} validation={validation}>
          <DeckList
            decks={api.decks}
            activeId={deck.id}
            onSelect={api.selectDeck}
            onCreate={api.createDeck}
            onDuplicate={api.duplicateDeck}
            onDelete={api.deleteDeck}
          />
        </Sidebar>
      </div>

      <footer className="site-footer">
        Card data and images from{' '}
        <a href="https://scryfall.com" target="_blank" rel="noreferrer">
          Scryfall
        </a>
        . Not affiliated with Wizards of the Coast. Magic: The Gathering is © Wizards of the Coast.
      </footer>

      {openEntry && (
        <CardModal
          card={openEntry.card}
          entry={openEntry}
          flags={validation.flags.get(openEntry.card.name)}
          onClose={closeModal}
          onMove={(c) => api.moveCard(openEntry.card.name, c)}
          onToggleTag={(c) => api.toggleTag(openEntry.card.name, c)}
          onSetWipe={(w) => api.setWipe(openEntry.card.name, w)}
          onSetQty={(q) => {
            api.setQty(openEntry.card.name, q);
            if (q <= 0) closeModal();
          }}
          onReset={() => api.resetCategory(openEntry.card.name)}
          onRemove={() => {
            api.removeCard(openEntry.card.name);
            closeModal();
          }}
        />
      )}
      {openCommander && (
        <CardModal
          card={openCommander}
          flags={validation.flags.get(openCommander.name)}
          onClose={closeModal}
          onRemove={() => {
            api.removeCommander(openCommander.name);
            closeModal();
          }}
        />
      )}
      {exporting && <ExportModal deck={deck} onClose={() => setExporting(false)} />}
    </div>
  );
}
