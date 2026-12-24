# gedcheck

gedcheck turns your family tree into a website you can explore: charts, maps, life stories and
the old records behind them. It runs on your own computer, and the site it makes is plain files
you can put on any web host.

![A tour of a site made with gedcheck: the fan chart, the family chart, zooming into Lifelines, a person's page, a baptism record with its translation, and the map](docs/images/tour.webp)

Facts link to the records they came from, and every parent and child link says how well it is
proven. Living people are not named or shown.

The pictures here are of [`demo/`](demo/), an invented family in Hawaii with roots in Japan, China,
the Azores and Norway.

## What you get

### Lifelines

Everyone's life on one timeline, with the wars and events they lived through, the ships they took
and the land they bought. Zoom out for the whole family or in to a single life, or print it as a
poster.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/lifelines-dark.webp">
  <img src="docs/images/lifelines.webp" alt="The Lifelines timeline: a vertical line for each person from 1750 to 2019, beside cards for historical events">
</picture>

### A fan of ancestors, coloured by proof

Green links are proven by an original record. Yellow ones are supported by several records, red ones
are family tradition, and grey ones still need work.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/fan-dark.webp">
  <img src="docs/images/fan.webp" alt="A fan chart of seven generations, green near the centre and more yellow, red and grey further out">
</picture>

### The records themselves

Each source has a page with the record's image, its transcription and translation, and everyone it
names.

<img src="docs/images/source.webp" alt="A handwritten Portuguese baptism register from 1875 on its source page">

### Family chart, people and places

<table>
  <tr>
    <td width="50%"><img src="docs/images/chart.webp" alt="The family chart, with children on the left and ancestors on the right"></td>
    <td width="50%"><img src="docs/images/person.webp" alt="A person's page, with their name in Chinese, a story with numbered references, a fact box and their parents"></td>
  </tr>
  <tr>
    <td>Open and close branches, or see how any two people are related.</td>
    <td>A page for each person who has died, with their story, facts, family and sources.</td>
  </tr>
  <tr>
    <td><img src="docs/images/places.webp" alt="A globe turned to the Pacific, with dots on China, Japan and Hawaii"></td>
    <td>Every place on a map you can turn and zoom. There is also search, a page of open questions,
    light and dark themes, and a layout for phones.</td>
  </tr>
</table>

## Strict about evidence

- Each parent and child link is labelled [proven, supported, traditional or open](#evidence-labels).
- A story sentence without a citation stops the build. So does one that cites somebody's online tree.
- `gedcheck check` looks for impossible dates and ages, duplicate people and misplaced towns.
- Before the site is finished, every page is checked for [details of living people](#privacy).

## Try it with Docker (nothing else to install)

```sh
git clone https://github.com/thekeenant/gedcheck
cd gedcheck
docker build -t gedcheck .
docker run --rm -p 8080:8080 -v "$PWD/demo:/family:ro" gedcheck
```

Open <http://localhost:8080/> to explore the family in the pictures above. Point the `-v` at your own
family repository to build and serve that instead. [docs/DOCKER.md](docs/DOCKER.md) has the
other commands (build to a folder, validate the tree).

Your tree needs to be in [GEDCOM 7](https://gedcom.io/), an open format for family trees.
`gedcheck convert7` turns a Geni export into it. See [Your own family](#your-own-family).

## Install without Docker

You need:

- Rust (the version in `rust-toolchain.toml` installs itself through [rustup](https://rustup.rs/))
- Node.js 22 or later, with npm

```sh
git clone https://github.com/thekeenant/gedcheck
cd gedcheck
cargo build --release
```

The first site build installs the website's npm packages in `web/`.

## The example family

`example/` is a smaller invented family, to copy when you start your own: a GEDCOM 7 tree, records with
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
which is under its own BSD licence and is copied into each built site with that licence. The ship
pictures in `demo/` are old photographs and an engraving from Wikimedia Commons, credited in
[`demo/records/index.csv`](demo/records/index.csv).

Contributions are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md) and
[ARCHITECTURE.md](ARCHITECTURE.md).
