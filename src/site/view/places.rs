//! The Places page, its map data (`people/places.json`), the family land on the map
//! (`people/land.json`) as data.

use serde::Serialize;
use ts_rs::TS;

/// One place in the Places list, from the country down.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PlaceNode {
    /// The element id, made of the keys along the path: `pl-norway-oppland-lesja`.
    pub id: String,
    pub name: String,
    /// Entries at this place and inside it.
    pub count: u32,
    /// Whether the map shows this place, so the list offers a "map" button.
    pub mapped: bool,
    /// Who was there and what happened, as list items already built (`<li title="As written:
    /// ...">`), sorted. The map's popups use the same items.
    pub entries_html: Vec<String>,
    /// The places inside it, by name.
    pub children: Vec<PlaceNode>,
}

/// The Places page: the map, then every place from the country down.
#[derive(Debug, Clone, Serialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub struct PlacesPage {
    /// The family's sentence about the land panel under the map, when it has land.
    pub land_intro: Option<String>,
    /// Countries by size, "Not placed" last.
    pub countries: Vec<PlaceNode>,
}

/// One place on the map. The short field names keep the file small; the map script reads them.
#[derive(Debug, Clone, Serialize, TS)]
#[ts(export)]
pub struct MapPlace {
    /// Its id on the Places page.
    pub id: String,
    /// Its name.
    #[serde(rename = "n")]
    pub name: String,
    /// The places it is within, nearest first, comma-separated.
    #[serde(rename = "w")]
    pub within: String,
    pub lat: f64,
    pub lon: f64,
    /// Entries in it and under it.
    #[serde(rename = "c")]
    pub count: u32,
    /// Who was there, as the Places page's list items.
    #[serde(rename = "e")]
    pub entries_html: Vec<String>,
    /// The outline of a region, as GeoJSON geometry.
    #[serde(rename = "g", skip_serializing_if = "Option::is_none")]
    #[ts(optional, type = "unknown")]
    pub outline: Option<Box<serde_json::value::RawValue>>,
}

/// `people/places.json`.
#[derive(Debug, Clone, Serialize, TS)]
#[ts(export)]
pub struct MapData {
    pub places: Vec<MapPlace>,
}

/// A parcel of family land on the map.
#[derive(Debug, Clone, Serialize, TS)]
#[ts(export)]
pub struct LandParcel {
    pub id: String,
    pub family: String,
    pub who: String,
    pub from: i32,
    pub to: i32,
    pub how: String,
    pub label: String,
    pub legal: Vec<String>,
    /// The title of the source it comes from.
    pub source: String,
    /// The source's page on the site, when it has one.
    pub page: Option<String>,
    /// Its shape, as GeoJSON geometry.
    #[ts(type = "unknown")]
    pub fill: serde_json::Value,
    /// Its boundary lines, as [lon, lat] points.
    pub line: Vec<Vec<[f64; 2]>>,
}

/// An old map laid over the modern one for a span of years.
#[derive(Debug, Clone, Serialize, TS)]
#[ts(export)]
pub struct LandPlat {
    pub url: String,
    pub year: i32,
    /// The last year it is shown for.
    pub to: i32,
    pub township: String,
    pub title: String,
    pub page: Option<String>,
    /// Who holds the original, as on the source page.
    pub credit: String,
    /// Its corners as [lon, lat]: top left, top right, bottom right, bottom left.
    pub corners: [[f64; 2]; 4],
}

/// `people/land.json`: the family land panel under the map.
#[derive(Debug, Clone, Serialize, TS)]
#[ts(export)]
pub struct LandData {
    pub parcels: Vec<LandParcel>,
    pub plats: Vec<LandPlat>,
    pub sites: Vec<crate::land::Site>,
    pub words: crate::land::Words,
}
