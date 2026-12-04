//! Stories, households and the rest of a person page as data: story text as blocks of inline
//! runs, the household pages, the Stories and Open questions indexes, the descendants list and
//! the photographs. Nothing here is HTML; the renderers escape every text field.

use serde::Serialize;
use ts_rs::TS;

use super::{Cites, Label, PersonLink, Reference};

/// A run of story text.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Inline {
    Text {
        text: String,
    },
    /// `*words*`, which may hold links and references.
    Emphasis {
        children: Vec<Inline>,
    },
    /// `[label](href)`.
    Link {
        label: String,
        href: String,
    },
    /// `[@SR1@]`: a reference mark, numbered into the page's reference list.
    Cite {
        number: u32,
    },
}

/// A block of story text.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Block {
    Paragraph {
        inlines: Vec<Inline>,
    },
    /// Lines starting `- `; runs of them, even with blank lines between, make one list.
    List {
        items: Vec<Vec<Inline>>,
    },
    /// A `### ` heading inside a person's open questions.
    Heading {
        text: String,
    },
}

/// A link from a person page to a household they belong to.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct HouseholdLink {
    /// "Grew up in" or "Household".
    pub word: String,
    pub file: String,
    pub title: String,
}

/// One descendant in the list under a person page's sunburst.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Descendant {
    /// `None` for a child with no record in the tree.
    pub person: Option<PersonLink>,
    /// The weakest link on the way down from the page's person.
    pub label: Label,
    pub children: Vec<Descendant>,
}

/// Who an event on a household page is about.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Who {
    /// The couple's marriage.
    Both,
    /// `None` for someone with no record in the tree.
    Person { person: Option<PersonLink> },
}

/// One event in a household chapter.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ChapterRow {
    pub date: String,
    pub who: Who,
    /// "Born", "Occupation: farmer".
    pub what: String,
    pub place: String,
    pub cites: Cites,
}

/// The household's life in one place.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Chapter {
    pub place: String,
    /// "1855", "1855–1870", or "" when no event is dated.
    pub years: String,
    /// The family's text for this chapter, when written.
    pub story: Option<Vec<Block>>,
    pub rows: Vec<ChapterRow>,
}

/// A link to a household page.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct HouseholdRef {
    pub file: String,
    pub title: String,
}

/// One of the couple, with the household they grew up in.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct CameFrom {
    pub person: Option<PersonLink>,
    pub household: HouseholdRef,
}

/// A child of the household, with the households they made.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct HouseholdChild {
    pub person: Option<PersonLink>,
    pub households: Vec<HouseholdRef>,
}

/// A couple's household page (`people/family-F1.html`).
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct HouseholdPage {
    /// The record id without its @ signs ("F1").
    pub id: String,
    pub file: String,
    /// "Hans Fjeld and Ingrid Olsdatter".
    pub title: String,
    pub description: String,
    pub husband: Option<PersonLink>,
    pub wife: Option<PersonLink>,
    pub story: Option<Vec<Block>>,
    pub came_from: Vec<CameFrom>,
    pub chapters: Vec<Chapter>,
    /// Oldest first.
    pub children: Vec<HouseholdChild>,
    /// The Records section, still built in Rust with the record images.
    pub records_html: String,
    pub references: Vec<Reference>,
}

/// One household on the Stories page.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct StoryEntry {
    pub file: String,
    pub title: String,
    /// A story has been written for it.
    pub written: bool,
}

/// One person on the Open questions page.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct OpenEntry {
    pub file: String,
    pub name: String,
    /// The person's first question, or "".
    pub first_question: String,
}
