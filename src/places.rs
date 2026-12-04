//! Places: reading them from Geni's two styles, and checks for places that do not make sense.

use std::collections::{BTreeMap, BTreeSet};

use crate::checks::{Finding, Kind};
use crate::gedcom::Node;
use crate::tree::{Event, Person};

/// Jamestown, the first lasting European settlement in the Americas this tree reaches.
const FIRST_AMERICAN_SETTLEMENT: i32 = 1607;

/// Words that show a place is a guess rather than a reading of a record.
const UNCERTAIN_WORDS: &[&str] = &["probably", "possibly", "maybe", "unknown", "perhaps"];

/// Place components that mean the Americas. Whole components only, so "Plymouth, Devon" and
/// "Boston, Lincolnshire" do not match.
const AMERICAN_PARTS: &[&str] = &[
    "united states",
    "usa",
    "colonial america",
    "british colonial america",
    "america",
    "canada",
    "massachusetts",
    "massachusetts bay colony",
    "province of massachusetts",
    "plymouth colony",
    "connecticut",
    "connecticut colony",
    "new hampshire",
    "vermont",
    "maine",
    "rhode island",
    "new york",
    "minnesota",
    "wisconsin",
    "iowa",
    "illinois",
    "ma",
    "mn",
    "vt",
    "ct",
    "nh",
];

/// Geni writes a place as PLAC text, as an ADDR block (CITY, STAE, CTRY), or both.
/// The result joins them, skipping ADDR parts the PLAC text already contains.
pub fn describe(event: &Node) -> String {
    let mut parts: Vec<String> = Vec::new();
    let plac = event.text("PLAC").trim();
    if !plac.is_empty() {
        parts.push(plac.to_owned());
    }
    if let Some(addr) = event.first("ADDR") {
        for tag in ["CITY", "STAE", "CTRY"] {
            let value = addr.text(tag).trim();
            if !value.is_empty() && !plac.contains(value) {
                parts.push(value.to_owned());
            }
        }
    }
    parts.join(", ")
}

fn components(place: &str) -> impl Iterator<Item = String> + '_ {
    place.split(',').map(|c| c.trim().to_lowercase())
}

fn is_uncertain(place: &str) -> bool {
    let lower = place.to_lowercase();
    place.contains('?')
        || lower
            .split(|c: char| !c.is_alphabetic())
            .any(|w| UNCERTAIN_WORDS.contains(&w))
}

fn is_american(place: &str) -> bool {
    components(place).any(|c| AMERICAN_PARTS.contains(&c.as_str()))
}

