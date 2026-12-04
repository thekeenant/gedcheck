# Evidence standards

The standards a family repository built on gedcheck follows; `gedcheck validate` and `gedcheck
check-site` enforce the parts that can be checked. Current editions as of November 2026. A family
repository can add its own rules on top.

## Research and proof
- Board for Certification of Genealogists, *Genealogy Standards*, 2nd ed. revised (2021), with
  BCG's later amendments (DNA, privacy). Conclusions meet the **Genealogical Proof Standard**:
  (1) reasonably exhaustive research, (2) complete and accurate citations, (3) analysis and
  correlation, (4) resolution of conflicting evidence, (5) a soundly reasoned written conclusion.
- Say a conclusion is "proved" only when all five elements are met and written up. Otherwise
  state what the evidence shows and what is missing.

## Link labels
Every parent-child link also carries a one-word summary label, as many genealogy sites show a
confidence level per relationship. The research write-up is the authority; the label only
summarises it:

| Label | Means |
|---|---|
| proven | Direct evidence from an original record (or image or index of one) names the relationship, no conflict is unresolved, and a written conclusion in `research/` says so. |
| supported | Indirect evidence from several independent records agrees; none states the relationship. |
| traditional | Only authored or compiled sources (family trees, bygdebøker, local histories) say so. |
| open | Not yet researched. |

An authored work such as a local history never moves a link above traditional on its own,
however detailed its abstracts. In the master the label is `_CONF` on the child's `FAMC`.

## Evidence analysis and citation
- Elizabeth Shown Mills, *Evidence Explained*, 4th ed. (2024). Classify each **source**
  (original / derivative / authored), each piece of **information** (primary / secondary /
  undetermined) and each piece of **evidence** (direct / indirect / negative). Use layered
  citations: the record, the archive holding it, and where we viewed it.
- In data, also set GEDCOM `QUAY` (0-3) on citations. It is coarser than the analysis, so the
  research write-up stays the authority. A citation without `QUAY` has not been read yet.

## Data format
- FamilySearch GEDCOM 7.0.18 (Feb 2026) is the archival format (`data/tree.ged`): `SOUR` with
  `REPO`/`CALN`, citations with `PAGE`/`QUAY`/`DATA`, `OBJE` for images, `PLAC` with `MAP` for
  places. Geni exports GEDCOM 5.5.1; convert it and keep the original export too. See
  docs/GEDCOM.md.

## Collaborative trees (Geni, FamilySearch)
- Record findings in the family's own copy first; no Geni or FamilySearch edit until a finding
  is settled and the family's lead researcher approves it.
- Every change gets a source or a reason statement. On Geni, explain non-obvious changes in the
  profile's Discussions or About, especially where there are other managers. On FamilySearch,
  use Source Linker with reason statements. Never merge or detach without the lead researcher's approval.
- Do not overwrite conflicting data. Record the conflict and the reasoning instead.

## Privacy and sharing
- NGS *Guidelines for Sharing Information with Others*: identifying information about living
  people is shared only with their consent. The site shows probable-living people by name only.
- DNA, if used later: BCG DNA standards and the *Genetic Genealogy Standards* (2015); written
  consent before sharing anyone's results.
- Respect repository terms. FamilySearch images are for personal use and are not published
  without the custodian's permission. Check each repository's terms (for example Arkivverket)
  before publishing an image; `records/index.csv` says whether each image may be shown.

## AI use
- Coalition for Responsible AI in Genealogy, *Guiding Principles* (adopted by NGS, May 2025):
  accuracy, disclosure, privacy, education, compliance.
  - Verify every AI-produced statement against records before it reaches the tree or the site.
  - Change notes on collaborative trees give the evidence and reasoning. The research log
    records which tool or person did what, for the family's own provenance.
  - Do not put living people's private data into third-party AI tools beyond what this project
    needs.
