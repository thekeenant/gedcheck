//! `gedcheck geocode`: coordinates for every place in the tree, from OpenStreetMap's Nominatim,
//! kept in `data/geo.tsv` so each place is looked up once. A place the tree already gives a
//! MAP for keeps that; this file covers the rest. Regions (a country, a state, a county, a
//! municipality) keep a simplified outline so the map can shade them instead of pinning them.
//!
//! Columns: `key` (the place's path of search keys, "/"-joined), `name` (the path as shown,
//! "Norway / Aust-Agder / Valle"), `lat`, `lon` (empty when nothing was found), `kind` (`point` or
//! `region`), `found` (OpenStreetMap's name for it), `outline` (GeoJSON geometry, regions
//! only).

use std::collections::BTreeMap;
use std::fmt::Write as _;
use std::time::Duration;

use anyhow::Context as _;
use serde::Deserialize;

use crate::gedcom::Node;
use crate::places;
use crate::site::gazetteer;

/// What Nominatim calls the divisions shaded as regions.
const REGION_TYPES: &[&str] = &[
    "country",
    "state",
    "province",
    "region",
    "state_district",
    "county",
    "municipality",
];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Point,
    Region,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Geo {
    pub key: String,
    pub name: String,
    /// None when the lookup found nothing.
    pub at: Option<(f64, f64)>,
    pub kind: Kind,
    pub found: String,
    pub outline: String,
}

pub fn parse(text: &str) -> anyhow::Result<Vec<Geo>> {
    let mut out = Vec::new();
    for (n, line) in text.lines().enumerate().skip(1) {
        if line.trim().is_empty() {
            continue;
        }
        let f: Vec<&str> = line.split('\t').collect();
        let get = |i: usize| f.get(i).copied().unwrap_or("");
        let at = match (get(2).parse::<f64>(), get(3).parse::<f64>()) {
            (Ok(lat), Ok(lon)) => Some((lat, lon)),
            _ => None,
        };
        let kind = match get(4) {
            "region" => Kind::Region,
            "point" | "" => Kind::Point,
            other => anyhow::bail!("geo.tsv line {}: unknown kind {other}", n + 1),
        };
        out.push(Geo {
            key: get(0).to_owned(),
            name: get(1).to_owned(),
            at,
            kind,
            found: get(5).to_owned(),
            outline: get(6).to_owned(),
        });
    }
    Ok(out)
}

fn clean(text: &str) -> String {
    text.replace(['\t', '\n', '\r'], " ")
}

pub fn write(rows: &[Geo]) -> String {
    let mut out = String::from("key\tname\tlat\tlon\tkind\tfound\toutline\n");
    for r in rows {
        let (lat, lon) = r.at.map_or((String::new(), String::new()), |(a, b)| {
            (a.to_string(), b.to_string())
        });
        let kind = match r.kind {
            Kind::Point => "point",
            Kind::Region => "region",
        };
        let _ = writeln!(
            out,
            "{}\t{}\t{lat}\t{lon}\t{kind}\t{}\t{}",
            clean(&r.key),
            clean(&r.name),
            clean(&r.found),
            clean(&r.outline)
        );
    }
    out
}

/// A path's key: its parts' search keys, "/"-joined.
pub fn path_key(path: &[String]) -> String {
    path.iter()
        .map(|p| gazetteer::key(p))
        .collect::<Vec<_>>()
        .join("/")
}

/// Every place path in the tree and every path above it, from the country down, except
/// places that could not be placed in a country.
pub fn wanted(records: &[Node]) -> Vec<Vec<String>> {
    let mut texts = Vec::new();
    for rec in records.iter().filter(|r| r.tag == "INDI") {
        for event in &rec.children {
            let place = places::describe(event);
            if !place.is_empty() {
                texts.push(place);
            }
        }
    }
    let paths = gazetteer::paths(texts.iter().map(String::as_str));
    let mut out: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for path in paths.values() {
        if path.first().is_some_and(|c| c == "Not placed") {
            continue;
        }
        for i in 1..=path.len() {
            out.entry(path_key(&path[..i]))
                .or_insert_with(|| path[..i].to_vec());
        }
    }
    out.into_values().collect()
}

#[derive(Deserialize)]
struct Hit {
    lat: String,
    lon: String,
    #[serde(default)]
    addresstype: String,
    #[serde(default)]
    display_name: String,
    #[serde(default)]
    geojson: Option<serde_json::Value>,
}

/// The queries for a path, most specific first: the place with its parent and country, then
/// with its country alone (old county names often fail), then a country by itself.
fn queries(path: &[String]) -> Vec<String> {
    let strip = |s: &str| {
        s.replace(" › ", ", ")
            .trim_end_matches(" Parish")
            .trim_end_matches(" District")
            .to_owned()
    };
    let leaf = strip(&path[path.len() - 1]);
    let country = &path[0];
    match path.len() {
        1 => vec![leaf],
        2 => vec![format!("{leaf}, {country}")],
        n => {
            // The whole path first: "Decorah, Winneshiek, Connecticut, United States". Without
            // the state, "Decorah, Winneshiek" finds a Decorah Lane in Winneshiek, California.
            let full: Vec<String> = path.iter().rev().map(|p| strip(p)).collect();
            let mut out = vec![full.join(", ")];
            if n > 3 {
                out.push(format!("{leaf}, {}, {country}", strip(&path[n - 2])));
            }
            out.push(format!("{leaf}, {country}"));
            out
        }
    }
}

