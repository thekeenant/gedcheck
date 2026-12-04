//! The Descendants section of a person page: a sunburst drawn by family.js, and the same
//! descendants as a nested list, which is the chart's text version and what narrow screens show.
//!
//! Privacy: a living descendant appears by name only and is not followed further, so the chart
//! stops at the last deceased generation.

use super::Site;
use super::person::label;
use super::view::Label;
use super::view::story::Descendant;
use crate::gedcom::Node;

/// Generations below the person: children to great-great-grandchildren.
pub const GENERATIONS: usize = 4;

/// The children of `xref` in every marriage, each with the label of their link to `xref`.
pub fn children<'a>(site: &Site<'a>, xref: &str) -> Vec<(&'a str, &'static str)> {
    let Some(rec) = site.records.get(xref) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for fams in rec.all("FAMS") {
        let Some(fam) = site.records.get(fams.value.as_str()) else {
            continue;
        };
        let role = if fam.text("HUSB") == xref {
            "FATH"
        } else {
            "MOTH"
        };
        for chil in fam.all("CHIL") {
            let Some((child, child_rec)) = site.records.get_key_value(chil.value.as_str()) else {
                continue;
            };
            let link = child_rec
                .all("FAMC")
                .find(|f| f.value == fams.value)
                .map_or("open", |famc| label(famc, role));
            out.push((*child, link));
        }
    }
    out
}

fn weaker(a: Label, b: Label) -> Label {
    let rank = |l: Label| match l {
        Label::Proven => 3,
        Label::Supported => 2,
        Label::Traditional => 1,
        Label::Open => 0,
    };
    if rank(a) < rank(b) { a } else { b }
}

fn label_of(word: &str) -> Label {
    match word {
        "proven" => Label::Proven,
        "supported" => Label::Supported,
        "traditional" => Label::Traditional,
        _ => Label::Open,
    }
}

fn list(site: &Site<'_>, xref: &str, path: Label, depth: usize) -> Vec<Descendant> {
    if depth == GENERATIONS || site.living.contains(xref) {
        return Vec::new();
    }
    children(site, xref)
        .into_iter()
        .map(|(child, link)| {
            let link = label_of(link);
            let shown = if depth == 0 { link } else { weaker(path, link) };
            Descendant {
                person: site.link_view(child),
                label: shown,
                children: list(site, child, shown, depth + 1),
            }
        })
        .collect()
}

/// The person's descendants as a tree, or nothing when they have no recorded children.
pub fn tree(site: &Site<'_>, rec: &Node) -> Vec<Descendant> {
    list(site, rec.xref.as_deref().unwrap_or(""), Label::Proven, 0)
}
