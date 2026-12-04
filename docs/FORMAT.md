# A family repository

gedcheck works on a family repository laid out as below. The toolkit names no family; everything
about one family lives in its own repository, which uses gedcheck as a git submodule at `tools/`.

```
family.toml            what differs between families (below)
data/tree.ged          the master tree, GEDCOM 7 (docs/GEDCOM.md)
data/geo.tsv           coordinates for places the tree gives none for (optional, `gedcheck geocode`)
data/land.json         land parcels for the map (optional, `gedcheck land`)
data/eras.json         eras, events, family places and poster sizes for the lifelines chart (optional)
data/portraits.json    what each portrait shows and where the face is (optional, below)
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

The page fills the screen. The family is the centre of it: names, faces, ships and places are
written over the chart at a readable size and only where they fit, and more appear as the reader
zooms in. Pinned beside the chart are the year axis, a timeline of the eras from the earliest
ancestor to today (tap it to go to those years), and a list of what was happening in the years in
view. Tapping anything explains it; the address keeps the view, so a link opens where it was
copied. The three detail levels (Overview, People, Full) are a choice on the page and rise as the
reader zooms in.

`data/eras.json` adds the history behind the lives. Every key is optional; unknown keys are
refused.

```json
{
  "eras": [
    { "from": 1861, "to": 1865, "title": "American Civil War", "short": "Civil War",
      "note": "One sentence for the list of what was happening.",
      "places": ["United States"],
      "sources": ["Title of the work the dates come from, URL"] }
  ],
  "events": [ { "from": 1862, "to": 1862, "title": "Homestead Act", "places": ["United States"] } ],
  "family": [ { "person": "@I12@", "year": 1903, "title": "Their farm",
                "note": "One sentence for the card.",
                "image": { "file": "lifelines/places/farm.jpg", "credit": "Photographer, 1910. Public domain",
                           "link": "https://commons.wikimedia.org/wiki/File:...", "title": "What it shows" },
                "candidates": [], "source": "@S3@" } ],
  "ships": [ { "source": "@SR2@", "ship": "SS Example Star (1880)",
               "evidence": "Builder, launch year and owner that match the voyage",
               "candidates": [] } ],
  "posters": [ { "level": "people", "widthCm": 60 }, { "level": "full", "widthCm": 120 } ]
}
```

- An era is a faint tint over the ancestors it reached, with one small faint title at its left
  edge (the timeline and the list of what was happening carry its name): alive while it
  lasted and living in one of its `places`. A country counts for their whole life; a town, county
  or region counts when the records place them there near those years (a residence or census
  within ten years, a birth up to fifteen years before, a death up to twenty-five years after), so
  a local event reaches only the people who were there. The list of what was happening names
  them: "Ole and Kari Example were in Examplevik then".
- `short` is a word or two for the timeline of eras along the edge; without it the title is used.
  An era that reached nobody is left out, so a short list of large eras is enough. On the
  page it is listed beside the chart while its years are in view; a poster titles it in the left
  margin.
- An event is one thin line at its year across everyone it reached, labelled once at its left
  end; its card says who it reached and where. Keep to events that changed the family's lives
  (disasters, epidemics, wars, laws, the railroad reaching their town) and that reach more than
  one ancestor; a poster titles them in its right margin.
- Eras and events take no pictures: the chart shows only the family's own. (`image` and
  `candidates` are accepted on them and not drawn.)
- Land (`PROP`) and military service on a bar show as a field and a star, with what the record
  says (the `PROP` line itself, such as `1 PROP 160 acres`) beside them from People level.
- Surname lines, where a name passes from father to child for three generations or eight people,
  are named in a header along the top. Where the zoom is too far out to name their people one by
  one, each line in view gets one label instead ("Example line · 23 people, 1565-1853"). Names are
  kept to about one per 160 by 32 pixels (at most 36 on a computer, 16 on a phone), nearest
  generations, portraits and record-backed links first.
- The evidence filter chooses which ancestors the page shows by the labels on the links that join
  them to the root (EVIDENCE.md): the labels to keep (proven and supported by default), and how
  many links outside them a path may have (0 by default). A person reached by more than one path
  counts their best. The export gives each person `outside`, the count for each preset; the page
  checks its own against it when built. Where the filter cuts a link the chart shows "+N" for the
  ancestors beyond it, and the reader can allow that one link. The address keeps the filter
  (`ev`, `n`, `allow`). Posters are drawn at the default, and the first again with every link.
- One person's family narrows the chart further, within what the evidence filter shows: their
  ancestors (the chart is then drawn from them), their descendants (on an ancestor chart, the
  lines from them down to the root) or both. The reader picks the person by name in the filter
  box or from their card; a bar under the title names the choice and clears it. The filter's
  counts are of the people both choices show. The address keeps it (`of` the person's id, `rel`
  `anc`, `desc` or `line`). It needs no more data: the parent links already in the tree suffice.
- Going to an era or event frames all of it: its years top to bottom and everyone it reached
  side to side, with a little room round it, at no less than about twelve years by six columns.
- `family` adds a place or thing tied to one ancestor by the research: the farm, the church named
  in their record, their store, their unit. `source` says where the tie comes from. It is drawn
  beside the ancestor's bar in its `year` with its `image`; one with `"image": null` is a choice
  still to be made and is not drawn. `candidates` holds other pictures to choose from.
- Image files are paths from the site root; keep them in the family's `site/` folder (for example
  `site/lifelines/places/`) with a credit and licence for each, or use a record image's path.
- `posters` lists the poster files to make, `lifelines-poster-<level>-<width>cm.svg`. Levels are
  `overview` (eras, family lines, voyages, faces), `people` (names, years, portraits, ships,
  places) and `full` (birth and death places, occupations, notes and every event). Text is sized
  for the printed width, at least 9 pt for names and 6 pt for details, and a poster leaves out the
  oldest generations that would not fit at that size. With no `posters`, a People poster 60 cm
  wide and a Full one 120 cm wide are made. To print one, open it in a browser and print to PDF
  with the paper size set to the poster's (the SVG gives its size in centimetres), or give the SVG
  to a print shop.

The site nav links it: `site/partials/header.html` needs
`<a href="{root}lifelines.html">Lifelines</a>` after the Chart link (as in `tools/template/`), or
the build stops.

## data/portraits.json: faces on the lifelines chart

A person's portrait (their record image marked as one) shows on the chart cut to head and
shoulders at 3:4. With no note the cut is taken from the top of the picture. `data/portraits.json`
says what each picture shows and where the person is, by the image's path in `records/index.csv`:

```json
{
  "records/yearbook-1941/portrait.png": { "kind": "face", "crop": [0.12, 0.02, 0.76, 0.8] },
  "records/anniversary-1971/photo.png": {
    "kind": "group",
    "people": { "@I7@": [0.03, 0.03, 0.39, 0.27], "@I8@": [0.45, 0.0, 0.4, 0.27] }
  },
  "records/grave-1903/photo.png": { "kind": "object" }
}
```

- `kind` is `face` (a head and shoulders), `person` (a whole figure), `group` (several people) or
  `object` (a stone, a document). An object is not shown as a face, nor is a group without a box
  for that person.
- `crop` is the box around the head, `[x, y, width, height]` as fractions of the picture; the
  chart widens it to 3:4 around its centre. `people` gives each person in a group their own box,
  by their id.
- A path that is nobody's portrait is refused, so the file stays in step with the tree.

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
