# Design

Direction: quiet, archival, readable on a phone. Record images and citations
up front; every claim on a feature page shows its confidence label (proven, supported,
traditional). Colors and type as CSS custom properties, light and dark.

## Browsing
- **Family tree** (`family.html`): one household at a time, the way phone family-tree apps
  work. Parents with the label on each link, the person, brothers and sisters, spouses and
  children. Tapping a card moves there; the address keeps the person (`family.html#I...`).
- **Fan chart**: five generations of ancestors, each segment coloured by the weakest link on the
  way, on the family view and every person page. Shows at a glance where the tree is solid.
- **Embedded fan chart** (`embed/fan.html?person=I12&theme=dark`): the same chart with no header
  or footer, for another website's iframe. `theme` is optional. Its links open the full pages in
  a new tab, and it posts `{ gedcheckEmbed: "fan", person, height }` to the parent so the frame
  can fit it. It reads the same privacy-filtered `people.json`, so it shows nothing the site
  does not.
- **Search**: a box in every page header goes to the People index, which filters as you type
  and opens the page when one person matches. The family view has its own finder. Both match
  by the search key in `assets/names.js`, so other spellings of a name are found too (Fjeld,
  Fjehld, Fjeild; Kvarme, Qvarme; Simpson, Simson).
- **Full chart** (`tree.html`, `assets/tree.js`): an hourglass chart for a computer. Names link
  to pages.
- Every script in `template/assets/` is a plain script built from strict TypeScript in
  `web/src/scripts/` (`npm run build:assets` in `web/`); the files are committed, so a family
  repository needs no build step to use them.

## Header and homepage
- The top menu holds the site's sections only: Home, People, Places, Family tree, About. The
  articles are reached from the homepage, which groups the ways in as "Read" (the articles) and
  "Explore" (people, places, the family tree, the full chart).
- Every search box marked `data-suggest` suggests people as you type (`assets/suggest.js`,
  the same name matching as the finder): up to 8 with their years, arrow keys and Enter to open
  one, Enter with none chosen for the full list on the People index.
- A theme switch in the header cycles auto, light and dark (`assets/theme.js`, loaded in the
  head so there is no flash), remembered per browser. Auto follows the device.
- The header lives in `site/partials/header.html` (from `template/partials/`); the hand-written pages carry a copy of it,
  which must be updated with it.
- The homepage's "Family lines" and "Stories" sections are generated (`<!-- generated:lines -->`,
  `<!-- generated:stories -->` in `site/index.html`, filled by the site build): one card per
  great-grandparent's paternal line, the longest first, and one per person with a `## Story`,
  oldest first.
  They grow with the research; nobody edits them by hand.
