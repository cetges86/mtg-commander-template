import type { Card } from '../types';
import { imageFor } from '../lib/cardText';
import { allowsSecondCommander, pairingAbility } from '../lib/rules';
import { CardSearch } from './CardSearch';
import { ColorPips } from './Mana';
import { CommanderIdeas } from './CommanderIdeas';

interface Props {
  commanders: Card[];
  colorIdentity: string[];
  flags: Map<string, string[]>;
  onSet: (card: Card, slot: 0 | 1) => void;
  onOpen: (name: string) => void;
  onSearch: (query: string) => void;
}

/** Scryfall query for cards that can pair with the given commander. */
function partnerQuery(c: Card): string {
  const p = pairingAbility(c);
  if (p.chooseBackground) return 't:background';
  if (p.partnerWith) return `!"${p.partnerWith}"`;
  if (p.partnerGroup) return `is:commander o:"${p.partnerGroup}"`;
  if (p.partner) return 'is:commander keyword:partner';
  if (p.friendsForever) return 'is:commander o:"friends forever"';
  if (p.doctorsCompanion) return 't:"time lord doctor"';
  if (p.isDoctor) return `o:"doctor's companion"`;
  return 'is:commander';
}

export function CommanderPanel({ commanders, colorIdentity, flags, onSet, onOpen, onSearch }: Props) {
  if (commanders.length === 0) {
    return (
      <section className="commander-empty">
        <h2>Start with your commander</h2>
        <p>
          Your commander sets the deck's color identity. Every other card has to fit inside it. Search for a
          legendary creature, or any card that says it can be your commander.
        </p>
        <CardSearch
          baseQuery="is:commander"
          placeholder="Search commanders, e.g. Atraxa"
          onPick={(c) => onSet(c, 0)}
          autoFocus
        />
      </section>
    );
  }

  const canPair = commanders.length === 1 && allowsSecondCommander(commanders[0]);
  return (
    <section className="commander-panel">
      <div className="commander-cards">
        {commanders.map((c) => (
          <button key={c.name} className={`commander-card ${flags.get(c.name) ? 'flagged' : ''}`} onClick={() => onOpen(c.name)} title={c.name}>
            <img src={imageFor(c, 'normal')} alt={c.name} />
            {flags.get(c.name) && <span className="flag-badge">{flags.get(c.name)![0]}</span>}
          </button>
        ))}
      </div>
      <div className="commander-info">
        <span className="eyebrow">Commander{commanders.length > 1 ? 's' : ''}</span>
        <h2>{commanders.map((c) => c.name).join(' & ')}</h2>
        <div className="identity">
          <span>Color identity</span> <ColorPips colors={colorIdentity} size={22} />
        </div>
        {canPair && (
          <div className="partner-search">
            <span className="hint">
              {commanders[0].name} can have a second commander.
            </span>
            <CardSearch
              baseQuery={partnerQuery(commanders[0])}
              placeholder={pairingAbility(commanders[0]).chooseBackground ? 'Add a Background…' : 'Add a partner…'}
              onPick={(c) => onSet(c, 1)}
            />
          </div>
        )}
        <CommanderIdeas commanders={commanders} colorIdentity={colorIdentity} onSearch={onSearch} />
      </div>
    </section>
  );
}
