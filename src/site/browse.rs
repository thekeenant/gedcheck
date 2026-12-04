//! `people/people.json`: the data the browsing views read (the family view, the fan chart and
//! the search box). One entry per person:
//!
//! `{"id","n" name,"y" years,"b" birthplace,"pg" has a page,"f"/"m" [parent id, link label],
//!   "fams" [{"sp" spouse id,"ch" [child ids]}]}`
//!
//! `"g"` is "M" or "F" when known, for relationship words.
//! A living person gets only id, name, relationships and `"lv":1`: no years, no places; the
//! person the site is compiled for also has `"y":"born <year>"`.

use std::fmt::Write as _;

use super::person::link_label;
use super::view::search::{Entry, Marriage, Yes};
use super::{Site, years};
use crate::places;

pub(super) fn json_str(text: &str) -> String {
    let mut out = String::from("\"");
    for c in text.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            c if u32::from(c) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", u32::from(c));
            }
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

fn id(xref: &str) -> &str {
    xref.trim_matches('@')
}

/// The first two parts of a place: "Nordre Fjeld, Valle Parish".
fn short_place(place: &str) -> String {
    place
        .split(',')
        .map(str::trim)
        .take(2)
        .collect::<Vec<_>>()
        .join(", ")
}

/// One entry per person in the tree.
pub fn people(site: &Site<'_>) -> Vec<Entry> {
    let mut out = Vec::new();
    for (xref, person) in &site.tree.people {
        let Some(rec) = site.records.get(xref.as_str()) else {
            continue;
        };
        let sex = rec.text("SEX");
        let mut entry = Entry {
            id: id(xref).to_owned(),
            n: person.name.clone(),
            g: (sex == "M" || sex == "F").then(|| sex.to_owned()),
            lv: None,
            y: None,
            b: None,
            pg: None,
            p: None,
            f: None,
            m: None,
            fams: Vec::new(),
        };
        if site.living.contains(xref.as_str()) {
            entry.lv = Some(Yes);
            let detail = site.living_detail(xref);
            entry.y = Some(detail).filter(|d| d != "living");
            entry.pg = site.family.contains(xref.as_str()).then_some(Yes);
        } else {
            entry.y = Some(years(person)).filter(|y| !y.is_empty());
            let birth = rec
                .first("BIRT")
                .or_else(|| rec.first("CHR"))
                .or_else(|| rec.first("BAPM"))
                .map(places::describe)
                .unwrap_or_default();
            entry.b = (!birth.is_empty()).then(|| short_place(&birth));
            entry.pg = Some(Yes);
            // The portrait from their page, for the family chart's boxes.
            entry.p = site
                .scans
                .portrait_of(xref)
                .map(super::scans::Scan::web_path);
        }
        if let Some(famc) = rec.first("FAMC")
            && let Some(fam) = site.records.get(famc.value.as_str())
        {
            let link = |tag: &str, role: &str| {
                let parent = fam.text(tag);
                (!parent.is_empty()).then(|| (id(parent).to_owned(), link_label(famc, role)))
            };
            entry.f = link("HUSB", "FATH");
            entry.m = link("WIFE", "MOTH");
        }
        for fams_link in rec.all("FAMS") {
            let Some(fam) = site.records.get(fams_link.value.as_str()) else {
                continue;
            };
            let spouse = [fam.text("HUSB"), fam.text("WIFE")]
                .into_iter()
                .find(|x| !x.is_empty() && *x != xref.as_str());
            entry.fams.push(Marriage {
                sp: spouse.map(|s| id(s).to_owned()),
                ch: fam.all("CHIL").map(|c| id(&c.value).to_owned()).collect(),
            });
        }
        out.push(entry);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn escapes_json_and_shortens_places() {
        expect_that!(json_str("Anne \"Kari\"\\"), eq("\"Anne \\\"Kari\\\"\\\\\""));
        expect_that!(
            short_place("Nordre Fjeld, Valle Parish, Setesdal District, Norway"),
            eq("Nordre Fjeld, Valle Parish")
        );
    }
}
