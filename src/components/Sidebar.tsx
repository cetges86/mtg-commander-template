import type { ReactNode } from 'react';
import type { Deck } from '../types';
import type { Validation } from '../lib/rules';
import { PRIMARY_TYPES, primaryType } from '../lib/cardText';

export function Sidebar({ deck, validation, children }: { deck: Deck; validation: Validation; children?: ReactNode }) {
  const spells = deck.cards.filter((c) => primaryType(c.card) !== 'Land');
  const curve = Array.from({ length: 8 }, (_, mv) =>
    spells.filter((c) => (mv === 7 ? c.card.cmc >= 7 : c.card.cmc === mv)).reduce((n, c) => n + c.qty, 0),
  );
  const peak = Math.max(1, ...curve);
  const spellCount = spells.reduce((n, c) => n + c.qty, 0);
  const avg = spellCount ? spells.reduce((n, c) => n + c.card.cmc * c.qty, 0) / spellCount : 0;
  const types = PRIMARY_TYPES.map((t) => ({
    t,
    n: deck.cards.filter((c) => primaryType(c.card) === t).reduce((n, c) => n + c.qty, 0),
  })).filter((x) => x.n > 0);

  const problems = validation.issues.filter((i) => i.severity !== 'info');
  const notes = validation.issues.filter((i) => i.severity === 'info');

  return (
    <aside className="sidebar">
      {children}
      <section className="side-card">
        <h3>Format checks</h3>
        {problems.length === 0 ? (
          <p className="ok-text">✓ No rule problems found.</p>
        ) : (
          <ul className="issues">
            {problems.map((i, k) => (
              <li key={k} className={`issue ${i.severity}`}>
                {i.message}
              </li>
            ))}
          </ul>
        )}
        {notes.length > 0 && (
          <ul className="issues">
            {notes.map((i, k) => (
              <li key={k} className="issue info">
                {i.message}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="side-card">
        <h3>Mana curve</h3>
        <p className="hint">Non-land cards · average mana value {avg.toFixed(2)}</p>
        <div className="curve" role="img" aria-label={`Mana curve: ${curve.map((n, i) => `${i === 7 ? '7+' : i}: ${n}`).join(', ')}`}>
          {curve.map((n, mv) => (
            <div key={mv} className="curve-col">
              <span className="curve-n">{n || ''}</span>
              <div className="curve-bar" style={{ height: `${(n / peak) * 100}%` }} />
              <span className="curve-label">{mv === 7 ? '7+' : mv}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="side-card">
        <h3>Card types</h3>
        {types.length === 0 ? (
          <p className="hint">No cards yet.</p>
        ) : (
          <table className="type-table">
            <tbody>
              {types.map(({ t, n }) => (
                <tr key={t}>
                  <td>{t}</td>
                  <td>{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </aside>
  );
}
