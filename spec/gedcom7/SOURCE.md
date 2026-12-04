# GEDCOM 7 rule tables

Copied from the official specification, https://github.com/FamilySearch/GEDCOM, commit
240a1dde6243e9da80678e1090c8106831144e7d (2026-11-19), `extracted-files/`. License: Apache 2.0
(LICENSE in this folder).

- `substructures.tsv`, `cardinalities.tsv`, `payloads.tsv`, `enumerations.tsv`,
  `enumerationsets.tsv`: unchanged copies.
- `tags.tsv`: derived. One row per file in `extracted-files/tags/`: its `uri` and its
  `standard tag`. Used to turn enumeration URIs into the tag written in a file.

To update: clone the spec repo, copy the five TSVs, regenerate `tags.tsv` the same way, and record
the new commit here.
