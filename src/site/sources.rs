//! A page per source of evidence (`people/source-SR1.html`): what the source is, a link to the
//! original where it is kept, every image we have of it at full size, our transcription, and
//! everyone it names with what it says about them. `people/sources.html` lists them all.
//!
//! Only sources that can prove a fact get a page (compiled trees are never cited), and only
//! when they name someone who has a page, so no page exists for a record of the living alone.

use std::collections::BTreeMap;

use super::Site;
use super::person::{FACTS, date_of};
use super::refs::publication;
use super::view::{NamedFact, NamedPerson, SourceGroup, SourceIndex, SourcePage, SourceRow};
use crate::ged7::sources::Kind;
use crate::gedcom::Node;

/// One fact a source supports.
struct Citation<'a> {
    xref: &'a str,
    what: String,
    page: String,
    text: String,
}

/// The file of a source's page, beside the person pages.
pub fn file(source: &str) -> String {
    format!("source-{}.html", source.trim_matches('@'))
}

fn word(fact: &Node) -> String {
    let base = match fact.tag.as_str() {
        "NAME" => "Name",
        "MARR" => "Marriage",
        "DIV" => "Divorce",
        tag => FACTS
            .iter()
            .find(|(t, _)| *t == tag)
            .map_or("Named", |(_, w)| *w),
    };
    let base = match fact.text("TYPE") {
        t if fact.tag == "EVEN" && !t.is_empty() => t,
        _ => base,
    };
    let date = date_of(fact);
    if date.is_empty() {
        base.to_owned()
    } else {
        format!("{base}, {date}")
    }
}

fn add<'a>(
    out: &mut BTreeMap<&'a str, Vec<Citation<'a>>>,
    site: &Site<'a>,
    people: &[&'a str],
    what: &str,
    cit: &'a Node,
) {
    if site
        .sources
        .get(cit.value.as_str())
        .is_none_or(|s| !Kind::parse(s.text("_KIND")).is_citable())
    {
        return;
    }
    let Some((source, _)) = site.sources.get_key_value(cit.value.as_str()) else {
        return;
    };
    for xref in people {
        out.entry(source).or_default().push(Citation {
            xref,
            what: what.to_owned(),
            page: cit.text("PAGE").to_owned(),
            text: cit.first("DATA").map_or("", |d| d.text("TEXT")).to_owned(),
        });
    }
}

/// Every evidence source cited for someone with a page, and each fact it is cited for; and the
/// source of each shown person's portrait.
/// The sources that get a page of their own.
pub fn with_pages<'a>(site: &Site<'a>) -> std::collections::BTreeSet<&'a str> {
    citations(site).into_keys().collect()
}

fn citations<'a>(site: &Site<'a>) -> BTreeMap<&'a str, Vec<Citation<'a>>> {
    let mut out = BTreeMap::new();
    let shown = |x: &str| x != site.root && !site.living.contains(x);
    for (xref, rec) in &site.records {
        let people: Vec<&str> = if rec.tag == "INDI" {
            vec![*xref]
        } else {
            ["HUSB", "WIFE"]
                .iter()
                .filter_map(|t| site.records.get_key_value(rec.text(t)).map(|(k, _)| *k))
                .collect()
        };
        let people: Vec<&str> = people.into_iter().filter(|x| shown(x)).collect();
        if people.is_empty() {
            continue;
        }
        for child in &rec.children {
            if child.tag == "SOUR" {
                add(&mut out, site, &people, "Named in the record", child);
                continue;
            }
            for cit in child.all("SOUR") {
                add(&mut out, site, &people, &word(child), cit);
            }
        }
    }
    // A portrait's source has a page too, since the portrait links to it, naming whom it shows.
    for (xref, rec) in &site.records {
        if rec.tag != "INDI" || !shown(xref) {
            continue;
        }
        let Some(source) = site
            .scans
            .portrait_of(xref)
            .and_then(|scan| scan.source.as_deref())
            .and_then(|s| site.sources.get_key_value(s))
            .map(|(k, _)| *k)
        else {
            continue;
        };
        let list = out.entry(source).or_default();
        if !list.iter().any(|c| c.xref == *xref) {
            list.push(Citation {
                xref,
                what: "Portrait".to_owned(),
                page: String::new(),
                text: String::new(),
            });
        }
    }
    for list in out.values_mut() {
        list.sort_by_key(|c| {
            site.tree
                .people
                .get(c.xref)
                .and_then(crate::tree::Person::born)
                .map_or(i32::MAX, |r| r.low)
        });
    }
    out
}

