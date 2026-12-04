//! What kind of evidence a source is, judged from its title or URL.
//!
//! Stored on each SOUR record as the `_KIND` extension. Only `original`, `image` and `index`
//! sources can prove a fact; `compiled` ones (other people's trees, memorial sites, published
//! genealogies, encyclopedias) are leads. `unknown` needs a person to look at the document.

use std::collections::HashMap;
use std::fmt::{self, Write as _};

use crate::gedcom::Node;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Kind {
    /// The record itself (or a certified copy).
    Original,
    /// A photograph or scan of the record.
    Image,
    /// A transcription or index of the record, linked to it.
    Index,
    /// Someone's compilation: a family tree, memorial site, book or article.
    Compiled,
    /// A printed family tradition: cited where a story tells the tradition,
    /// with its page and link, but never proof of a fact.
    Tradition,
    /// A published genealogy cited for a claim the page explains or refutes:
    /// never proof of a fact.
    Claim,
    Unknown,
}

impl Kind {
    pub fn parse(s: &str) -> Kind {
        match s {
            "original" => Kind::Original,
            "image" => Kind::Image,
            "index" => Kind::Index,
            "compiled" => Kind::Compiled,
            "tradition" => Kind::Tradition,
            "claim" => Kind::Claim,
            _ => Kind::Unknown,
        }
    }

    /// Whether a source of this kind can prove a fact once checked.
    pub fn is_evidence(self) -> bool {
        matches!(self, Kind::Original | Kind::Image | Kind::Index)
    }

    /// Whether the site may cite it: evidence, or a printed tradition told as tradition.
    pub fn is_citable(self) -> bool {
        self.is_evidence() || matches!(self, Kind::Tradition | Kind::Claim)
    }
}

impl fmt::Display for Kind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(match self {
            Kind::Original => "original",
            Kind::Image => "image",
            Kind::Index => "index",
            Kind::Compiled => "compiled",
            Kind::Tradition => "tradition",
            Kind::Claim => "claim",
            Kind::Unknown => "unknown",
        })
    }
}

/// Sites whose pages are other people's compilations, never records.
const COMPILED_HOSTS: &[&str] = &[
    "geni.com",
    "findagrave.com",
    "geneanet.org",
    "wikitree.com",
    "myheritage.com",
    "ancestry.com",
    "genealogy.com",
    "rootsweb.com",
    "wikipedia.org",
    "books.google.com",
    "thepeerage.com",
    "bcgcertification.org",
    "angelfire.com",
    "gencircles.com",
];

/// Title words of compiled works that Geni users attach without a URL: memorial sites,
/// encyclopedias, Ancestry's compiled databases, peerages and heralds' visitation books.
/// Kept to names that are never records, so a real record is never filed as a lead.
const COMPILED_TITLES: &[&str] = &[
    "find a grave",
    "wikipedia",
    "wikisource",
    "world family tree",
    "ancestral file",
    "pedigree resource file",
    "oneworldtree",
    "millennium file",
    "family data collection",
    "international genealogical index",
    "u.s. and international marriage records",
    "google books",
    "google livres",
    "rootsweb",
    "gencircles",
    "stirnet",
    "thepeerage",
    "rodovid",
    "peerage",
    "baronetage",
    "burke's",
    "burke’s",
    "visitation",
    "history of parliament",
    "great migration",
    "magna carta ancestry",
    "plantagenet ancestry",
    "foundation for medieval genealogy",
    ".ftw",
];

fn host(url: &str) -> Option<&str> {
    let rest = url
        .strip_prefix("https://")
        .or_else(|| url.strip_prefix("http://"))?;
    let host = rest.split(['/', '?', '#']).next()?;
    Some(host.strip_prefix("www.").unwrap_or(host))
}

/// Classify a source by its title, which for Geni documents is usually the record's URL.
pub fn classify(title: &str) -> Kind {
    let title = title.trim();
    let Some(host) = host(title) else {
        let lower = title.to_lowercase();
        return if COMPILED_TITLES.iter().any(|w| lower.contains(w)) {
            Kind::Compiled
        } else {
            Kind::Unknown
        };
    };
    let on = |site: &str| host == site || host.ends_with(&format!(".{site}"));
    if on("digitalarkivet.no") {
        // Digitalarkivet transcriptions of parish registers and censuses, linked to the scans.
        return Kind::Index;
    }
    if on("familysearch.org") {
        return if title.contains("/ark:/61903/1:1:") {
            Kind::Index
        } else if title.contains("/ark:/61903/3:1:") {
            Kind::Image
        } else if host.starts_with("ancestors.") || title.contains("/tree/") {
            Kind::Compiled
        } else {
            Kind::Unknown
        };
    }
    if COMPILED_HOSTS.iter().any(|site| on(site)) {
        return Kind::Compiled;
    }
    Kind::Unknown
}

fn cited_sources(node: &Node, out: &mut Vec<String>) {
    for child in &node.children {
        if child.tag == "SOUR" {
            out.push(child.value.clone());
        }
        cited_sources(child, out);
    }
}

