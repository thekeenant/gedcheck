# Architecture

gedcheck has two halves: a Rust command line that reads and checks the tree and exports the
website's data, and an Astro site in strict TypeScript that renders the pages. They meet at one
JSON file whose TypeScript types are generated from the Rust types, so the two cannot drift.

```
family repository                    gedcheck
-----------------                    --------
data/tree.ged ----+
research/*.md ----+--> gedcheck export --> site-data.json --> web/ (Astro) --> pages
family.toml ------+                                                              |
site/ (hand-written pages, partials) -----------------------------------------+  |
records/ (images, transcriptions)  ---------------------------------------+   |  |
                                                                          v   v  v
                                                                     gedcheck finish
                                                                            |
                                                                            v
                                                              gedcheck check-site --> dist/
```

`cargo xtask site <family> <out> --year N` runs the whole pipeline.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/gedcom.rs`, `src/dates.rs`, `src/tree.rs` | GEDCOM lines to a node tree and back; date phrases to year ranges; people and families |
| `src/ged7/` | GEDCOM 7: validation against the specification's tables (`spec/gedcom7/`), conversion from 5.5.1, source kinds, 5.5.1 export |
| `src/checks.rs`, `src/report.rs`, `src/places.rs` | consistency findings on dates, ages, duplicates and places |
| `src/privacy.rs` | who counts as living, and the public copy of the tree |
| `src/site.rs` | `export` (every page as typed data) and `check_built` (the checks on finished pages) |
| `src/site/view.rs`, `src/site/view/` | the view models: the contract between Rust and TypeScript |
| `src/site/*.rs` | the data for each kind of page: people, sources and record images, places and the map, land, stories and households, finds, lines, search |
| `src/main.rs` | the CLI, including `finish` (hand-written pages, static files, record images, overlays, search index, sitemap) |
| `web/src/pages/`, `web/src/components/` | the Astro routes and components, one folder per kind of page |
| `web/src/types/generated/` | TypeScript types generated from the view models (`cargo xtask gen-types`; never edit) |
| `web/src/scripts/` | the browser scripts (map, family chart, fan chart, relationship finder, search), bundled into `template/assets/` by `npm run build:assets` |
| `template/` | the stylesheet, the built scripts and starting partials for a new family |
| `xtask/` | repository commands: `site`, `gen-types`, `main-ci` |
| `example/` | a small invented family repository to copy, also built by CI |
| `demo/` | a larger invented family, shown in the README's pictures and built by CI |

## Invariants

- The toolkit names no family. Everything family-specific lives in the family repository.
- Privacy is enforced twice: the export leaves living people's details out of the data, and
  `check-site` reads every finished page before anything is published.
- Exporting the same inputs twice gives the same bytes. Collections whose order reaches the
  output are ordered maps and sets, and `exporting_the_example_family_twice_gives_the_same_bytes`
  guards it.
- A compiled source can be listed but never cited as proof.
