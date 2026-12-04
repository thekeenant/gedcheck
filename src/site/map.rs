//! The map on the Places page (`people/places.json`): every place in the Places tree that has
//! coordinates, from the tree's own MAP or from `data/geo.tsv`, with its outline when it is a
//! region.
//!
//! `places.json`: `{"places":[{"id" its id on the Places page,"n" name,"w" the places it is
//! within,"lat","lon","c" events in and under it,"e" [list items of who was there],"g" GeoJSON
//! outline for a region}]}`

use serde_json::value::RawValue;
use std::collections::{BTreeMap, BTreeSet};

use super::gazetteer;
use super::indexes::slug;
use super::view::{MapData, MapPlace};
use crate::geocode::{Geo, Kind};

/// The map's coordinates for a place: the tree's own MAP, else the geocoded row.
fn located<'g>(
    node: &gazetteer::Node,
    geo: &BTreeMap<&str, &'g Geo>,
) -> Option<((f64, f64), Option<&'g Geo>)> {
    if let Some(at) = node.coordinates {
        return Some((at, None));
    }
    let row = geo.get(node.geo_key.as_str())?;
    // An answer from the wrong country or state is left off rather than drawn far away.
    let path: Vec<String> = row.name.split(" / ").map(str::to_owned).collect();
    if !crate::geocode::plausible(&path, &row.found) {
        return None;
    }
    Some((row.at?, Some(*row)))
}

/// One place on the map, and its outline when it is a region.
fn place(
    node: &gazetteer::Node,
    id: &str,
    within: &str,
    geo: &BTreeMap<&str, &Geo>,
) -> Option<MapPlace> {
    let ((lat, lon), row) = located(node, geo)?;
    let region = row.filter(|r| r.kind == Kind::Region && !r.outline.is_empty());
    let mut entries = node.entries.clone();
    entries.sort();
    Some(MapPlace {
        id: id.to_owned(),
        name: node.name.clone(),
        within: within.to_owned(),
        lat,
        lon,
        count: u32::try_from(node.count()).unwrap_or(u32::MAX),
        entries_html: entries,
        // The outline is GeoJSON geometry written by `gedcheck geocode` with serde_json; one
        // that does not parse is left off.
        outline: region.and_then(|r| RawValue::from_string(r.outline.clone()).ok()),
    })
}

fn walk_places(
    node: &gazetteer::Node,
    parent: &str,
    above: &[String],
    geo: &BTreeMap<&str, &Geo>,
    out: &mut (Vec<MapPlace>, BTreeSet<String>),
) {
    let id = slug(parent, &node.name);
    let within: Vec<&str> = above.iter().rev().map(String::as_str).collect();
    // "England" filed inside England is the country written twice, not a place of its own;
    // the geocoder would put it on some town of that name.
    let echo = above
        .last()
        .is_some_and(|a| gazetteer::key(a) == gazetteer::key(&node.name));
    if !echo && let Some(p) = place(node, &id, &within.join(", "), geo) {
        out.0.push(p);
        out.1.insert(id.clone());
    }
    let mut next = above.to_vec();
    next.push(node.name.clone());
    for child in node.children.values() {
        walk_places(child, &id, &next, geo, out);
    }
}

/// The map's places, and the ids of the places it shows.
pub fn build(top: &gazetteer::Node, geo: &[Geo]) -> (MapData, BTreeSet<String>) {
    let geo: BTreeMap<&str, &Geo> = geo.iter().map(|g| (g.key.as_str(), g)).collect();
    let mut out = (Vec::new(), BTreeSet::new());
    for country in top.children.values() {
        walk_places(country, "pl", &[], &geo, &mut out);
    }
    (MapData { places: out.0 }, out.1)
}
