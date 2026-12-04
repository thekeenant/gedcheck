//! The homepage, the region pages, the family line pages and the latest finds, as data.

use serde::Serialize;
use ts_rs::TS;

use super::{Label, PersonLink};

/// A find as a picture card, on the homepage and on `people/finds.html`. Paths are from the
/// site root; the renderer adds the way back from the page.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct FindCard {
    /// The find's own page (`people/find-….html`), or where it is about when it has no records.
    pub href: String,
    /// The picture's web copy, when the find has one.
    pub picture: Option<String>,
    /// "14 June 2025".
    pub date: String,
    pub headline: String,
    /// The find is about someone no record joins to the family.
    pub unlinked: bool,
    pub text: String,
}

/// What a find is about: a person, or a page of the site.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum FindAbout {
    Person { link: PersonLink },
    Page { href: String, text: String },
}

/// The picture on a find's page, opening its record.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct FindPicture {
    /// From `people/`: the source's page, or the full-size image.
    pub href: String,
    /// The web copy, from the site root.
    pub src: String,
    pub title: String,
}

/// A source in a list: its page beside the person pages, and its title.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct SourceLink {
    pub file: String,
    pub title: String,
}

/// A find's own page: the card's text, its picture, whom it is about and its records.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct FindPage {
    /// The file under `people/`.
    pub file: String,
    pub headline: String,
    pub unlinked: bool,
    pub date: String,
    pub picture: Option<FindPicture>,
    pub text: String,
    pub about: FindAbout,
    pub records: Vec<SourceLink>,
}

/// One great-grandparent's paternal line as a homepage card.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LineCard {
    /// The line's page under `people/`.
    pub file: String,
    /// A portrait from the line, from the site root.
    pub picture: Option<String>,
    /// The surname the line is named for.
    pub surname: String,
    /// Every surname along the line, joined.
    pub surnames: String,
    pub generations: u32,
    /// The earliest father: name and years.
    pub back_to: String,
    /// "3 of 5 links proven.", or that the line is from compiled trees.
    pub proof: String,
    /// The label of each link, earliest first.
    pub links: Vec<Label>,
}

/// One man on a line's page, earliest first.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LineStep {
    pub person: PersonLink,
    /// Where he was born or baptised, as written.
    pub place: String,
    /// The label of his link to his son, the next generation down; none for the last.
    pub father_of: Option<Label>,
}

/// A family line's own page: father to father, from the earliest down.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LinePage {
    pub file: String,
    pub title: String,
    /// The most recent person on the line.
    pub youngest: PersonLink,
    pub surnames: String,
    pub steps: Vec<LineStep>,
}

/// A person with a full story, as a homepage card.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct StoryCard {
    /// The person's page under `people/`.
    pub file: String,
    pub picture: Option<String>,
    pub name: String,
    pub years: String,
    /// The story's opening as plain text.
    pub opening: String,
}

/// An ancestor on a region's lines born outside it who died in it.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ImmigrantRow {
    /// The lines the person is on, joined.
    pub lines: String,
    pub person: PersonLink,
    pub born: String,
    pub born_at: String,
    pub died: String,
    pub died_at: String,
    pub label: Label,
}

/// A section the build fills in a hand-written page, marked there with
/// `<!-- generated:NAME -->` and `<!-- /generated:NAME -->`.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum Generated {
    /// The newest finds, with a link to them all.
    Finds {
        cards: Vec<FindCard>,
    },
    Lines {
        cards: Vec<LineCard>,
    },
    Stories {
        cards: Vec<StoryCard>,
    },
    /// Table rows: the region page holds the table around them.
    Immigrants {
        rows: Vec<ImmigrantRow>,
    },
}

/// A piece of a hand-written page: its own HTML, kept as written (with the shared header), or
/// a section the build fills.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[ts(export)]
pub enum PagePart {
    Html { html: String },
    Generated { section: Generated },
}

/// A hand-written page with its generated sections: the homepage and the region pages.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct FilledPage {
    /// From the site root, e.g. `index.html`.
    pub path: String,
    pub parts: Vec<PagePart>,
}

/// The homepage, the region pages, the line pages and the finds.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct HomeData {
    pub filled: Vec<FilledPage>,
    pub lines: Vec<LinePage>,
    /// Every find, newest first, for `people/finds.html`.
    pub finds: Vec<FindCard>,
    pub find_pages: Vec<FindPage>,
}