fn kind_text(kind: Kind) -> &'static str {
    match kind {
        Kind::Original => "An original record.",
        Kind::Image => "A photograph or scan of the original record.",
        Kind::Index => {
            "An index or transcription made from the record. It points to the original but is \
             not the record itself."
        }
        Kind::Tradition => {
            "A family tradition as it was printed. It records what the family believed, not \
             proof that it happened."
        }
        Kind::Claim => {
            "A published genealogy, cited for what it claims. It is not a record and proves \
             nothing by itself."
        }
        Kind::Compiled | Kind::Unknown => "",
    }
}

/// Our reading of the source (`_ANAL`): what the record shows beyond its own words, and what it
/// may mean, each guess marked "probably" or "may" in the text itself.
fn reading(source: &Node) -> Vec<String> {
    source
        .all("_ANAL")
        .map(|n| n.value.trim())
        .filter(|n| !n.is_empty())
        .map(str::to_owned)
        .collect()
}

/// The notes on the source, leaving out those only about how the tree was converted.
fn notes(source: &Node) -> Vec<String> {
    source
        .all("NOTE")
        .map(|n| n.value.trim())
        .filter(|n| !n.is_empty() && !n.starts_with("Converted from") && !n.contains('{'))
        .map(str::to_owned)
        .collect()
}

/// Everyone the source names, one person's facts together, people in birth order.
fn named(site: &Site<'_>, list: &mut [Citation<'_>]) -> Vec<NamedPerson> {
    let order: Vec<&str> = list.iter().map(|c| c.xref).collect();
    list.sort_by_key(|c| order.iter().position(|x| *x == c.xref));
    let mut out: Vec<(&str, NamedPerson)> = Vec::new();
    for c in list.iter() {
        let fact = NamedFact {
            what: c.what.clone(),
            page: c.page.clone(),
            text: c.text.clone(),
        };
        match out.last_mut() {
            Some((x, named)) if *x == c.xref => named.facts.push(fact),
            _ => {
                let Some(person) = site.link_view(c.xref) else {
                    continue;
                };
                out.push((
                    c.xref,
                    NamedPerson {
                        person,
                        facts: vec![fact],
                    },
                ));
            }
        }
    }
    out.into_iter().map(|(_, n)| n).collect()
}

fn page(site: &Site<'_>, xref: &str, source: &Node, list: &mut [Citation<'_>]) -> SourcePage {
    let publ = source.text("PUBL");
    SourcePage {
        id: xref.trim_matches('@').to_owned(),
        file: file(xref),
        title: source.text("TITL").to_owned(),
        kind_text: kind_text(Kind::parse(source.text("_KIND"))).to_owned(),
        publication_html: (!publ.is_empty()).then(|| publication(publ)),
        notes: notes(source),
        reading: reading(source),
        named: named(site, list),
        documents: site.scans.documents_of(xref),
        record: site.scans.record(xref),
    }
}

/// The source pages and the Sources index, as data.
pub fn views(site: &Site<'_>) -> (Vec<SourcePage>, SourceIndex) {
    let mut pages = Vec::new();
    let mut rows: Vec<(SourceRow, bool)> = Vec::new();
    for (xref, mut list) in citations(site) {
        let Some(source) = site.sources.get(xref) else {
            continue;
        };
        let view = page(site, xref, source, &mut list);
        let mut people: Vec<&str> = list.iter().map(|c| c.xref).collect();
        people.dedup();
        rows.push((
            SourceRow {
                title: view.title.clone(),
                file: view.file.clone(),
                kind: Kind::parse(source.text("_KIND")).to_string(),
                people: u32::try_from(people.len()).unwrap_or(u32::MAX),
            },
            !site.scans.of(xref).is_empty(),
        ));
        pages.push(view);
    }
    rows.sort_by_key(|r| r.0.title.to_lowercase());
    let groups = [("With images", true), ("Without images yet", false)]
        .into_iter()
        .map(|(heading, images)| SourceGroup {
            heading: heading.to_owned(),
            sources: rows
                .iter()
                .filter(|r| r.1 == images)
                .map(|r| r.0.clone())
                .collect(),
        })
        .collect();
    (pages, SourceIndex { groups })
}
