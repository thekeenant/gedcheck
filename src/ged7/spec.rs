//! The GEDCOM 7 rules, loaded from the official specification's tables (see spec/gedcom7).

use std::collections::{HashMap, HashSet};

const SUBSTRUCTURES: &str = include_str!("../../spec/gedcom7/substructures.tsv");
const CARDINALITIES: &str = include_str!("../../spec/gedcom7/cardinalities.tsv");
const PAYLOADS: &str = include_str!("../../spec/gedcom7/payloads.tsv");
const ENUMERATIONS: &str = include_str!("../../spec/gedcom7/enumerations.tsv");
const ENUMERATION_SETS: &str = include_str!("../../spec/gedcom7/enumerationsets.tsv");
const TAGS: &str = include_str!("../../spec/gedcom7/tags.tsv");

/// How many times a substructure may appear: `{min:max}`, with no max for `M`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Cardinality {
    pub min: usize,
    pub max: Option<usize>,
}

pub struct Spec {
    /// (superstructure URI, tag) to structure URI. Records have an empty superstructure.
    structure: HashMap<(String, String), String>,
    /// Superstructure URI to its allowed substructures and their cardinalities.
    cardinalities: HashMap<String, Vec<(String, Cardinality)>>,
    payload: HashMap<String, String>,
    /// Structure URI to the tags its enumeration allows.
    enum_tags: HashMap<String, HashSet<String>>,
}

fn rows(table: &str) -> impl Iterator<Item = Vec<&str>> {
    table
        .lines()
        .skip(1)
        .filter(|l| !l.is_empty())
        .map(|l| l.split('\t').collect())
}

fn cardinality(text: &str) -> Option<Cardinality> {
    let inner = text.strip_prefix('{')?.strip_suffix('}')?;
    let (min, max) = inner.split_once(':')?;
    Some(Cardinality {
        min: min.parse().ok()?,
        max: if max == "M" {
            None
        } else {
            Some(max.parse().ok()?)
        },
    })
}

impl Spec {
    pub fn load() -> Spec {
        let mut structure = HashMap::new();
        for row in rows(SUBSTRUCTURES) {
            if let [sup, tag, uri] = row[..] {
                structure.insert((sup.to_owned(), tag.to_owned()), uri.to_owned());
            }
        }
        let mut cardinalities: HashMap<String, Vec<(String, Cardinality)>> = HashMap::new();
        for row in rows(CARDINALITIES) {
            if let [sup, uri, card] = row[..]
                && let Some(card) = cardinality(card)
            {
                cardinalities
                    .entry(sup.to_owned())
                    .or_default()
                    .push((uri.to_owned(), card));
            }
        }
        let payload = rows(PAYLOADS)
            .filter_map(|r| match r[..] {
                [uri, p] => Some((uri.to_owned(), p.to_owned())),
                [uri] => Some((uri.to_owned(), String::new())),
                _ => None,
            })
            .collect();
        let tag_of: HashMap<&str, &str> = rows(TAGS)
            .filter_map(|r| match r[..] {
                [uri, tag] => Some((uri, tag)),
                _ => None,
            })
            .collect();
        let mut set_tags: HashMap<&str, HashSet<String>> = HashMap::new();
        for row in rows(ENUMERATION_SETS) {
            if let [set, value] = row[..]
                && let Some(tag) = tag_of.get(value)
            {
                set_tags.entry(set).or_default().insert((*tag).to_owned());
            }
        }
        let enum_tags = rows(ENUMERATIONS)
            .filter_map(|r| match r[..] {
                [uri, set] => Some((
                    uri.to_owned(),
                    set_tags.get(set).cloned().unwrap_or_default(),
                )),
                _ => None,
            })
            .collect();
        Spec {
            structure,
            cardinalities,
            payload,
            enum_tags,
        }
    }

    /// The structure a tag means under a superstructure ("" for a record).
    pub fn structure(&self, superstructure: &str, tag: &str) -> Option<&str> {
        self.structure
            .get(&(superstructure.to_owned(), tag.to_owned()))
            .map(String::as_str)
    }

    pub fn substructures(&self, superstructure: &str) -> &[(String, Cardinality)] {
        self.cardinalities
            .get(superstructure)
            .map_or(&[], Vec::as_slice)
    }

    /// The payload type of a structure; "" means no payload is allowed.
    pub fn payload(&self, uri: &str) -> &str {
        self.payload.get(uri).map_or("", String::as_str)
    }

    pub fn enum_allows(&self, uri: &str, value: &str) -> bool {
        value.starts_with('_')
            || self
                .enum_tags
                .get(uri)
                .is_some_and(|tags| tags.contains(value))
    }
}

/// The short name of a structure URI, for messages: `.../record-INDI` becomes `record-INDI`.
pub fn short(uri: &str) -> &str {
    uri.rsplit('/').next().unwrap_or(uri)
}