/// Markdown listing of every source by kind: what can prove a fact once checked, what is a lead,
/// and what nobody has looked at. People are named only when they have a death or burial record;
/// the rest are counted, so no living person is listed.
pub fn listing(records: &[Node]) -> String {
    let mut cited_by: HashMap<String, (Vec<String>, usize)> = HashMap::new();
    for person in records.iter().filter(|r| r.tag == "INDI") {
        let mut sources = Vec::new();
        cited_sources(person, &mut sources);
        sources.sort();
        sources.dedup();
        let deceased = person.first("DEAT").is_some() || person.first("BURI").is_some();
        for source in sources {
            let entry = cited_by.entry(source).or_default();
            if deceased {
                entry.0.push(person.text("NAME").replace('/', ""));
            } else {
                entry.1 += 1;
            }
        }
    }
    let media: HashMap<&str, &str> = records
        .iter()
        .filter(|r| r.tag == "OBJE")
        .filter_map(|r| Some((r.xref.as_deref()?, r.text("FILE"))))
        .collect();
    let mut rows: Vec<(Kind, &str, &str)> = records
        .iter()
        .filter(|r| r.tag == "SOUR")
        .filter_map(|r| {
            Some((
                Kind::parse(r.text("_KIND")),
                r.xref.as_deref()?,
                r.text("TITL"),
            ))
        })
        .collect();
    rows.sort();
    let mut text = String::from(
        "# Sources\n\nGenerated by `cargo run -p gedcheck -- sources data/tree.ged`; do not edit.\n\n\
         `index`, `image` and `original` sources can prove a fact once someone has read the\n\
         record and given the citation a QUAY; `compiled` ones are leads only; `unknown` ones need\n\
         a look to classify. Most came attached to Geni profiles and have not been read yet.\n",
    );
    let mut current = None;
    for (kind, xref, title) in rows {
        if current != Some(kind) {
            current = Some(kind);
            let n = records
                .iter()
                .filter(|r| r.tag == "SOUR" && Kind::parse(r.text("_KIND")) == kind)
                .count();
            let role = if kind.is_evidence() {
                "evidence once checked"
            } else {
                "not evidence on its own"
            };
            let _ = write!(
                text,
                "\n## {kind} ({n}, {role})\n\n| Source | Title | Document | Cited for |\n|---|---|---|---|\n"
            );
        }
        let source = records.iter().find(|r| r.xref.as_deref() == Some(xref));
        let document = source
            .and_then(|s| s.first("OBJE"))
            .and_then(|o| media.get(o.value.as_str()))
            .map_or(String::new(), |f| format!("[file]({f})"));
        let (names, others) = cited_by.get(xref).cloned().unwrap_or_default();
        let mut people = names.join(", ");
        if others > 0 {
            if !people.is_empty() {
                people.push_str(", ");
            }
            let _ = write!(people, "{others} without a death record");
        }
        let _ = writeln!(
            text,
            "| `{xref}` | {} | {document} | {people} |",
            title.replace('|', "\\|")
        );
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn classifies_by_site() {
        let cases = [
            (
                "https://www.digitalarkivet.no/en/view/1/pu00000000000001",
                Kind::Index,
            ),
            (
                "https://www.digitalarkivet.no/en/census/person/pf01000000000001",
                Kind::Index,
            ),
            (
                "https://www.familysearch.org/ark:/61903/1:1:XXXX-000",
                Kind::Index,
            ),
            (
                "https://www.familysearch.org/ark:/61903/3:1:S3HT-6Q9Z-1Z",
                Kind::Image,
            ),
            (
                "https://ancestors.familysearch.org/en/LZ8X-123/john",
                Kind::Compiled,
            ),
            (
                "https://www.findagrave.com/memorial/1000001",
                Kind::Compiled,
            ),
            ("http://en.wikipedia.org/wiki/Example", Kind::Compiled),
            ("https://books.google.com/books?id=abc", Kind::Compiled),
            ("https://gw.geneanet.org/x?lang=en", Kind::Compiled),
            ("CarlExample_DeathRpt.pdf", Kind::Unknown),
            (
                "John Fairweather (1560 - 1615) - Find A Grave Memorial",
                Kind::Compiled,
            ),
            ("World Family Tree Vol. 7, Ed. 1", Kind::Compiled),
            (
                "The visitation of Rutland in the year 1618 (1870) Pg. 12",
                Kind::Compiled,
            ),
            ("Will of Richard Example 1480", Kind::Unknown),
            ("IPMs of William Example Kt. 1420", Kind::Unknown),
            ("https://example.org/record", Kind::Unknown),
        ];
        for (title, want) in cases {
            expect_that!(classify(title), eq(want), "{title}");
        }
        expect_that!(Kind::Index.is_evidence(), eq(true));
        expect_that!(Kind::Compiled.is_evidence(), eq(false));
    }

    #[gtest]
    fn lists_sources_by_kind_without_naming_people_with_no_death_record() {
        let text = "0 HEAD\n0 @I1@ INDI\n1 NAME Hans /Fjeld/\n1 BIRT\n2 SOUR @SR1@\n1 DEAT\n\
                    0 @I2@ INDI\n1 NAME Living /Person/\n1 SOUR @SR1@\n\
                    0 @M1@ OBJE\n1 FILE https://media.example/a.png\n\
                    0 @SR1@ SOUR\n1 TITL https://www.digitalarkivet.no/x\n1 OBJE @M1@\n1 _KIND index\n0 TRLR\n";
        let out = listing(&crate::gedcom::parse(text).unwrap());
        expect_that!(
            out,
            contains_substring("## index (1, evidence once checked)")
        );
        expect_that!(
            out,
            contains_substring(
                "| `@SR1@` | https://www.digitalarkivet.no/x | [file](https://media.example/a.png) | Hans Fjeld, 1 without a death record |"
            )
        );
        expect_that!(out, not(contains_substring("Living")));
    }
}
