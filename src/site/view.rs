//! The site's pages as data: what `gedcheck export` writes to `site-data.json` for the Astro site
//! in `web/`, and what the Rust page builders render. One shape per page, gathered once; the
//! TypeScript types in `web/src/types/generated/` are generated from these (`cargo xtask
//! gen-types`), so the two cannot drift.
//!
//! Text fields hold plain text; the renderer escapes them. Fields named `*_html` hold HTML the
//! Rust code has already built and escaped (record images), to be inserted as they are.

pub mod story;

use serde::Serialize;
use ts_rs::TS;

mod places;
pub use places::*;
mod home;
pub use home::*;
use story::{Block, Descendant, HouseholdLink, HouseholdPage, OpenEntry, StoryEntry};
pub mod lifelines;
pub mod search;

/// The superscript reference marks after a fact, or the flag for a fact no record proves.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Cites {
    /// `[source needed]`: the only sources are compiled trees or unread, or there are none.
    Needed,
    /// Numbers into the page's reference list.
    Refs { numbers: Vec<u32> },
}

/// One entry of a page's numbered reference list.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Reference {
    pub number: u32,
    pub title: String,
    /// The source's own page (`source-SR1.html`), or `None` when the title is itself an address
    /// and links out (or is plain text).
    pub source_page: Option<String>,
    /// The source's publication note, already linked.
    pub publication_html: String,
    pub page: String,
    /// The record's words quoted in the citation.
    pub record_text: String,
    /// False when the citation has not been checked against the record.
    pub checked: bool,
}

/// How a child's link to a parent is supported (docs/EVIDENCE.md).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Label {
    Proven,
    Supported,
    Traditional,
    Open,
}

impl Label {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Proven => "proven",
            Self::Supported => "supported",
            Self::Traditional => "traditional",
            Self::Open => "open",
        }
    }
}

/// A relative as a card on a person page.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Card {
    /// No one is recorded: "Not known", "Spouse not known".
    Unknown { text: String },
    /// A living member of the immediate family: a page with name and links only.
    Family {
        file: String,
        name: String,
        detail: String,
    },
    /// Any other living person: the name alone, no page.
    Living { name: String, detail: String },
    /// Someone who has died: their page, years and portrait.
    Person {
        file: String,
        name: String,
        years: String,
        /// The portrait's path from the site root.
        picture: Option<String>,
    },
}

/// One parent slot: Father or Mother, with the label on the link to them.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ParentSlot {
    pub role: String,
    pub parent: Option<LinkedParent>,
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LinkedParent {
    pub card: Card,
    pub label: Label,
}

/// A marriage on a person page: the spouse, what is known of the marriage, the children.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Marriage {
    /// `Card::Unknown` when no spouse is recorded.
    pub spouse: Card,
    /// "date, place" of the marriage, with its citations. Left out when the spouse is living.
    pub married: Option<Cited>,
    /// Citations on the family record as a whole, when any can be shown.
    pub family_records: Option<Vec<u32>>,
    pub children: Vec<Card>,
}

/// Text with its citations.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Cited {
    pub text: String,
    pub cites: Cites,
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct FamilyView {
    pub parents: Vec<ParentSlot>,
    pub siblings: Vec<Card>,
    pub marriages: Vec<Marriage>,
}

/// One row of the Facts table.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Fact {
    /// "Name" or "Also known as", across the date and place columns.
    Name {
        label: String,
        name: String,
        cites: Cites,
    },
    /// An event recorded as having happened, with no date or place.
    Undated { what: String, cites: Cites },
    Dated {
        what: String,
        date: String,
        place: String,
        cites: Cites,
    },
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Portrait {
    /// Where the photograph was found.
    pub href: String,
    /// The image's path from the site root.
    pub src: String,
    pub title: String,
    pub credit: String,
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct InfoRow {
    pub label: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Infobox {
    pub caption: String,
    pub portrait: Option<Portrait>,
    pub rows: Vec<InfoRow>,
    /// "4, 12": the person's numbers in the root's ancestor list, when all are above 1.
    pub ancestor_numbers: Option<String>,
}

/// The full page of someone who has died.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PersonPage {
    /// The record id without its @ signs ("I16"), the chart's anchor.
    pub id: String,
    /// The page's file under `people/`.
    pub file: String,
    pub name: String,
    /// The `<title>`: name and years.
    pub head_title: String,
    pub description: String,
    /// No chain of parent, child or spouse links joins this person to the root.
    pub unlinked: bool,
    /// The name in the person's own language and script.
    pub native_names: Vec<String>,
    pub infobox: Infobox,
    /// The households the person belongs to that have a page.
    pub households: Vec<HouseholdLink>,
    pub story: Option<Vec<Block>>,
    /// Every photograph after the infobox portrait.
    pub photographs: Vec<Portrait>,
    pub family: FamilyView,
    pub facts: Vec<Fact>,
    /// The open questions, with a `Block::Heading` for each question.
    pub open: Option<Vec<Block>>,
    /// Citations on the person record as a whole, when any can be shown.
    pub other_records: Option<Vec<u32>>,
    /// Children to great-great-grandchildren; empty when no child is recorded.
    pub descendants: Vec<Descendant>,
    pub records_html: String,
    pub references: Vec<Reference>,
}

/// A group of relatives on a living person's page: Parents, Brothers and sisters, Children.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct CardGroup {
    pub heading: String,
    pub cards: Vec<Card>,
}

