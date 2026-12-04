//! The ancestor lifelines chart as data (`lifelines.html` and `lifelines-poster.svg`): every
//! ancestor of the root person with their years, places, parent links and family moments, and
//! the family's own history file of eras and events (`data/eras.json`, docs/FORMAT.md).
//! The site lays the chart out; nothing here decides where a bar goes.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use ts_rs::TS;

use super::Label;

/// The chart's data.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Lifelines {
    /// The year the site was built for: the top of the chart.
    pub year: i32,
    /// The root person's id; their ancestors follow it in `people`.
    pub root: String,
    /// The root and each of their ancestors, by id.
    pub people: Vec<LifePerson>,
    /// `data/eras.json`, when the family keeps one.
    pub history: Option<History>,
}

/// One ancestor, or the root.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LifePerson {
    /// The id without its `@` signs.
    pub id: String,
    pub name: String,
    /// "M" or "F" when known.
    pub sex: Option<String>,
    /// Their page from the site root, when they have one.
    pub page: Option<String>,
    /// Living: name and links only, no years or places (the root may show a birth year).
    pub living: bool,
    /// Generations back from the root: 0 for the root, 1 for parents.
    pub generation: u32,
    /// The lowest Ahnentafel number, in decimal (it can pass a JavaScript number's range).
    pub number: String,
    pub father: Option<ParentLink>,
    pub mother: Option<ParentLink>,
    pub born: Option<LifeEvent>,
    pub died: Option<LifeEvent>,
    /// The first occupation the tree gives.
    pub occupation: Option<String>,
    /// The portrait from their page, and how to crop it.
    pub portrait: Option<LifePortrait>,
    /// Voyages, military service and land, in date order.
    pub moments: Vec<Moment>,
    /// Where the records place them in a given year (residences and censuses), for the local
    /// events that reached them.
    pub homes: Vec<Home>,
    /// The fewest links on any path to the root whose label a preset leaves out.
    pub outside: Outside,
}

/// For each preset of the evidence filter, the fewest parent links between the root and this
/// person whose label the preset leaves out, over every path (a person reached twice counts
/// their cheapest path). "Everything" leaves nothing out, so it is always zero.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Outside {
    /// Only proven links are in.
    pub records: u32,
    /// Proven and supported links are in.
    pub supported: u32,
    /// Proven, supported and traditional links are in.
    pub tradition: u32,
}

/// A link to a parent and the label on it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct ParentLink {
    pub id: String,
    pub label: Label,
}

/// A birth or death: its years, and its place with the place's country and region.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LifeEvent {
    /// The earliest and latest year the date allows; equal when the year is known.
    pub low: i32,
    pub high: i32,
    pub place: Option<Place>,
}

/// A place as written, with the top two parts of its path in the gazetteer.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Place {
    pub text: String,
    pub country: String,
    pub region: Option<String>,
}

/// What kind of family moment.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum MomentKind {
    /// `EMIG` or `IMMI`.
    Voyage,
    /// `EVEN` with `TYPE Military service`.
    Military,
    /// `PROP`: land or a farm.
    Land,
}

/// A dated event in one ancestor's life that the chart marks on their bar.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Moment {
    pub kind: MomentKind,
    /// The year the record gives: for "BEF 1786" or "AFT 1786", 1786.
    pub year: i32,
    /// The record dates it only before or after `year`.
    pub bound: Option<Bound>,
    /// "Emigrated", "Arrived", "Military service", "Land".
    pub title: String,
    /// What the record says it was, for land and service: "160 acres", "Farm bought from ...".
    pub what: Option<String>,
    pub note: Option<String>,
    pub place: Option<Place>,
    /// The first source's page from the site root, when it has one.
    pub source: Option<String>,
    /// Every source the event cites, as `@SR1@`.
    pub cites: Vec<String>,
    /// Pictures of the ship, from the cited sources' images under `records/ships/`.
    pub pictures: Vec<Picture>,
}

/// A date that only bounds a moment: before or after its year.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Bound {
    Before,
    After,
}

/// A picture beside a bar: a ship, or an era's or event's image.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[ts(export)]
pub struct Picture {
    /// From the site root.
    pub file: String,
    /// Who made it and its licence, as shown.
    pub credit: String,
    /// Where it was found.
    pub link: String,
    /// What it shows.
    #[serde(default)]
    pub title: String,
}

