# Commander Template

A guided deck builder for Magic: The Gathering's Commander format. Pick a commander, search for cards, and each card is sorted into a 100-card template:

| Category | Guide |
| --- | --- |
| Commander | 1 (or 2 with Partner / Background) |
| Theme & Synergy | 31–33 |
| Lands | 36–39 |
| Ramp | 9–11 |
| Card Draw & Advantage | ~10 |
| Disruption | ~10 (2–4 of them board wipes) |

The template is only a guideline. Going over or under a range is shown for information and never counted as a problem.

## Features

- Card search through the [Scryfall API](https://scryfall.com/docs/api), with full Scryfall syntax (`o:"draw a card" t:instant`). Results are limited to your commander's color identity by default.
- Each card is categorized automatically from its type line and rules text. Drag it to another group, or click it to change its category.
- **Secondary tags:** a card counts toward one category but can be tagged as fitting others. It then shows as a faded copy in those groups (you can switch this off), and it isn't counted twice.
- **Format checks:** banned cards, cards that aren't legal, cards outside the color identity, singleton violations (basic lands, Relentless Rats and Seven Dwarves are handled), deck size, commander eligibility and partner pairing.
- Group by template, card type, color or mana value. Sort by mana value, name, color or type. Switch between stacks, grid and list views.
- Mana curve and card-type breakdown.
- Ideas for the chosen commander: a link to its EDHREC page and one-click searches for its themes (tribes, counters, tokens, sacrifice, …) and for staples by role.
- A **Decks** pane for working on several decks at once: switch between them, create, duplicate and delete. Each shows its commander, colors, card count and last edit.
- Decks are saved in the browser (localStorage). Export a decklist as text: copy it to the clipboard or download a `.txt` file.

## Development

Requires Node 20+.

```sh
npm install
npm run dev      # start a dev server at http://localhost:5173
npm test         # unit tests for categorization, rules and export
npm run build    # type-check and build to dist/
```

### Project layout

```
src/
  lib/
    template.ts     the category template and guide ranges
    categorize.ts   automatic category detection (heuristic, regex on rules text)
    rules.ts        Commander format validation
    scryfall.ts     Scryfall API client
    storage.ts      localStorage persistence
    export.ts       decklist text export
  components/       React UI
  useDecks.ts       deck state and actions
```

`src/lib/__fixtures__/cards.json` holds real Scryfall card data used by the tests.

## Deploying to GitHub Pages

A workflow in `.github/workflows/deploy.yml` tests, builds and deploys on every push to `main`.

1. Create a repository on GitHub and push this project to it.
2. In the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`. The site is published at `https://<user>.github.io/<repo>/`.

## Credits

Card data and images come from [Scryfall](https://scryfall.com). This is unofficial Fan Content permitted under the Wizards of the Coast Fan Content Policy. It is not approved or endorsed by Wizards. Magic: The Gathering is © Wizards of the Coast.
