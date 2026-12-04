# A family repository

gedcheck works on a family repository laid out as below. The toolkit names no family; everything
about one family lives in its own repository, which uses gedcheck as a git submodule at `tools/`.

```
family.toml            what differs between families (below)
data/tree.ged          the master tree, GEDCOM 7 (docs/GEDCOM.md)
data/geo.tsv           coordinates for places the tree gives none for (optional, `gedcheck geocode`)
data/land.json         land parcels for the map (optional, `gedcheck land`)
data/eras.json         eras, events and poster sizes for the lifelines chart (optional, below)
records/<folder>/      one folder per source: its images, transcription.md, translation.md
records/index.csv      one row per image: path, source, sha256, date, who saved it, link,
                       licence, publishable, credit
research/people/*.md   one file per person or link; a `## Story` section is published
research/open.md       open questions, shown on the person's page (optional)
research/finds.md      the latest finds, newest first (optional)
research/searches.md   every source searched and what it showed, found or not, by family
                       line; built as people/searches.html (optional)
site/                  the static site: hand-written pages, partials/, and what gedcheck writes
tools/                 this repository, as a submodule pinned to a commit
```

## family.toml

```toml
[site]
title = "Example Family History"      # after each page title and in link previews
url = "https://family.example/"        # canonical links and the sitemap; ends in /
root = "@I1@"                          # the person ancestor numbers count from
# Phrases in which a page may name a compiled online tree such as Geni (an image credit).
compiled_tree_credits = []
nicknames = true                       # show NAME.NICK in quotes; false if NICK holds other notes

[gedcom]
submitter = "Example family history"   # optional; the site title when absent

# Optional: a hand-written page listing the ancestors who moved into a region. The page has a
# <!-- generated:immigrants --> ... <!-- /generated:immigrants --> section.
[[region_pages]]
page = "new-england.html"
places = ["Massachusetts", "Vermont", "New England"]
abbreviations = ["MA", "VT"]
lines = [{ name = "Example", root = "@I2@" }]
```

Unknown keys are refused, so a typo fails the build instead of being ignored.

## data/eras.json: the lifelines chart

`lifelines.html` draws the root person and every ancestor as a bar from birth to death on one
time axis, the newest generation at the top. It needs no setup: the bars, parent links (styled by
their evidence label) and family moments come from the tree. Voyages are `EMIG` and `IMMI` events,
military service is `EVEN` with `TYPE Military service`, land is `PROP`. A voyage's ship picture is
any image of the event's source kept under `records/ships/` (a row in `records/index.csv` like any
other record image), so the chart shows the ship only when the records tie that picture to that
voyage.

`data/eras.json` adds the history behind the lives. Every key is optional; unknown keys are
refused.

```json
{
  "eras": [
    { "from": 1861, "to": 1865, "title": "American Civil War",
      "note": "One sentence, shown at Full detail.",
      "places": ["United States"],
      "image": { "file": "lifelines/civil-war.jpg", "credit": "Photographer, 1862. Public domain",
                 "link": "https://commons.wikimedia.org/wiki/File:...", "title": "What it shows" },
      "candidates": [ { "file": "...", "credit": "...", "link": "...", "title": "..." } ],
      "sources": ["Title of the work the dates come from, URL"] }
  ],
  "events": [ { "from": 1862, "to": 1862, "title": "Homestead Act", "places": ["United States"] } ],
  "family": [ { "person": "@I12@", "year": 1903, "title": "Bought the farm",
                "note": "...", "image": null, "source": "research/people/i12.md" } ],
  "ships": [ { "source": "@SR2@", "ship": "SS Example Star (1880)",
               "evidence": "Builder, launch year and owner that match the voyage",
               "candidates": [] } ],
  "posters": [ { "level": "people", "widthCm": 60 }, { "level": "full", "widthCm": 120 } ]
}
```

- An era is drawn as a band over the ancestors it reached: alive while it lasted and living in one
  of its `places` (a country, region or place name, matched against their birth, death and voyage
  places). An era that reached nobody is left out, so a short list of large eras is enough.
- An event is marked on each bar it reached and titled in the right margin.
- `family` adds a moment the tree has no event for; `source` says where it comes from.
- `candidates` and `ships` hold other pictures to choose from; the chart shows only `image` and the
  ship pictures in the records index.
- Image files are paths from the site root; keep them in the family's `site/` folder (for example
  `site/lifelines/`) with a credit and licence for each.
- `posters` lists the poster files to make, `lifelines-poster-<level>-<width>cm.svg`. Levels are
  `overview` (eras, family lines, voyages), `people` (names, years, portraits, ships) and `full`
  (places, occupations, notes and every event). Text is sized for the printed width, at least 9 pt
  for names and 6 pt for details, and a poster leaves out the oldest generations that would not
  fit at that size. With no `posters`, a People poster 60 cm wide and a Full one 120 cm wide are
  made. To print one, open it in a browser and print to PDF with the paper size set to the
  poster's (the SVG gives its size in centimetres), or give the SVG to a print shop.

The site nav links it: `site/partials/header.html` needs
`<a href="{root}lifelines.html">Lifelines</a>` after the Chart link (as in `tools/template/`), or
the build stops.

## Building the site

From the family repository:

```sh
cargo build --release --manifest-path tools/Cargo.toml
tools/target/release/gedcheck validate data/tree.ged
tools/target/release/gedcheck check data/tree.ged > research/checks.md
cargo xtask --manifest-path tools/Cargo.toml site . dist --year 2026
```

`cargo xtask site` writes the finished website to `dist/` (keep it out of git) and leaves `site/`
as the family's own source: `site/partials/header.html` and `footer.html` (start from
`tools/template/`), the hand-written pages, and static files such as vendored scripts. It reads
the tree, `research/`, `records/` and `data/`, and stops before anything is published if a story
sentence has no citation, or a finished page names a compiled tree, describes how the research
was done, gives a living person's details, or links a page that was not built. The toolkit's
`style.css` and scripts go into `dist/` with the pages.

## Starting a new family

1. `git init`, add this repository as `tools/` (`git submodule add <url> tools`).
2. Copy `tools/template/` to `site/` and set the site name in `site/partials/header.html` and
   the credit in `footer.html`.
3. Write `family.toml`, then start `data/tree.ged` from an export (`gedcheck convert7` for a
   Geni export) or by hand from the people the family knows.
4. Write down the family's research rules, starting from `tools/docs/EVIDENCE.md`.
