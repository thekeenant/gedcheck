# A family repository

gedcheck works on a family repository laid out as below. The toolkit names no family; everything
about one family lives in its own repository, which uses gedcheck as a git submodule at `tools/`.

```
family.toml            what differs between families (below)
data/tree.ged          the master tree, GEDCOM 7 (docs/GEDCOM.md)
data/geo.tsv           coordinates for places the tree gives none for (optional, `gedcheck geocode`)
data/land.json         land parcels for the map (optional, `gedcheck land`)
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
