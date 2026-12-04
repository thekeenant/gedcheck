//! The surname and place indexes of everyone with a page.

use std::collections::{BTreeMap, BTreeSet};

use super::html::escape;
use super::view::{LetterLink, PeopleIndex, PersonLink, PlaceNode, PlacesPage, SurnameGroup};
use super::{Site, gazetteer};
use crate::places;

fn surname(rec: &crate::gedcom::Node) -> String {
    let Some(name) = rec.first("NAME") else {
        return String::new();
    };
    let surn = name.text("SURN").trim();
    if !surn.is_empty() {
        return surn.to_owned();
    }
    name.value
        .split('/')
        .nth(1)
        .map_or_else(String::new, |s| s.trim().to_owned())
}

/// Sort key that files "Ø" with "O", ignores case and brackets, the way a reader looks for a name.
fn key(text: &str) -> String {
    text.to_lowercase()
        .replace(['ø', 'ö'], "o")
        .replace(['æ', 'ä'], "a")
        .replace('å', "a")
        .trim_matches(|c: char| !c.is_alphanumeric())
        .to_owned()
}

/// Surnames that say no surname is known.
fn is_unknown(surname: &str) -> bool {
    matches!(
        key(surname).trim_end_matches(')'),
        "" | "unknown" | "nn" | "n.n." | "?"
    )
}

/// A person in the People index: their sort key, their link as HTML (the tie-break the
/// Rust-built page sorted by), and the link.
type Listed = (String, String, PersonLink);

pub fn people_index(site: &Site<'_>) -> PeopleIndex {
    let mut groups: BTreeMap<String, (String, Vec<Listed>)> = BTreeMap::new();
    for (xref, rec) in &site.records {
        if rec.tag != "INDI" || site.living.contains(xref) {
            continue;
        }
        let Some(link) = site.link_view(xref) else {
            continue;
        };
        let surname = surname(rec);
        let unknown = is_unknown(&surname);
        let shown = if unknown {
            "No surname recorded".to_owned()
        } else {
            surname
        };
        let person = site.tree.people.get(*xref);
        let born = person
            .and_then(crate::tree::Person::born)
            .map_or(i32::MAX, |r| r.low);
        // Unknown surnames go last, after Z.
        let sort = if unknown { "~".to_owned() } else { key(&shown) };
        let entry = groups
            .entry(sort)
            .or_insert_with(|| (shown.clone(), Vec::new()));
        entry.1.push((
            format!(
                "{born:05}{}",
                key(&person.map_or_else(String::new, |p| p.name.clone()))
            ),
            super::link_html(&link, ""),
            link,
        ));
    }
    let mut letters = Vec::new();
    let mut last = None;
    let mut anchors: BTreeMap<String, String> = BTreeMap::new();
    for sort in groups.keys() {
        let letter = sort
            .chars()
            .next()
            .filter(char::is_ascii_alphabetic)
            .map_or_else(
                || "other".to_owned(),
                |c| c.to_ascii_uppercase().to_string(),
            );
        if last.as_ref() != Some(&letter) {
            let label = if letter == "other" {
                "No surname".to_owned()
            } else {
                letter.clone()
            };
            letters.push(LetterLink {
                letter: letter.clone(),
                label,
            });
            anchors.insert(sort.clone(), letter.clone());
            last = Some(letter);
        }
    }
    let groups = groups
        .into_iter()
        .map(|(sort, (surname, mut people))| {
            people.sort_by(|a, b| (&a.0, &a.1).cmp(&(&b.0, &b.1)));
            SurnameGroup {
                anchor: anchors.get(&sort).map(|l| format!("letter-{l}")),
                surname,
                people: people.into_iter().map(|(_, _, link)| link).collect(),
            }
        })
        .collect();
    PeopleIndex { letters, groups }
}

