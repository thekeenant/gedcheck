//! Numbered references on a person page. Only sources that can prove a fact are cited; a fact
//! whose only sources are compiled or unread gets a `[source needed]` flag instead.

use std::fmt::Write as _;

use super::html::escape;
use super::view::{Cites, Reference};
use crate::ged7::sources::Kind;
use crate::gedcom::Node;

#[derive(PartialEq, Eq)]
struct Entry {
    source: String,
    page: String,
    text: String,
    checked: bool,
    from_story: bool,
}

pub struct Refs<'a> {
    sources: &'a std::collections::BTreeMap<&'a str, &'a Node>,
    entries: Vec<Entry>,
}

/// Why a citation cannot be shown as proof.
#[derive(Debug, PartialEq, Eq)]
pub enum NotEvidence {
    Missing,
    Kind(Kind),
}

impl<'a> Refs<'a> {
    pub fn new(sources: &'a std::collections::BTreeMap<&'a str, &'a Node>) -> Refs<'a> {
        Refs {
            sources,
            entries: Vec::new(),
        }
    }

    pub fn kind(&self, source: &str) -> Result<(), NotEvidence> {
        let rec = self.sources.get(source).ok_or(NotEvidence::Missing)?;
        let kind = Kind::parse(rec.text("_KIND"));
        if kind.is_citable() {
            Ok(())
        } else {
            Err(NotEvidence::Kind(kind))
        }
    }

    fn number(&mut self, entry: Entry) -> u32 {
        let n = |i: usize| u32::try_from(i + 1).unwrap_or(u32::MAX);
        if let Some(i) = self.entries.iter().position(|e| *e == entry) {
            return n(i);
        }
        // A story's reference names only the source; the first citation with details fills it in.
        if let Some(i) = self.entries.iter().position(|e| {
            e.source == entry.source && e.page.is_empty() && e.text.is_empty() && e.from_story
        }) {
            self.entries[i] = entry;
            return n(i);
        }
        self.entries.push(entry);
        n(self.entries.len() - 1)
    }

    /// The reference numbers for the citations among `children`, or the flag when none can be
    /// shown as proof.
    pub fn cites(&mut self, children: &[Node]) -> Cites {
        let mut numbers = Vec::new();
        for cit in children.iter().filter(|c| c.tag == "SOUR") {
            if self.kind(&cit.value).is_err() {
                continue;
            }
            let data = cit.first("DATA");
            numbers.push(self.number(Entry {
                source: cit.value.clone(),
                page: cit.text("PAGE").to_owned(),
                text: data.map_or("", |d| d.text("TEXT")).to_owned(),
                checked: cit.first("QUAY").is_some(),
                from_story: false,
            }));
        }
        if numbers.is_empty() {
            Cites::Needed
        } else {
            Cites::Refs { numbers }
        }
    }

    /// The number of a reference to a whole source, from a story. The caller checks the kind
    /// first.
    pub fn cite_source(&mut self, source: &str) -> u32 {
        self.number(Entry {
            source: source.to_owned(),
            page: String::new(),
            text: String::new(),
            checked: true,
            from_story: true,
        })
    }

    /// Each cited source once, with the number of its first reference, in reference order.
    pub fn cited(&self) -> Vec<(usize, String)> {
        let mut seen = Vec::<(usize, String)>::new();
        for (i, e) in self.entries.iter().enumerate() {
            if !seen.iter().any(|(_, s)| *s == e.source) {
                seen.push((i + 1, e.source.clone()));
            }
        }
        seen
    }

    /// The numbered list for the end of the page, as data.
    pub fn references(&self) -> Vec<Reference> {
        self.entries
            .iter()
            .enumerate()
            .map(|(i, e)| {
                let rec = self.sources.get(e.source.as_str());
                let title = rec.map_or("", |r| r.text("TITL"));
                let publ = rec.map_or("", |r| r.text("PUBL"));
                Reference {
                    number: u32::try_from(i + 1).unwrap_or(u32::MAX),
                    title: title.to_owned(),
                    // Every cited source has its own page; a title that is a bare URL links out.
                    source_page: (!title.starts_with("http"))
                        .then(|| super::sources::file(&e.source)),
                    publication_html: if publ.is_empty() {
                        String::new()
                    } else {
                        publication(publ)
                    },
                    page: e.page.clone(),
                    record_text: e.text.clone(),
                    checked: e.checked,
                }
            })
            .collect()
    }
}

fn link_or_text(text: &str) -> String {
    if text.starts_with("http://") || text.starts_with("https://") {
        format!("<a href=\"{0}\">{0}</a>", escape(text))
    } else {
        escape(text)
    }
}

/// "Digitalarkivet transcription, https://..." becomes a link labelled with the text before the
/// URL; a bare URL links to itself. Text with several URLs, or words after one ("...; FamilySearch
/// https://a (index https://b)"), keeps its words and links each URL, labelled by its host.
pub(super) fn publication(publ: &str) -> String {
    let urls = publ.matches("http://").count() + publ.matches("https://").count();
    match publ.find("http") {
        Some(i) if i > 0 && urls == 1 && !publ[i..].contains(char::is_whitespace) => {
            let label = publ[..i].trim_end_matches([',', ' ']);
            format!("<a href=\"{}\">{}</a>", escape(&publ[i..]), escape(label))
        }
        Some(_) if urls > 1 || publ.trim().contains(char::is_whitespace) => link_each(publ),
        _ => link_or_text(publ),
    }
}

/// Every URL in `text` as a link labelled with its host, the rest as text.
fn link_each(text: &str) -> String {
    let mut out = String::new();
    let mut rest = text;
    while let Some(i) = rest.find("https://").or_else(|| rest.find("http://")) {
        out.push_str(&escape(&rest[..i]));
        let after = &rest[i..];
        let end = after.find(char::is_whitespace).unwrap_or(after.len());
        let mut url = &after[..end];
        // Punctuation closing the sentence or a bracket around the URL is not part of it.
        while let Some(last) = url.chars().last() {
            if matches!(last, '.' | ',' | ';' | ':') || (last == ')' && !url.contains('(')) {
                url = &url[..url.len() - 1];
            } else {
                break;
            }
        }
        let host = url
            .split("://")
            .nth(1)
            .and_then(|h| h.split('/').next())
            .map_or(url, |h| h.trim_start_matches("www."));
        let _ = write!(out, "<a href=\"{}\">{}</a>", escape(url), escape(host));
        rest = &after[url.len()..];
    }
    out.push_str(&escape(rest));
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gedcom;
    use googletest::prelude::*;
    use std::collections::BTreeMap;

    #[gtest]
    fn cites_only_evidence_and_numbers_repeats_once() {
        let records = gedcom::parse(
            "0 @SR1@ SOUR\n1 TITL Emigration register, 1855\n\
             1 PUBL Digitalarkivet transcription, https://www.digitalarkivet.no/x\n1 _KIND index\n\
             0 @SR2@ SOUR\n1 TITL A tree\n1 _KIND compiled\n\
             0 @I1@ INDI\n1 BIRT\n2 SOUR @SR1@\n3 DATA\n4 TEXT Age 25.\n3 QUAY 2\n2 SOUR @SR2@\n\
             1 DEAT\n2 SOUR @SR2@\n1 EMIG\n2 SOUR @SR1@\n3 DATA\n4 TEXT Age 25.\n3 QUAY 2\n",
        )
        .unwrap();
        let sources: BTreeMap<&str, &Node> = records
            .iter()
            .filter(|r| r.tag == "SOUR")
            .map(|r| (r.xref.as_deref().unwrap(), r))
            .collect();
        let person = &records[2];
        let mut refs = Refs::new(&sources);
        let birth = refs.cites(&person.first("BIRT").unwrap().children);
        let death = refs.cites(&person.first("DEAT").unwrap().children);
        let emig = refs.cites(&person.first("EMIG").unwrap().children);
        expect_that!(birth, eq(&Cites::Refs { numbers: vec![1] }));
        expect_that!(death, eq(&Cites::Needed));
        expect_that!(emig, eq(&birth));
        let list = refs.references();
        expect_that!(list.len(), eq(1));
        expect_that!(list[0].title, eq("Emigration register, 1855"));
        expect_that!(list[0].source_page.as_deref(), some(eq("source-SR1.html")));
        expect_that!(
            list[0].publication_html,
            eq("<a href=\"https://www.digitalarkivet.no/x\">Digitalarkivet transcription</a>")
        );
        expect_that!(list[0].record_text, eq("Age 25."));
        expect_that!(
            refs.kind("@SR2@"),
            err(eq(&NotEvidence::Kind(Kind::Compiled)))
        );
    }

    #[gtest]
    fn links_each_url_in_a_publication_note() {
        expect_that!(
            publication(
                "Funeral Home Records, image 310; FamilySearch https://f.org/ark:/1 (index https://f.org/ark:/2)"
            ),
            eq(
                "Funeral Home Records, image 310; FamilySearch <a href=\"https://f.org/ark:/1\">f.org</a> \
                (index <a href=\"https://f.org/ark:/2\">f.org</a>)"
            )
        );
        expect_that!(
            publication("Digitalarkivet image, https://d.no/view/1"),
            eq("<a href=\"https://d.no/view/1\">Digitalarkivet image</a>")
        );
    }
}
