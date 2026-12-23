//! People and families read from parsed GEDCOM records.

use std::collections::BTreeMap;

use crate::dates::{YearRange, year_range};
use crate::gedcom::Node;
use crate::places;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Event {
    pub date: String,
    pub years: Option<YearRange>,
    pub place: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Person {
    pub xref: String,
    pub name: String,
    pub birth: Option<Event>,
    pub death: Option<Event>,
    pub burial: Option<Event>,
    /// True for a DEAT or BURI line even with no date ("1 DEAT Y").
    pub has_death_record: bool,
    pub parent_families: Vec<String>,
    pub spouse_families: Vec<String>,
    /// Every other name on record: later NAME lines, and the name with a married surname
    /// (NAME._MARNM) in place of the birth surname.
    pub other_names: Vec<String>,
    /// The latest year of the earliest dated event in their life (LIFE_EVENTS): they were born
    /// by then.
    pub seen_by: Option<i32>,
}

impl Person {
    /// The display name, then every other name on record.
    pub fn names(&self) -> impl Iterator<Item = &str> {
        std::iter::once(self.name.trim()).chain(self.other_names.iter().map(String::as_str))
    }

    pub fn born(&self) -> Option<YearRange> {
        self.birth.as_ref().and_then(|e| e.years)
    }

    pub fn died(&self) -> Option<YearRange> {
        self.death.as_ref().and_then(|e| e.years)
    }

    pub fn birth_date(&self) -> &str {
        self.birth.as_ref().map_or("?", |e| e.date.as_str())
    }

    pub fn death_date(&self) -> &str {
        self.death.as_ref().map_or("?", |e| e.date.as_str())
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Family {
    pub xref: String,
    pub husband: Option<String>,
    pub wife: Option<String>,
    pub children: Vec<String>,
    /// The years of the marriage, when its date is known.
    pub married: Option<YearRange>,
}

#[derive(Debug, Default)]
pub struct Tree {
    pub people: BTreeMap<String, Person>,
    pub families: BTreeMap<String, Family>,
}

pub struct Parents<'a> {
    pub father: Option<&'a Person>,
    pub mother: Option<&'a Person>,
}

impl Tree {
    pub fn parents_of(&self, person: &Person) -> Vec<Parents<'_>> {
        person
            .parent_families
            .iter()
            .filter_map(|id| self.families.get(id))
            .map(|fam| Parents {
                father: fam.husband.as_ref().and_then(|x| self.people.get(x)),
                mother: fam.wife.as_ref().and_then(|x| self.people.get(x)),
            })
            .collect()
    }

    pub fn children_of(&self, person: &Person) -> impl Iterator<Item = &Person> {
        person
            .spouse_families
            .iter()
            .filter_map(|id| self.families.get(id))
            .flat_map(|fam| fam.children.iter())
            .filter_map(|id| self.people.get(id))
    }
}

fn event(node: Option<&Node>) -> Option<Event> {
    node.map(|n| {
        let date = n.text("DATE").to_owned();
        Event {
            years: year_range(&date),
            date,
            place: places::describe(n),
        }
    })
}

fn display_name(node: &Node, nicknames: bool) -> String {
    // A nickname (NAME.NICK) goes in double quotes after the given names, before the surname:
    // `John /Smith/` with NICK Jack reads John "Jack" Smith. Quotes already in the NICK are
    // dropped so they are not doubled.
    let mut raw = node.text("NAME").to_owned();
    if let Some(nick) = node
        .first("NAME")
        .map(|n| {
            n.text("NICK")
                .trim()
                .trim_matches(['"', '\u{201c}', '\u{201d}'])
                .trim()
        })
        .filter(|n| nicknames && !n.is_empty())
    {
        let at = raw.find('/').unwrap_or(raw.len());
        raw = format!("{} \"{nick}\" {}", raw[..at].trim_end(), &raw[at..]);
    }
    let joined = raw.replace('/', " ");
    let name = joined.split_whitespace().collect::<Vec<_>>().join(" ");
    if name.is_empty() {
        "(no name)".to_owned()
    } else {
        name
    }
}

/// Events a person has to be born for. A census or a voyage dates someone whose birth is unknown.
const LIFE_EVENTS: &[&str] = &[
    "ADOP", "CENS", "CONF", "EDUC", "EMIG", "GRAD", "IMMI", "NATU", "OCCU", "RESI", "RETI",
];

fn seen_by(node: &Node) -> Option<i32> {
    node.children
        .iter()
        .filter(|c| LIFE_EVENTS.contains(&c.tag.as_str()))
        .filter_map(|c| year_range(c.text("DATE")).map(|y| y.high))
        .min()
}

/// The names after the first NAME line, as display names, then the married names.
fn other_names(node: &Node) -> Vec<String> {
    node.all("NAME")
        .skip(1)
        .map(|n| n.value.replace('/', " "))
        .map(|n| n.split_whitespace().collect::<Vec<_>>().join(" "))
        .filter(|n| !n.is_empty())
        .chain(married_names(node))
        .collect()
}

/// Given names with each married surname: `Kari /Example/` with _MARNM Sample is Kari Sample.
fn married_names(node: &Node) -> Vec<String> {
    let Some(name) = node.first("NAME") else {
        return Vec::new();
    };
    let given = name
        .value
        .split('/')
        .next()
        .unwrap_or("")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ");
    if given.is_empty() {
        return Vec::new();
    }
    name.all("_MARNM")
        .map(|m| m.value.trim())
        .filter(|m| !m.is_empty())
        .map(|m| format!("{given} {m}"))
        .collect()
}

fn values(node: &Node, tag: &str) -> Vec<String> {
    node.all(tag).map(|n| n.value.clone()).collect()
}

fn optional(value: &str) -> Option<String> {
    (!value.is_empty()).then(|| value.to_owned())
}

pub fn build(records: &[Node]) -> Tree {
    build_with(records, true)
}

/// The tree, with nicknames in names only when `nicknames` is set (`family.toml`).
pub fn build_with(records: &[Node], nicknames: bool) -> Tree {
    let mut tree = Tree::default();
    for rec in records {
        let Some(xref) = rec.xref.clone() else {
            continue;
        };
        match rec.tag.as_str() {
            "INDI" => {
                // Geni often has a baptism but no birth; a baptism dates the birth closely enough.
                let birth = rec
                    .first("BIRT")
                    .or_else(|| rec.first("CHR"))
                    .or_else(|| rec.first("BAPM"));
                let person = Person {
                    xref: xref.clone(),
                    name: display_name(rec, nicknames),
                    birth: event(birth),
                    death: event(rec.first("DEAT")),
                    burial: event(rec.first("BURI")),
                    has_death_record: rec.first("DEAT").is_some() || rec.first("BURI").is_some(),
                    parent_families: values(rec, "FAMC"),
                    spouse_families: values(rec, "FAMS"),
                    other_names: other_names(rec),
                    seen_by: seen_by(rec),
                };
                tree.people.insert(xref, person);
            }
            "FAM" => {
                let family = Family {
                    xref: xref.clone(),
                    husband: optional(rec.text("HUSB")),
                    wife: optional(rec.text("WIFE")),
                    children: values(rec, "CHIL"),
                    married: event(rec.first("MARR")).and_then(|e| e.years),
                };
                tree.families.insert(xref, family);
            }
            _ => {}
        }
    }
    tree
}

#[cfg(test)]
mod nickname_tests {
    #[test]
    fn a_nickname_goes_in_quotes_before_the_surname() {
        let recs = crate::gedcom::parse("0 @I1@ INDI\n1 NAME John /Smith/\n2 NICK Jack\n0 TRLR\n")
            .unwrap();
        let tree = super::build(&recs);
        assert_eq!(tree.people["@I1@"].name, "John \"Jack\" Smith");
    }

    #[test]
    fn quotes_in_a_nickname_are_not_doubled_and_nicknames_can_be_hidden() {
        let recs =
            crate::gedcom::parse("0 @I1@ INDI\n1 NAME John /Smith/\n2 NICK \"Old John\"\n0 TRLR\n")
                .unwrap();
        assert_eq!(
            super::build(&recs).people["@I1@"].name,
            "John \"Old John\" Smith"
        );
        assert_eq!(
            super::build_with(&recs, false).people["@I1@"].name,
            "John Smith"
        );
    }
}