/// Places as a tree from the country down: every event of someone who has died, filed at its
/// place, with who and what.
pub fn place_tree(site: &Site<'_>) -> gazetteer::Node {
    const EVENTS: &[(&str, &str)] = &[
        ("BIRT", "born"),
        ("CHR", "christened"),
        ("BAPM", "baptised"),
        ("EMIG", "emigrated"),
        ("IMMI", "immigrated"),
        ("RESI", "lived"),
        ("PROP", "owned land"),
        ("OCCU", "worked"),
        ("DEAT", "died"),
        ("BURI", "buried"),
    ];
    // (place as written, entry, coordinates)
    type Found = (String, String, Option<(f64, f64)>);
    // One line per person, place and kind of event, with the years together: "lived 1946,
    // 1950", not the same person listed once for each record.
    // (place, person, kind of event, years, coordinates)
    type Grouped<'a> = (String, &'a str, &'a str, Vec<String>, Option<(f64, f64)>);
    let mut grouped: Vec<Grouped> = Vec::new();
    for (xref, rec) in &site.records {
        if rec.tag != "INDI" || site.living.contains(xref) {
            continue;
        }
        for (tag, word) in EVENTS {
            for event in rec.all(tag) {
                let place = places::describe(event);
                if place.is_empty() {
                    continue;
                }
                let year = year_of(event.text("DATE"));
                if let Some(g) = grouped
                    .iter_mut()
                    .find(|g| g.0 == place && g.1 == &**xref && g.2 == *word)
                {
                    if let Some(y) = year
                        && !g.3.contains(&y)
                    {
                        g.3.push(y);
                    }
                } else {
                    grouped.push((
                        place,
                        xref,
                        word,
                        year.into_iter().collect(),
                        places::coordinates(event),
                    ));
                }
            }
        }
    }
    let found: Vec<Found> = grouped
        .into_iter()
        .map(|(place, xref, word, mut years, at)| {
            years.sort();
            let what = if years.len() > 1 {
                format!("{word} {}", years.join(", "))
            } else {
                (*word).to_owned()
            };
            let entry = format!(
                "<li title=\"As written: {}\">{} ({what})</li>",
                escape(&place),
                site.link(xref)
            );
            (place, entry, at)
        })
        .collect();
    let paths = gazetteer::paths(found.iter().map(|(p, _, _)| p.as_str()));
    let mut top = gazetteer::Node::default();
    for (place, entry, at) in found {
        if let Some(path) = paths.get(&place) {
            top.add(path, &place, entry, at);
        }
    }
    for country in top.children.values_mut() {
        country.flatten();
    }
    top
}

/// The first four-digit year in a date, if any.
fn year_of(date: &str) -> Option<String> {
    date.split(|c: char| !c.is_ascii_digit())
        .find(|w| w.len() == 4)
        .map(str::to_owned)
}

/// Each place in the tree, depth first: its page id, its name, and the names above it from
/// the nearest out ("Setesdal, Aust-Agder, Norway"), for the site search.
pub fn place_list(top: &gazetteer::Node) -> Vec<(String, String, String)> {
    fn walk(
        node: &gazetteer::Node,
        parent: &str,
        above: &[String],
        out: &mut Vec<(String, String, String)>,
    ) {
        let id = slug(parent, &node.name);
        let within: Vec<&str> = above.iter().rev().map(String::as_str).collect();
        out.push((id.clone(), node.name.clone(), within.join(", ")));
        let mut next = above.to_vec();
        next.push(node.name.clone());
        for child in node.children.values() {
            walk(child, &id, &next, out);
        }
    }
    let mut out = Vec::new();
    for country in top.children.values() {
        walk(country, "pl", &[], &mut out);
    }
    out
}

/// The Places page as data. `mapped` holds the ids of the places the map can show; `land` is
/// the sentence on the land panel, when there is one.
pub fn places_page(
    top: &gazetteer::Node,
    mapped: &BTreeSet<String>,
    land: Option<&str>,
) -> PlacesPage {
    // Countries by size; "Not placed" last.
    let mut countries: Vec<&gazetteer::Node> = top.children.values().collect();
    countries.sort_by_key(|n| (n.name == "Not placed", std::cmp::Reverse(n.count())));
    PlacesPage {
        land_intro: land.map(str::to_owned),
        countries: countries
            .into_iter()
            .map(|c| place_node(c, "pl", mapped))
            .collect(),
    }
}

/// Ids made of the keys along the path: `pl-norway-oppland-lesja`.
pub(super) fn slug(parent: &str, name: &str) -> String {
    let mut out = String::from(parent);
    out.push('-');
    out.push_str(&gazetteer::key(name).replace(' ', "_"));
    out
}

fn place_node(node: &gazetteer::Node, parent: &str, mapped: &BTreeSet<String>) -> PlaceNode {
    let id = slug(parent, &node.name);
    let mut entries = node.entries.clone();
    entries.sort();
    let mut children: Vec<&gazetteer::Node> = node.children.values().collect();
    children.sort_by_key(|n| key(&n.name));
    PlaceNode {
        mapped: mapped.contains(&id),
        name: node.name.clone(),
        count: u32::try_from(node.count()).unwrap_or(u32::MAX),
        entries_html: entries,
        children: children
            .into_iter()
            .map(|c| place_node(c, &id, mapped))
            .collect(),
        id,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn sorts_names_as_a_reader_looks_for_them() {
        expect_that!(key("(Nyblom)"), eq("nyblom"));
        expect_that!(key("Strøm"), eq("strom"));
        expect_that!(is_unknown("(unknown)"), eq(true));
        expect_that!(is_unknown("NN"), eq(true));
        expect_that!(is_unknown("Adams"), eq(false));
    }
}