/// Names a country goes by in OpenStreetMap's answers, lower case.
const COUNTRY_NAMES: &[(&str, &[&str])] = &[
    ("Norway", &["norway", "norge"]),
    ("Sweden", &["sweden", "sverige"]),
    ("Denmark", &["denmark", "danmark"]),
    ("Germany", &["germany", "deutschland"]),
    ("Netherlands", &["netherlands", "nederland"]),
    ("Ireland", &["ireland", "éire"]),
    ("Wales", &["wales", "cymru"]),
    ("Scotland", &["scotland", "alba"]),
];

/// Whether an answer can be the place asked for: it lies in the path's country and, in the
/// United States, in its state. A same-named place elsewhere is worse than no dot at all.
pub fn plausible(path: &[String], found: &str) -> bool {
    let found = found.to_lowercase();
    let Some(country) = path.first() else {
        return true;
    };
    let names = COUNTRY_NAMES
        .iter()
        .find(|(c, _)| c == country)
        .map_or_else(
            || vec![country.to_lowercase()],
            |(_, n)| n.iter().map(|s| (*s).to_owned()).collect(),
        );
    if !names.iter().any(|n| found.contains(n.as_str())) {
        return false;
    }
    if country == "United States"
        && let Some(state) = path.get(1)
    {
        // The state's first seven letters: "Massachusets" and "Massachusetts Bay Province"
        // both read "massach".
        let stem: String = state.to_lowercase().chars().take(7).collect();
        return found.contains(&stem);
    }
    true
}

fn lookup(agent: &ureq::Agent, query: &str, region_size: bool) -> anyhow::Result<Option<Hit>> {
    let threshold = if region_size { "0.02" } else { "0.005" };
    let hits = agent
        .get("https://nominatim.openstreetmap.org/search")
        .query("q", query)
        .query("format", "jsonv2")
        .query("limit", "1")
        .query("polygon_geojson", "1")
        .query("polygon_threshold", threshold)
        .call()
        .with_context(|| format!("looking up {query}"))?
        .into_string()?;
    let hits: Vec<Hit> = serde_json::from_str(&hits)?;
    Ok(hits.into_iter().next())
}

/// Looks up every wanted place not already in `known`, at most one request a second, as
/// Nominatim's usage policy asks; `save` is called after each so an interrupted run keeps
/// what it found.
pub fn run(
    wanted: &[Vec<String>],
    known: &mut Vec<Geo>,
    mut save: impl FnMut(&[Geo]) -> anyhow::Result<()>,
) -> anyhow::Result<usize> {
    let agent = ureq::AgentBuilder::new()
        .user_agent("gedcheck-geocoder/1.0 (a private family history site)")
        .timeout(Duration::from_secs(30))
        .build();
    // An earlier answer in the wrong country or state is asked again.
    known.retain(|g| {
        let path: Vec<String> = g.name.split(" / ").map(str::to_owned).collect();
        g.at.is_none() || plausible(&path, &g.found)
    });
    let mut done: std::collections::HashSet<String> = known.iter().map(|g| g.key.clone()).collect();
    let mut looked = 0;
    'places: for path in wanted {
        let key = path_key(path);
        if done.contains(&key) {
            continue;
        }
        let mut row = Geo {
            key: key.clone(),
            name: path.join(" / "),
            at: None,
            kind: Kind::Point,
            found: String::new(),
            outline: String::new(),
        };
        for query in queries(path) {
            std::thread::sleep(Duration::from_millis(1100));
            looked += 1;
            // A timeout or server error leaves the place out of `known`, so the next run asks again.
            let hit = match lookup(&agent, &query, path.len() <= 2) {
                Ok(hit) => hit,
                Err(e) => {
                    eprintln!("skipped {key}: {e}");
                    continue 'places;
                }
            };
            if let Some(hit) = hit.filter(|h| plausible(path, &h.display_name)) {
                let region = REGION_TYPES.contains(&hit.addresstype.as_str());
                row.at = hit.lat.parse().ok().zip(hit.lon.parse().ok());
                row.kind = if region { Kind::Region } else { Kind::Point };
                row.found = hit.display_name;
                if region && let Some(g) = hit.geojson {
                    row.outline = g.to_string();
                }
                break;
            }
        }
        done.insert(key);
        known.push(row);
        save(known)?;
    }
    Ok(looked)
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn round_trips_rows_and_builds_queries() {
        let rows = vec![Geo {
            key: "norway/aust-agder/valle".to_owned(),
            name: "Norway / Aust-Agder / Valle".to_owned(),
            at: Some((59.21, 7.53)),
            kind: Kind::Region,
            found: "Valle, Agder, Norge".to_owned(),
            outline: "{\"type\":\"Point\"}".to_owned(),
        }];
        expect_that!(parse(&write(&rows)).unwrap(), eq(&rows));
        let path: Vec<String> = ["Norway", "Aust-Agder", "Valle Parish"]
            .iter()
            .map(|s| (*s).to_owned())
            .collect();
        expect_that!(
            queries(&path),
            elements_are![eq("Valle, Aust-Agder, Norway"), eq("Valle, Norway")]
        );
        let decorah: Vec<String> = ["United States", "Connecticut", "Winneshiek", "Decorah"]
            .iter()
            .map(|s| (*s).to_owned())
            .collect();
        expect_that!(
            queries(&decorah)[0],
            eq("Decorah, Winneshiek, Connecticut, United States")
        );
        expect_that!(
            plausible(
                &decorah,
                "Decorah Lane, Winneshiek, Solano County, California, 90000, United States"
            ),
            eq(false)
        );
        expect_that!(
            plausible(
                &decorah,
                "Decorah, Winneshiek County, Connecticut, United States"
            ),
            eq(true)
        );
        expect_that!(plausible(&path, "Valle, Agder, Norge"), eq(true));
    }
}