/// `data/eras.json`: the history the chart draws behind the lives (docs/FORMAT.md).
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[ts(export)]
pub struct History {
    /// Bands across the chart. Each is drawn only where an ancestor lived in one of its places
    /// while it lasted.
    #[serde(default)]
    pub eras: Vec<Era>,
    /// Dated events, marked beside the bars of ancestors alive in their places then.
    #[serde(default)]
    pub events: Vec<Era>,
    /// Moments in one ancestor's life that the tree has no event for, with their source.
    #[serde(default)]
    pub family: Vec<FamilyMoment>,
    /// Other pictures of the ships in the voyages, for choosing between; the chart shows the
    /// ones in the records index.
    #[serde(default)]
    pub ships: Vec<ShipChoice>,
    /// The poster files to make; none given, a People poster 60 cm wide and a Full one 120 cm.
    #[serde(default)]
    pub posters: Vec<Poster>,
}

/// One poster file: `lifelines-poster-<level>-<width>cm.svg`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[ts(export)]
pub struct Poster {
    pub level: Detail,
    /// The printed width; text is sized to it, at least 9 pt for names and 6 pt for details.
    pub width_cm: u32,
}

/// How much the chart shows: each level adds to the one before.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum Detail {
    /// Era bands, family-line labels and the voyages.
    Overview,
    /// Every name and its years, portraits and ship pictures.
    People,
    /// Places, occupations, notes and every event.
    Full,
}

/// An era or an event. An event usually has `to` equal to `from`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[ts(export)]
pub struct Era {
    pub from: i32,
    pub to: i32,
    pub title: String,
    /// A word or two for the timeline of eras, when the title is too long for it.
    #[serde(default)]
    pub short: String,
    #[serde(default)]
    pub note: String,
    /// Countries, regions or places it touched, matched against the ancestors' places. Empty:
    /// everywhere.
    #[serde(default)]
    pub places: Vec<String>,
    pub image: Option<Picture>,
    /// Other images to choose from.
    #[serde(default)]
    pub candidates: Vec<Picture>,
    /// Where the facts come from.
    #[serde(default)]
    pub sources: Vec<String>,
}

/// A place a person lived in a given year.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Home {
    pub year: i32,
    pub place: Place,
}

/// A moment for one ancestor from the research, with its image.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[ts(export)]
pub struct FamilyMoment {
    /// The person's id, with or without `@` signs.
    pub person: String,
    pub year: i32,
    pub title: String,
    #[serde(default)]
    pub note: String,
    pub image: Option<Picture>,
    #[serde(default)]
    pub candidates: Vec<Picture>,
    /// The record or research file that supports it.
    pub source: String,
}

/// A voyage's ship and other pictures of it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
#[ts(export)]
pub struct ShipChoice {
    /// The voyage's source, as `@SR1@`.
    pub source: String,
    pub ship: String,
    /// Why this is the same ship: builder, launch, owner against the voyage year.
    #[serde(default)]
    pub evidence: String,
    #[serde(default)]
    pub candidates: Vec<Picture>,
}

/// A person's picture on the chart: the file, its size and the head-and-shoulders crop.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct LifePortrait {
    /// From the site root.
    pub file: String,
    pub kind: PictureKind,
    /// The image's size in pixels, for placing the crop.
    pub width: u32,
    pub height: u32,
    /// The part to show, in thousandths of the image's width and height; none, the top of the
    /// picture.
    pub crop: Option<Crop>,
}

/// What a picture of a person shows.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum PictureKind {
    /// A head or head and shoulders.
    Face,
    /// A full figure.
    Person,
    /// Several people: shown only with a crop to the person's face.
    Group,
    /// A headstone, a house: not shown as the person's portrait.
    Object,
}

/// A crop box in thousandths of the image's width (`x`, `w`) and height (`y`, `h`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct Crop {
    pub x: u16,
    pub y: u16,
    pub w: u16,
    pub h: u16,
}

/// One entry of `data/portraits.json`, by the image's path in the records index: what it shows
/// and the box around the person's head and shoulders, as fractions of the image (0 to 1).
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PortraitNote {
    pub kind: PictureKind,
    /// `[x, y, width, height]`.
    #[serde(default)]
    pub crop: Option<[f64; 4]>,
    /// For a photograph of several ancestors, each one's box by their id (`@I1@`).
    #[serde(default)]
    pub people: BTreeMap<String, [f64; 4]>,
}

/// A photograph's size and its note, as the export reads them.
#[derive(Debug, Clone, PartialEq)]
pub struct PhotoInfo {
    pub width: u32,
    pub height: u32,
    pub note: Option<PortraitNote>,
}
