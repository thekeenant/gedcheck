# The master file: data/tree.ged (GEDCOM 7)

In a family repository, `data/tree.ged` is the family tree's single source of truth, in GEDCOM
7.0. It is edited in place and every change is a reviewed commit. Everything else is generated
from it: the website, the consistency report, and GEDCOM 5.5.1 copies for tools that need one.

Exports from online trees (GEDCOM 5.5.1) are inputs. A new export is compared with the master
for review; it never overwrites it.

## Checking it

```sh
gedcheck validate data/tree.ged   # against the GEDCOM 7 specification
gedcheck check data/tree.ged      # consistency findings
gedcheck sources data/tree.ged > research/sources.md   # sources by kind
gedcheck records data/tree.ged    # records/ against the master and index.csv
```

`validate` uses the specification's own rule tables (`spec/gedcom7/`): which
structures may appear where, how often, and what their values must look like, plus the date,
name and character rules from its grammar. Standard tags inside an extension structure are
reported too. Cross-check with the independent python-gedcom7 library:

```sh
uv run --with gedcom7==1.4.0 python -c "import gedcom7,pathlib; print(gedcom7.validate(gedcom7.loads(pathlib.Path('data/tree.ged').read_text())))"
```

Both report no problems.

## GEDCOM 5.5.1 copies

```sh
gedcheck export551 data/tree.ged out.ged                    # whole tree
gedcheck public data/tree.ged site/public/tree.ged --year 2026   # website copy
```

`public` applies the privacy filter first. What a 5.5.1 copy loses or changes
(`src/ged7/export551.rs`): shared notes become NOTE records; a Geni EXID becomes
`RFN geni:N` as Geni writes it, other EXIDs become `_EXID`; media types become 5.5.1 formats
(`image/jpeg` is `jpg`); PEDI, STAT, RESN and MEDI are lower-cased and SEX `X` becomes `U`; a date
phrase becomes `(text)` or a note on the event; `NO` assertions become notes; CREA, UID, TRAN,
MIME and LANG are dropped; every `@` in text is doubled and long lines continue with CONC.
Extension tags are kept.

## Extension tags

Declared in the header's `SCHMA`. URIs are identifiers; they do not need to resolve.

| Tag | Where | Meaning |
|---|---|---|
| `_CONF` | under `INDI.FAMC`, with `_ROLE FATH` or `_ROLE MOTH` (an extension tag: GEDCOM 7 gives standard tags no meaning inside an extension) | Confidence in the link from this child to that parent: `proven` (an original record names the relationship), `supported` (several records agree, none states it), `traditional` (only a compiled tree or local history says so). No `_CONF` means not yet assessed (`open`). |
| `_KIND` | under a `SOUR` record | What the source is: `original` (the record itself), `image` (a scan of it), `index` (a transcription linked to it), `compiled` (someone's tree, memorial page, book or encyclopedia), `unknown` (not yet looked at). Set from the title or URL by `src/ged7/sources.rs`; a person who reads the document corrects it. |
| `_ANAL` | under a `SOUR` record, one per paragraph | Our reading of the source: what it shows when read with the other records, and what it may mean. Shown on the source page under "What it may tell us". Each guess says so in its own words ("probably", "may"). |
| `_MARNM` | under `NAME` | Married surname, as Geni writes it. |
| `_PRIM` | under an `OBJE` link | `Y` marks a person's primary photo, as Geni writes it. |

## Evidence

A fact counts as evidenced only through a `SOUR` citation to a source whose `_KIND` is
`original`, `image` or `index`, and only once someone has read the document and given the
citation a `QUAY`. A citation without `QUAY` has not been checked. Compiled sources are leads,
never proof, whatever their `QUAY`.

Each citation sits on the fact it supports (`BIRT`, `DEAT`, `BURI`, `BAPM`, `NAME`, `OCCU`,
`TITL`); a citation on the person itself supports no particular fact, or the fact is missing.
`PAGE` holds the page or entry; a `NOTE` on the citation holds a quotation from the document.
`gedcheck sources` lists every source by kind.

## Places

A place is written as its `PLAC` text on each event; GEDCOM 7 has no shared place record. Where
the place is known for certain, the `PLAC` carries `MAP` (`LATI`, `LONG`) and a `NOTE` naming
where the coordinates came from:

- Norway: Kartverket's place-name register (SSR), by place number, with a lookup URL
  (`https://ws.geonorge.no/stedsnavn/v1/sted?stedsnummer=N`). A farm is placed at the farm as a
  whole; a parish at its church or church village.
- United States: Wikidata, whose coordinates for these places come from USGS GNIS. The PLAC also
  has `EXID` with the Wikidata id (`TYPE http://www.wikidata.org/entity/`).

The same text gets the same coordinates everywhere: `check` reports a place text whose
coordinates differ between records or are missing from some. Ambiguous text gets none: a parish
name that exists in two counties is left off until the events say which.