fn events(p: &Person) -> [(&'static str, Option<&Event>); 3] {
    [
        ("birth", p.birth.as_ref()),
        ("death", p.death.as_ref()),
        ("burial", p.burial.as_ref()),
    ]
}

pub fn checks(p: &Person, out: &mut Vec<Finding>) {
    for (label, event) in events(p) {
        let Some(event) = event else { continue };
        if event.place.is_empty() {
            continue;
        }
        let detail = format!("{}: {label} {} at {:?}", p.name, event.date, event.place);
        if is_uncertain(&event.place) {
            out.push(Finding {
                kind: Kind::UncertainPlace,
                people: vec![p.xref.clone()],
                detail: detail.clone(),
            });
        }
        let too_early = event
            .years
            .is_some_and(|y| y.high < FIRST_AMERICAN_SETTLEMENT);
        if too_early && is_american(&event.place) {
            out.push(Finding {
                kind: Kind::AmericanPlaceTooEarly,
                people: vec![p.xref.clone()],
                detail,
            });
        }
    }
}

/// An event's place as decimal latitude and longitude, from PLAC: MAP ("N61.15068",
/// "W91.9"). None when the place has no MAP or it does not parse.
pub fn coordinates(event: &Node) -> Option<(f64, f64)> {
    let map = event.first("PLAC")?.first("MAP")?;
    let signed = |text: &str, plus: char, minus: char| {
        let mut chars = text.chars();
        let sign = match chars.next()? {
            c if c == plus => 1.0,
            c if c == minus => -1.0,
            _ => return None,
        };
        chars.as_str().parse::<f64>().ok().map(|v| sign * v)
    };
    Some((
        signed(map.text("LATI"), 'N', 'S')?,
        signed(map.text("LONG"), 'E', 'W')?,
    ))
}

/// A place's coordinates as written under PLAC: MAP, e.g. ("N61.15068", "E8.62043").
type Coordinates = (String, String);

/// Every PLAC in the record, with its coordinates if it has a MAP.
fn plac_nodes<'a>(node: &'a Node, out: &mut Vec<(&'a str, Option<Coordinates>)>) {
    for child in &node.children {
        if child.tag == "PLAC" {
            let map = child
                .first("MAP")
                .map(|m| (m.text("LATI").to_owned(), m.text("LONG").to_owned()));
            out.push((child.value.trim(), map));
        }
        plac_nodes(child, out);
    }
}

/// A place text that has coordinates somewhere should have the same coordinates everywhere it
/// appears, so a place added later is not left off the map or put in a second spot.
pub fn map_checks(records: &[Node], out: &mut Vec<Finding>) {
    let mut by_place: BTreeMap<&str, Vec<(&str, Option<Coordinates>)>> = BTreeMap::new();
    for rec in records {
        let Some(xref) = rec.xref.as_deref() else {
            continue;
        };
        let mut found = Vec::new();
        plac_nodes(rec, &mut found);
        for (place, map) in found {
            by_place.entry(place).or_default().push((xref, map));
        }
    }
    for (place, uses) in by_place {
        let maps: BTreeSet<_> = uses.iter().filter_map(|(_, m)| m.as_ref()).collect();
        let Some(first) = maps.first() else {
            continue;
        };
        let odd: BTreeSet<String> = uses
            .iter()
            .filter(|(_, m)| maps.len() > 1 || m.as_ref() != Some(*first))
            .map(|(x, _)| (*x).to_owned())
            .collect();
        if !odd.is_empty() {
            let how = if maps.len() > 1 {
                "has different coordinates in different records"
            } else {
                "has coordinates in some records and none in others"
            };
            out.push(Finding {
                kind: Kind::PlaceMapMismatch,
                people: odd.into_iter().collect(),
                detail: format!("{place:?} {how}"),
            });
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{gedcom, tree};
    use googletest::prelude::*;

    fn kinds(text: &str) -> Vec<Kind> {
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        let mut out = Vec::new();
        for p in tree.people.values() {
            checks(p, &mut out);
        }
        out.into_iter().map(|f| f.kind).collect()
    }

    #[gtest]
    fn joins_plac_and_geni_address_without_repeats() {
        let records = gedcom::parse(
            "0 @A@ INDI\n1 BURI\n2 PLAC Pinecrest Cemetery\n2 ADDR\n3 CITY Westby\n3 STAE Wisconsin\n\
             1 DEAT\n2 PLAC Mentor Township, Clark County, Wisconsin\n2 ADDR\n3 STAE Wisconsin\n",
        )
        .unwrap();
        let person = &records[0];
        expect_that!(
            describe(person.first("BURI").unwrap()),
            eq("Pinecrest Cemetery, Westby, Wisconsin")
        );
        expect_that!(
            describe(person.first("DEAT").unwrap()),
            eq("Mentor Township, Clark County, Wisconsin")
        );
    }

    #[gtest]
    fn flags_guessed_places() {
        let text = "0 @A@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE ABT 1627\n2 PLAC Probably\n\
                    0 @B@ INDI\n1 NAME B /X/\n1 BIRT\n2 DATE 1600\n2 PLAC England?\n\
                    0 @C@ INDI\n1 NAME C /X/\n1 BIRT\n2 DATE 1830\n2 PLAC Nordre Fjeld, Valle, Norway\n";
        expect_that!(
            kinds(text),
            elements_are![eq(&Kind::UncertainPlace), eq(&Kind::UncertainPlace)]
        );
    }

    #[gtest]
    fn flags_american_places_before_settlement_only() {
        let text = "0 @A@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1550\n2 ADDR\n3 STAE Massachusetts\n\
                    0 @B@ INDI\n1 NAME B /X/\n1 BIRT\n2 DATE 1653\n2 ADDR\n3 STAE Massachusetts\n\
                    0 @C@ INDI\n1 NAME C /X/\n1 BIRT\n2 DATE 1550\n2 PLAC Boston, Lincolnshire, England\n";
        expect_that!(kinds(text), elements_are![eq(&Kind::AmericanPlaceTooEarly)]);
    }

    fn map_kinds(text: &str) -> Vec<Finding> {
        let mut out = Vec::new();
        map_checks(&gedcom::parse(text).unwrap(), &mut out);
        out
    }

    #[gtest]
    fn flags_a_place_with_coordinates_in_some_records_only() {
        let text = "0 @I1@ INDI\n1 BIRT\n2 PLAC Valle\n3 MAP\n4 LATI N61.1\n4 LONG E8.5\n\
                    0 @I2@ INDI\n1 DEAT\n2 PLAC Valle\n\
                    0 @F1@ FAM\n1 MARR\n2 PLAC Valle\n3 MAP\n4 LATI N61.1\n4 LONG E8.5\n\
                    0 @I3@ INDI\n1 BIRT\n2 PLAC Kongsberg\n";
        expect_that!(
            map_kinds(text),
            elements_are![matches_pattern!(Finding {
                kind: eq(&Kind::PlaceMapMismatch),
                people: elements_are![eq("@I2@")],
                ..
            })]
        );
    }

    #[gtest]
    fn flags_every_record_when_coordinates_differ() {
        let text = "0 @I1@ INDI\n1 BIRT\n2 PLAC Valle\n3 MAP\n4 LATI N61.1\n4 LONG E8.5\n\
                    0 @I2@ INDI\n1 DEAT\n2 PLAC Valle\n3 MAP\n4 LATI N60.0\n4 LONG E8.5\n";
        expect_that!(
            map_kinds(text),
            elements_are![matches_pattern!(Finding {
                people: elements_are![eq("@I1@"), eq("@I2@")],
                ..
            })]
        );
    }

    #[gtest]
    fn reads_map_coordinates_with_their_hemisphere() {
        let records = gedcom::parse(
            "0 @I1@ INDI\n1 BIRT\n2 PLAC Westby\n3 MAP\n4 LATI N43.66\n4 LONG W90.85\n\
             1 DEAT\n2 PLAC Nowhere\n",
        )
        .unwrap();
        let person = &records[0];
        expect_that!(
            person.first("BIRT").and_then(coordinates),
            some((approx_eq(43.66), approx_eq(-90.85)))
        );
        expect_that!(person.first("DEAT").and_then(coordinates), none());
    }
}
