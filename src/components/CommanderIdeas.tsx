import { useEffect, useMemo, useState } from 'react';
import type { Card } from '../types';
import { edhrecUrl, roleSearches, themeSuggestions, type Suggestion } from '../lib/commanderIdeas';
import { fetchCreatureTypes } from '../lib/scryfall';

interface Props {
  commanders: Card[];
  colorIdentity: string[];
  onSearch: (query: string) => void;
}

function Chips({ items, onSearch }: { items: Suggestion[]; onSearch: (q: string) => void }) {
  return (
    <div className="chips">
      {items.map((s) => (
        <button key={s.query} className="idea-chip" title={`${s.why}\nSearch: ${s.query}`} onClick={() => onSearch(s.query)}>
          {s.label}
        </button>
      ))}
    </div>
  );
}

/** EDHREC link plus suggested searches based on the commander's rules text. */
export function CommanderIdeas({ commanders, colorIdentity, onSearch }: Props) {
  const [creatureTypes, setCreatureTypes] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    fetchCreatureTypes()
      .then((t) => live && setCreatureTypes(t))
      .catch(() => {
        // Tribal suggestions are optional; the rest still works without the catalog.
      });
    return () => {
      live = false;
    };
  }, []);

  const themes = useMemo(() => themeSuggestions(commanders, creatureTypes), [commanders, creatureTypes]);
  const roles = useMemo(() => roleSearches(colorIdentity), [colorIdentity]);
  const names = commanders.map((c) => c.name.split(' // ')[0]).join(' & ');

  return (
    <div className="ideas">
      <div className="ideas-head">
        <span className="idea-label">Ideas for this commander</span>
        <a className="btn edhrec" href={edhrecUrl(commanders)} target="_blank" rel="noreferrer" title={`Popular cards and themes for ${names} on EDHREC`}>
          See {names} on EDHREC ↗
        </a>
      </div>
      <div className="idea-group">
        <span className="idea-sub">Fits your commander</span>
        {themes.length ? (
          <Chips items={themes} onSearch={onSearch} />
        ) : (
          <span className="hint">No clear theme in its rules text. EDHREC is a good place to look for ideas.</span>
        )}
      </div>
      <div className="idea-group">
        <span className="idea-sub">Staples by role</span>
        <Chips items={roles} onSearch={onSearch} />
      </div>
      <p className="hint">
        Each chip runs a Scryfall search limited to your colors and sorted by popularity on EDHREC. You can
        edit the search afterwards.
      </p>
    </div>
  );
}