/// A living member of the immediate family: name and family links only.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LivingPage {
    pub id: String,
    pub file: String,
    pub name: String,
    /// "living", or the birth year the person the site is compiled for agreed to show.
    pub detail: String,
    pub groups: Vec<CardGroup>,
}

/// A person named in a list, as `Site::link` shows them.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum PersonLink {
    Family {
        file: String,
        name: String,
    },
    Living {
        name: String,
    },
    Person {
        file: String,
        name: String,
        years: String,
        unlinked: bool,
    },
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SurnameGroup {
    /// "letter-A" on the first surname under each letter.
    pub anchor: Option<String>,
    pub surname: String,
    pub people: Vec<PersonLink>,
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LetterLink {
    /// "A", or "other" for people with no surname.
    pub letter: String,
    pub label: String,
}

/// The People index: everyone who has died, by surname.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PeopleIndex {
    pub letters: Vec<LetterLink>,
    pub groups: Vec<SurnameGroup>,
}

/// A record's transcription and translation, folded beneath its images.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Reading {
    /// The transcriber's opening note on how the record was read.
    pub note: Option<String>,
    /// The record's own words, as written.
    pub transcription: Option<String>,
    pub translation: Vec<ReadingParagraph>,
}

/// One paragraph of a translation: the translator's own note, or the record's words.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ReadingParagraph {
    pub note: bool,
    pub spans: Vec<Span>,
}

/// A run of text, in italics where the translation marks a word with `*`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Span {
    pub text: String,
    pub italic: bool,
}

/// One image of a record on its source page, at full size.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct RecordImage {
    /// The web-sized copy, from the site root.
    pub src: String,
    /// The full-size copy, from the site root.
    pub full: String,
    pub title: String,
    pub credit: String,
    /// The image's own page at the archive, when it has one.
    pub archive: Option<String>,
}

/// The record on a source page, in order: each folder's images, then that folder's reading.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum RecordPart {
    Image {
        image: RecordImage,
    },
    Reading {
        reading: Reading,
    },
    /// Pages of writing with no transcription yet.
    NotTranscribed,
}

/// A whole document (a PDF) published beside a source's images.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct DocumentLink {
    /// From the site root.
    pub path: String,
    pub title: String,
    pub credit: String,
}

/// What a source shows about one fact of a person.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct NamedFact {
    /// "Born, 3 May 1850", "Named in the record".
    pub what: String,
    /// Where in the source: page, entry, line.
    pub page: String,
    /// The record's words quoted in the citation.
    pub text: String,
}

/// A person a source names, with what it shows about them.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct NamedPerson {
    pub person: PersonLink,
    pub facts: Vec<NamedFact>,
}

/// A page per source of evidence (`people/source-SR1.html`).
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SourcePage {
    /// The record id without its @ signs ("SR1").
    pub id: String,
    /// The page's file under `people/`.
    pub file: String,
    pub title: String,
    /// What kind of source it is, in a sentence.
    pub kind_text: String,
    /// Where the original is kept, already linked.
    pub publication_html: Option<String>,
    pub notes: Vec<String>,
    /// Our reading of the record (`_ANAL`), one paragraph each.
    pub reading: Vec<String>,
    /// Everyone on the site it names, in birth order.
    pub named: Vec<NamedPerson>,
    pub documents: Vec<DocumentLink>,
    pub record: Vec<RecordPart>,
}

/// A source on the Sources index.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SourceRow {
    pub title: String,
    pub file: String,
    /// "original", "index", "image" and so on.
    pub kind: String,
    /// How many people on the site it names.
    pub people: u32,
}

#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SourceGroup {
    pub heading: String,
    pub sources: Vec<SourceRow>,
}

/// The Sources index: every source with a page, those with images first.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SourceIndex {
    pub groups: Vec<SourceGroup>,
}

/// The site-wide settings every page needs.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SiteInfo {
    pub title: String,
    /// The published address, ending in `/`, for canonical links.
    pub url: String,
    /// The family's header and footer partials, with `{root}` for the path to the site root.
    pub header: String,
    pub footer: String,
}

/// Everything `gedcheck export` writes.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SiteData {
    pub site: SiteInfo,
    pub people: Vec<PersonPage>,
    pub living: Vec<LivingPage>,
    pub people_index: PeopleIndex,
    pub sources: Vec<SourcePage>,
    pub source_index: SourceIndex,
    pub places: PlacesPage,
    /// `people/places.json`.
    pub map: MapData,
    /// `people/land.json`, when the family has land on the map.
    pub land: Option<LandData>,
    pub home: HomeData,
    pub households: Vec<HouseholdPage>,
    /// The Stories page: every household page, those with a written story first.
    pub stories: Vec<StoryEntry>,
    /// The Open questions page, by name.
    pub open_questions: Vec<OpenEntry>,
    /// `search.json`: every person, place and page, for the search box and results page.
    pub search: Vec<search::SearchEntry>,
    /// `people/people.json`: everyone, for the family chart, fan chart and relationship finder.
    pub people_data: Vec<search::Entry>,
    /// `people/searches.html`, when the family keeps `research/searches.md`.
    pub searches: Option<search::SearchesPage>,
    /// `lifelines.html` and the posters: the root's ancestors on a time axis.
    pub lifelines: lifelines::Lifelines,
}
