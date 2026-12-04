//! The data files the browser scripts fetch, and the Sources searched page, as typed data.
//!
//! `search.json` and `people/people.json` keep their short keys: the browser downloads them
//! whole, and the scripts (`template/assets/*.js`) read those names.

use serde::{Serialize, Serializer};
use ts_rs::TS;

use super::Label;

/// A flag that is present (written as `1`) or left out.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Yes;

impl Serialize for Yes {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_u8(1)
    }
}

/// What a search entry finds.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, TS)]
#[ts(export)]
pub enum SearchKind {
    /// A person.
    #[serde(rename = "p")]
    Person,
    /// A place, on the Places page.
    #[serde(rename = "l")]
    Place,
    /// A page of the site.
    #[serde(rename = "g")]
    Page,
}

/// One entry of `search.json`, the index the search box and the results page share.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[ts(export)]
pub struct SearchEntry {
    pub k: SearchKind,
    /// The name or title.
    pub n: String,
    /// Years, the places around, a summary, or "living".
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub s: Option<String>,
    /// The link from the site root. A living person outside the immediate family has none.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub u: Option<String>,
}

/// A marriage in `people.json`: the spouse when known, and the children's ids.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[ts(export, rename = "PeopleMarriage")]
pub struct Marriage {
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub sp: Option<String>,
    pub ch: Vec<String>,
}

/// One person in `people/people.json`, which the family chart, the fan chart and the
/// relationship finder read. A living person has only an id, a name, `lv` and family links,
/// and the person the site is compiled for also a birth year.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[ts(export, rename = "PeopleEntry")]
pub struct Entry {
    /// The id without its `@` signs.
    pub id: String,
    pub n: String,
    /// "M" or "F" when known, for relationship words.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub g: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional, type = "1")]
    pub lv: Option<Yes>,
    /// Years, or "born 1980" for the person the site is compiled for.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub y: Option<String>,
    /// Where they were born, its first two parts.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub b: Option<String>,
    /// Has a page of their own.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional, type = "1")]
    pub pg: Option<Yes>,
    /// The portrait from their page, from the site root.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub p: Option<String>,
    /// Father's id and the label on the link to him.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub f: Option<(String, Label)>,
    /// Mother's id and the label on the link to her.
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub m: Option<(String, Label)>,
    /// Each marriage; left out when there are none.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Marriage>>", optional)]
    pub fams: Vec<Marriage>,
}

/// What a search turned up.
#[derive(Debug, Default, PartialEq, Eq, Clone, Copy, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export, rename = "SearchOutcome")]
pub enum Outcome {
    #[default]
    Found,
    Partly,
    Nothing,
}

impl Outcome {}

/// A name, linked when it has a page.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export, rename = "SearchName")]
pub struct Named {
    pub name: String,
    /// The page, relative to `people/`.
    pub href: Option<String>,
}

/// One record set searched.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export, rename = "SearchedSet")]
pub struct Search {
    pub title: String,
    pub outcome: Outcome,
    pub place: Option<String>,
    pub years: Option<String>,
    /// The people it was searched for. The living are named without a link.
    pub people: Vec<Named>,
    pub text: String,
    /// The tree's sources that came from it. A compiled source has no page.
    pub records: Vec<Named>,
}

/// A family line and the searches made for it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SearchGroup {
    pub name: String,
    /// The heading's id: "Smith and Jones" as "smith-and-jones".
    pub anchor: String,
    pub searches: Vec<Search>,
}

/// `people/searches.html`: every record set searched, by family line.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SearchesPage {
    pub groups: Vec<SearchGroup>,
}
