# gedcheck

gedcheck checks a family tree kept as [GEDCOM 7](https://gedcom.io/), with an evidence label on
every parent-child link, and builds a static family-history website from it: a page for each
person who has died, every source with its record images, transcription and translation, the
places on a map, a family chart, stories, open questions and search.

It is built for careful research. Every link from a child to a parent says how well it is
proven, every fact on the site is cited to a record, and nothing about a living person is
published.

## Run it with Docker (nothing else to install)

```sh
git clone https://github.com/thekeenant/gedcheck
cd gedcheck
docker build -t gedcheck .
docker run --rm -p 8080:8080 -v "$PWD/example:/family:ro" gedcheck
```

Open <http://localhost:8080/> for the example family's website. Point the `-v` at your own
family repository to build and serve that instead. [docs/DOCKER.md](docs/DOCKER.md) has the
other commands (build to a folder, validate the tree).

## Install


You need:

- Rust (the version in `rust-toolchain.toml` installs itself through [rustup](https://rustup.rs/))
- Node.js 22 or later, with npm

```sh
git clone https://github.com/thekeenant/gedcheck
cd gedcheck
cargo build --release
```

The first site build installs the website's npm packages in `web/`.

## Quick start: the example family

`example/` is a complete, invented family repository: a small GEDCOM 7 tree, records with
images, transcriptions and a translation, research notes, land on a map and a hand-written home
page. Every person, place and record in it is made up.

```sh
cargo xtask site example /tmp/example-site --year 2026
cd /tmp/example-site && python3 -m http.server 8000
```

Open <http://localhost:8000/>. The build runs four steps and stops at the first that fails:

1. `gedcheck export` reads the tree, the research and `family.toml` and writes the site's
   data as typed JSON.
2. The Astro site in `web/` renders every page from that data.
3. `gedcheck finish` adds the family's hand-written pages, the record images, the map
   overlays, the search index and the sitemap.
4. `gedcheck check-site` checks every finished page (see Privacy below).

The output is plain static files; publish it to any web host.

Things to look at in the example:

- Johan Example's page: a story with numbered references, a portrait, a native-script name and
  a nickname, the evidence label on each parent, and the record images behind his facts.
- Kari Example, the one living person: her page calls her "Living" and has family links only.
- Anders Example: a possible relative that no record links to the family, marked as such.
- The Places page: places on the map, with Johan's land over a township plat of 1895.
- `ohio.html`: a hand-written region page whose table of immigrants the build fills in.
- Stories, Open questions, Finds and Sources searched, from the files in `example/research/`.

## Checking a tree

```sh
target/release/gedcheck validate example/data/tree.ged   # the GEDCOM 7 specification and label rules
target/release/gedcheck check example/data/tree.ged      # dates, ages, duplicates and places
```

Run `target/release/gedcheck --help` for the other commands: converting a GEDCOM 5.5.1 export
to GEDCOM 7, listing sources, geocoding places and writing a GEDCOM 5.5.1 copy for other tools.

## Your own family

A family repository holds the tree (`data/tree.ged`), the records (`records/`), the research
(`research/`), the site's hand-written pages (`site/`) and a short `family.toml`, and uses
gedcheck as a git submodule at `tools/`. [docs/FORMAT.md](docs/FORMAT.md) describes every file
and how to start one; copying `example/` is the quickest way. Then, from the family repository:

```sh
cargo xtask --manifest-path tools/Cargo.toml site . dist --year 2026
```

## Evidence labels

Each link from a child to a parent carries one label, set with a `_CONF` tag in the tree:

| Label | Meaning |
| --- | --- |
| proven | An original record names the relationship (a baptism naming the father). |
| supported | Several records agree, but none states it. |
| traditional | Only a compiled tree or a local history says so. |
| open | Not yet assessed. |

Each source is marked with what kind of evidence it is (`_KIND`: original, image, index,
compiled or unknown). A compiled source, such as someone's online tree, can be listed as a lead
but never cited: a story sentence that cites one stops the build. The rules are in
[docs/EVIDENCE.md](docs/EVIDENCE.md) and the tags in [docs/GEDCOM.md](docs/GEDCOM.md).

[docs/RESEARCH.md](docs/RESEARCH.md) is the research method itself: how to prove a link, file a
record, write a page and find records quickly on the main archive sites.

## Privacy

- **Living people.** A person with no death record counts as living unless their records show
  they were born more than 100 years ago. The latest birth year the evidence allows decides it:
  their own birth date, a dated event in their life, a marriage, or their parents' and children's
  dates. No page names a living person: they show as "Living", with no dates, places, facts,
  records or photographs, and every name recorded for them is taken out of quoted text. Only the
  person the site is built for (`root` in `family.toml`) and their parents, brothers and sisters
  get a page, and it holds family links only.
- **Redaction.** A record image can name living people. The `redact` column of
  `records/index.csv` lists boxes to black out, and the build blacks them out before the image
  is scaled or published.
- **Compiled trees.** No page may name an online tree or a compiled source outside the credits
  `family.toml` allows (`compiled_tree_credits`).
- **The final check.** `gedcheck check-site` reads every finished page and stops the build if
  a page gives a living person's details, names a compiled tree, describes how the research was
  done, or links a page that was not built.

## Licence

Licensed under either of the [Apache License, Version 2.0](LICENSE-APACHE) or the
[MIT license](LICENSE-MIT), at your option. The map uses [MapLibre GL JS](https://maplibre.org/),
which is under its own BSD licence and is copied into each built site with that licence.

Contributions are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md) and
[ARCHITECTURE.md](ARCHITECTURE.md).
