const SYMBOL_URL = 'https://svgs.scryfall.io/card-symbols/';

export function symbolUrl(symbol: string) {
  return `${SYMBOL_URL}${symbol.replace(/\//g, '').toUpperCase()}.svg`;
}

/** Renders a mana cost like "{2}{W}{U}" with Scryfall's symbol images. */
export function ManaCost({ cost }: { cost?: string }) {
  if (!cost) return null;
  const parts = cost.split(' // ');
  return (
    <span className="mana-cost">
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <span className="mana-sep">//</span>}
          {[...part.matchAll(/\{([^}]+)\}/g)].map((m, j) => (
            <img key={j} className="mana-symbol" src={symbolUrl(m[1])} alt={`{${m[1]}}`} />
          ))}
        </span>
      ))}
    </span>
  );
}

export function ColorPips({ colors, size = 18 }: { colors: string[]; size?: number }) {
  const list = colors.length ? colors : ['C'];
  return (
    <span className="color-pips">
      {list.map((c) => (
        <img key={c} src={symbolUrl(c)} alt={c} width={size} height={size} />
      ))}
    </span>
  );
}
