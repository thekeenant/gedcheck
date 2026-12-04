//! Places as a hierarchy: country, then state or county, then parish or town, then farm. The
//! tree writes one place many ways ("Valle", "Valle, Norway", "Valle, Setesdal, Aust-Agder, Norway";
//! "MN", "Minnesota"), so each is read into a path from the country down, with spellings of a
//! country or state reduced to one name and a place with no country filed under the fullest
//! path seen for it elsewhere.

use std::collections::BTreeMap;

/// Spellings of a country, lower case, and the name shown.
const COUNTRIES: &[(&str, &str)] = &[
    ("england", "England"),
    ("eng.", "England"),
    ("eng", "England"),
    ("rngland", "England"),
    ("scotland", "Scotland"),
    ("wales", "Wales"),
    ("ireland", "Ireland"),
    ("norway", "Norway"),
    ("norge", "Norway"),
    ("sweden", "Sweden"),
    ("sverige", "Sweden"),
    ("denmark", "Denmark"),
    ("germany", "Germany"),
    ("france", "France"),
    ("netherlands", "Netherlands"),
    ("canada", "Canada"),
    ("usa", "United States"),
    ("us", "United States"),
    ("u.s.a.", "United States"),
    ("united states", "United States"),
    ("united states of america", "United States"),
    ("america", "United States"),
    ("colonial america", "United States"),
    ("british colonial america", "United States"),
];

/// Parts that only say which kingdom a country belonged to; dropped after the country.
const KINGDOMS: &[&str] = &["united kingdom", "uk", "great britain"];

/// US states and colonies, with their abbreviations and colonial names.
const STATES: &[(&str, &str)] = &[
    ("minnesota", "Minnesota"),
    ("mn", "Minnesota"),
    ("massachusetts", "Massachusetts"),
    ("ma", "Massachusetts"),
    ("mass.", "Massachusetts"),
    ("massachusetts bay colony", "Massachusetts"),
    ("province of massachusetts bay", "Massachusetts"),
    ("province of massachusetts", "Massachusetts"),
    ("plymouth colony", "Massachusetts"),
    ("connecticut", "Connecticut"),
    ("ct", "Connecticut"),
    ("connecticut colony", "Connecticut"),
    ("colony of connecticut", "Connecticut"),
    ("new hampshire", "New Hampshire"),
    ("nh", "New Hampshire"),
    ("vermont", "Vermont"),
    ("vt", "Vermont"),
    ("maine", "Maine"),
    ("rhode island", "Rhode Island"),
    ("new york", "New York"),
    ("ny", "New York"),
    ("wisconsin", "Wisconsin"),
    ("wi", "Wisconsin"),
    ("iowa", "Iowa"),
    ("ia", "Iowa"),
    ("illinois", "Illinois"),
    ("il", "Illinois"),
    ("north dakota", "North Dakota"),
    ("nd", "North Dakota"),
    ("south dakota", "South Dakota"),
    ("virginia", "Virginia"),
    ("california", "California"),
    ("alabama", "Alabama"),
    ("florida", "Florida"),
];

/// Norwegian counties (fylker), historic and current, by key; and the traditional districts
/// that sit inside one.
const FYLKER: &[&str] = &[
    "akershus",
    "akerrshus",
    "buskerud",
    "hedmark",
    "hordaland",
    "oppland",
    "christians",
    "ostfold",
    "rogaland",
    "sogn og fjordane",
    "sogn og fjodane",
    "sor trondelag",
    "nord trondelag",
    "telemark",
    "troms",
    "vestfold",
    "more og romsdal",
    "nordland",
    "finnmark",
    "aust agder",
    "vest agder",
    "oslo",
    "innlandet",
    "viken",
    "vestland",
];
const DISTRICTS: &[(&str, &str)] = &[
    ("valdres", "Oppland"),
    ("gudbrandsdal", "Oppland"),
    ("hallingdal", "Buskerud"),
    ("setesdal", "Aust-Agder"),
];

/// A Norwegian path put in order: the county the place text names nearest the farm directly
/// under Norway, a district such as Setesdal under its county, other counties dropped.
fn norwegian_order(path: Vec<String>) -> Vec<String> {
    if path.first().map(String::as_str) != Some("Norway") {
        return path;
    }
    let mut rest: Vec<String> = path[1..].to_vec();
    // The smallest part is the place itself, so a farm that shares a county's name
    // ("Nordland, Valle, Setesdal, Aust-Agder") is not taken for that county.
    let own = (rest.len() > 1).then(|| rest.pop()).flatten();
    // The county nearest the farm is the last one in a top-down path.
    let county = rest
        .iter()
        .rposition(|p| FYLKER.contains(&key(p).as_str()))
        .map(|i| rest.remove(i));
    rest.retain(|p| !FYLKER.contains(&key(p).as_str()));
    rest.extend(own);
    let district = rest
        .iter()
        .position(|p| DISTRICTS.iter().any(|(d, _)| key(p) == *d))
        .map(|i| rest.remove(i));
    let county = county.or_else(|| {
        let d = district.as_ref()?;
        DISTRICTS
            .iter()
            .find(|(k, _)| key(d) == *k)
            .map(|(_, c)| (*c).to_owned())
    });
    let mut out = vec!["Norway".to_owned()];
    out.extend(county);
    out.extend(district);
    out.extend(rest);
    out
}

/// A key that files spellings together: lower case, Norwegian letters folded, "Co." as
/// "County", no punctuation or doubled spaces.
pub fn key(text: &str) -> String {
    let lower = text
        .to_lowercase()
        .replace(['ø', 'ö'], "o")
        .replace(['æ', 'ä'], "a")
        .replace('å', "a");
    let mut words: Vec<&str> = lower
        .split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
        .collect();
    // "Clark County" and "Clark Co.", "Valle Parish" and "Valle", "Setesdal region" and "Setesdal".
    while words.len() > 1 && words.last().is_some_and(|w| DIVISIONS.contains(w)) {
        words.pop();
    }
    words.join(" ")
}

/// Words naming the kind of division after a place's name, ignored when filing spellings.
const DIVISIONS: &[&str] = &[
    "county",
    "co",
    "parish",
    "district",
    "region",
    "provsti",
    "prestegjeld",
    "sogn",
    "fylke",
    "amt",
    "kommune",
    "herred",
    "township",
    "twp",
];

/// The parts of a place as written, from the smallest out, without words that are not part of
/// the place ("of", "Abt. 1477", "Probably").
fn parts(place: &str) -> Vec<String> {
    // "Arendal.Aust-Agder.Norway" uses full stops for commas; "St. Ansgar" does not.
    let text = if !place.contains(',') && place.contains('.') && !place.contains(". ") {
        place.replace('.', ",")
    } else {
        place.to_owned()
    };
    text.split(',')
        .map(|p| {
            let mut p = p.trim();
            for prefix in ["of ", "Of ", "Probably ", "probably "] {
                p = p.strip_prefix(prefix).unwrap_or(p);
            }
            if let Some(rest) = p.strip_prefix("Abt. ")
                && let Some((year, after)) = rest.split_once(' ')
                && year.chars().all(|c| c.is_ascii_digit())
            {
                p = after;
            }
            p.trim().to_owned()
        })
        .filter(|p| !p.is_empty() && !matches!(p.to_lowercase().as_str(), "of" | "probably"))
        .collect()
}

fn lookup(table: &[(&str, &'static str)], part: &str) -> Option<&'static str> {
    let lower = part.to_lowercase();
    table.iter().find(|(k, _)| *k == lower).map(|(_, v)| *v)
}

/// The path of a place from its country down, when its own text names the country or a US
/// state; `None` when it does not.
fn explicit_path(place: &str) -> Option<Vec<String>> {
    let mut parts = parts(place);
    while parts
        .last()
        .is_some_and(|p| KINGDOMS.contains(&p.to_lowercase().as_str()))
    {
        parts.pop();
    }
    let last = parts.last()?;
    let mut path = Vec::new();
    if let Some(country) = lookup(COUNTRIES, last) {
        parts.pop();
        path.push(country.to_owned());
        if country == "United States"
            && let Some(state) = parts.last().and_then(|p| lookup(STATES, p))
        {
            parts.pop();
            path.push(state.to_owned());
        }
    } else {
        let state = lookup(STATES, last)?;
        parts.pop();
        path.push("United States".to_owned());
        path.push(state.to_owned());
    }
    // A state named again inside ("Dracut, Middlesex, Massachusetts, Colonial America").
    if path.len() == 1
        && path[0] == "United States"
        && let Some(state) = parts.last().and_then(|p| lookup(STATES, p))
    {
        parts.pop();
        path.push(state.to_owned());
    }
    path.extend(parts.into_iter().rev());
    Some(norwegian_order(path))
}

/// Every place's path from the country down. A place without a country takes the path of the
/// fullest placed name it shares its first part with ("Valle" under "Norway › Aust-Agder ›
/// Setesdal › Valle"); otherwise it goes under "Not placed".
pub fn paths<'a>(places: impl IntoIterator<Item = &'a str>) -> BTreeMap<String, Vec<String>> {
    let places: Vec<&str> = places.into_iter().collect();
    let mut known: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for place in &places {
        if let Some(path) = explicit_path(place) {
            // The path down to each named part, so "Valle" finds "Norway › Aust-Agder › Valle".
            for i in 1..path.len() {
                let k = key(&path[i]);
                let candidate = path[..=i].to_vec();
                let longer = known.get(&k).is_none_or(|old| candidate.len() > old.len());
                if longer {
                    known.insert(k, candidate);
                }
            }
        }
    }
    let mut out: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for place in places {
        let path = norwegian_order(explicit_path(place).map_or_else(
            || placed_elsewhere(place, &known),
            |path| fuller(path, &known),
        ));
        out.insert(place.to_owned(), path);
    }
    // Every path's prefixes once, with their keys worked out ahead.
    let mut seen = std::collections::BTreeSet::new();
    let mut prefixes: Vec<(Vec<String>, Vec<String>)> = Vec::new();
    for p in out.values() {
        for i in 1..=p.len() {
            let keys: Vec<String> = p[..i].iter().map(|n| key(n)).collect();
            if seen.insert(keys.clone()) {
                prefixes.push((p[..i].to_vec(), keys));
            }
        }
    }
    for path in out.values_mut() {
        *path = settled(path, &prefixes);
    }
    out
}

/// One place written with fewer or reordered divisions above it ("Bygland, Aust-Agder,
/// Norway"; "Bygland, Aust-Agder, Setesdal region, Norway") files under the fullest path
/// that holds every division it names ("Norway › Aust-Agder › Setesdal › Bygland"). A place
/// of the same name elsewhere (Valle in Telemark) keeps its own path.
fn settled(path: &[String], prefixes: &[(Vec<String>, Vec<String>)]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for (i, name) in path.iter().enumerate() {
        out.push(name.clone());
        if i == 0 || out[0] == "Not placed" {
            continue;
        }
        let above: Vec<String> = out[..out.len() - 1].iter().map(|n| key(n)).collect();
        let here = key(name);
        let best = prefixes
            .iter()
            .filter(|(q, keys)| {
                q.len() > out.len()
                    && q.first() == out.first()
                    && keys.last() == Some(&here)
                    && above.iter().all(|a| keys[..keys.len() - 1].contains(a))
            })
            .max_by_key(|(q, _)| q.len());
        if let Some((q, _)) = best {
            out.clone_from(q);
        }
    }
    out
}

/// A short path ("Norway › Valle") grown to the fullest path seen for the same place in the
/// same country ("Norway › Aust-Agder › Setesdal › Valle").
fn fuller(path: Vec<String>, known: &BTreeMap<String, Vec<String>>) -> Vec<String> {
    for i in 1..path.len() {
        if let Some(base) = known.get(&key(&path[i]))
            && base.first() == path.first()
            && base.len() > i + 1
        {
            let mut grown = base.clone();
            grown.extend(path[i + 1..].iter().cloned());
            return grown;
        }
    }
    path
}

fn placed_elsewhere(place: &str, known: &BTreeMap<String, Vec<String>>) -> Vec<String> {
    let parts = parts(place);
    // From the largest part in: the first one placed elsewhere gives the path above it.
    for (i, part) in parts.iter().enumerate().rev() {
        if let Some(base) = known.get(&key(part)) {
            let mut path = base.clone();
            path.extend(parts[..i].iter().rev().cloned());
            return path;
        }
    }
    let shown = if parts.is_empty() {
        place.trim().to_owned()
    } else {
        parts.join(", ")
    };
    vec!["Not placed".to_owned(), shown]
}

/// One place in the hierarchy: its shown name, the places inside it, and the entries (people
/// and what happened there) recorded at exactly this place.
#[derive(Default)]
pub struct Node {
    pub name: String,
    /// Spellings seen, with how often, so the commonest is shown.
    spellings: BTreeMap<String, usize>,
    pub children: BTreeMap<String, Node>,
    pub entries: Vec<String>,
    pub coordinates: Option<(f64, f64)>,
    /// The place texts filed here, as written in the tree, so a map can link to this place.
    pub texts: std::collections::BTreeSet<String>,
    /// The keys along the path from the country, "/"-joined: the row in `data/geo.tsv`.
    pub geo_key: String,
}

impl Node {
    /// Files `entry` under `path`, creating places as needed.
    pub fn add(
        &mut self,
        path: &[String],
        text: &str,
        entry: String,
        coordinates: Option<(f64, f64)>,
    ) {
        let Some((first, rest)) = path.split_first() else {
            self.texts.insert(text.to_owned());
            self.entries.push(entry);
            self.coordinates = self.coordinates.or(coordinates);
            return;
        };
        let k = key(first);
        let geo_key = if self.geo_key.is_empty() {
            k.clone()
        } else {
            format!("{}/{k}", self.geo_key)
        };
        let child = self.children.entry(k).or_default();
        child.geo_key = geo_key;
        *child.spellings.entry(first.clone()).or_default() += 1;
        child.name = child
            .spellings
            .iter()
            .max_by_key(|(spelling, n)| (**n, std::cmp::Reverse((*spelling).clone())))
            .map(|(s, _)| s.clone())
            .unwrap_or_default();
        child.add(rest, text, entry, coordinates);
    }

    /// Folds each chain of places that holds one place and nothing else into one line
    /// ("Setesdal › Valle › Nordre Fjeld"), so a lone farm is not ten clicks deep. The node
    /// itself (a country) keeps its own line.
    pub fn flatten(&mut self) {
        for child in self.children.values_mut() {
            while child.entries.is_empty() && child.children.len() == 1 {
                let Some((_, only)) = child.children.pop_first() else {
                    break;
                };
                // "Rock Island › Rock Island": the same name twice says it once.
                if !child.name.ends_with(&only.name) {
                    child.name = format!("{} › {}", child.name, only.name);
                }
                child.children = only.children;
                child.entries = only.entries;
                child.coordinates = only.coordinates;
                child.texts = only.texts;
                child.geo_key = only.geo_key;
            }
            child.flatten();
        }
    }

    /// How many entries are at this place and inside it.
    pub fn count(&self) -> usize {
        self.entries.len() + self.children.values().map(Node::count).sum::<usize>()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn keeps_a_farm_named_like_a_county_under_its_parish() {
        let p = paths(["Nordland, Valle, Setesdal, Aust-Agder, Norway"]);
        expect_that!(
            p["Nordland, Valle, Setesdal, Aust-Agder, Norway"],
            elements_are![
                eq("Norway"),
                eq("Aust-Agder"),
                eq("Setesdal"),
                eq("Valle"),
                eq("Nordland")
            ]
        );
    }

    #[gtest]
    fn reads_places_into_paths_from_the_country_down() {
        let all = [
            "Valle, Setesdal, Aust-Agder, Norway",
            "Valle",
            "Neillsville, Clark County, Wisconsin",
            "St. Ansgar, Mitchell County, IA, USA",
            "Arendal.Aust-Agder.Norway",
            "Wiltshire, England, United Kingdom",
            "Abt. 1477 Oakham, Rutland, England",
            "Surveyor",
            "Bygland, Aust-Agder, Setesdal region, Norway",
            "Nordre Fjeld, Valle Parish, Setesdal District, Aust-Agder County, Norway",
            "Dracut, Middlesex, Massachusetts, Colonial America",
        ];
        let p = paths(all);
        expect_that!(
            p["Valle"],
            elements_are![eq("Norway"), eq("Aust-Agder"), eq("Setesdal"), eq("Valle")]
        );
        expect_that!(
            p["Neillsville, Clark County, Wisconsin"],
            elements_are![
                eq("United States"),
                eq("Wisconsin"),
                eq("Clark County"),
                eq("Neillsville")
            ]
        );
        expect_that!(
            p["St. Ansgar, Mitchell County, IA, USA"],
            elements_are![
                eq("United States"),
                eq("Iowa"),
                eq("Mitchell County"),
                eq("St. Ansgar")
            ]
        );
        expect_that!(
            p["Arendal.Aust-Agder.Norway"],
            elements_are![eq("Norway"), eq("Aust-Agder"), eq("Arendal")]
        );
        expect_that!(
            p["Wiltshire, England, United Kingdom"],
            elements_are![eq("England"), eq("Wiltshire")]
        );
        expect_that!(
            p["Abt. 1477 Oakham, Rutland, England"],
            elements_are![eq("England"), eq("Rutland"), eq("Oakham")]
        );
        expect_that!(
            p["Surveyor"],
            elements_are![eq("Not placed"), eq("Surveyor")]
        );
        expect_that!(
            p["Dracut, Middlesex, Massachusetts, Colonial America"],
            elements_are![
                eq("United States"),
                eq("Massachusetts"),
                eq("Middlesex"),
                eq("Dracut")
            ]
        );
        expect_that!(
            p["Bygland, Aust-Agder, Setesdal region, Norway"],
            elements_are![
                eq("Norway"),
                eq("Aust-Agder"),
                eq("Setesdal region"),
                eq("Bygland")
            ]
        );
        expect_that!(
            p["Nordre Fjeld, Valle Parish, Setesdal District, Aust-Agder County, Norway"],
            elements_are![
                eq("Norway"),
                eq("Aust-Agder County"),
                eq("Setesdal District"),
                eq("Valle Parish"),
                eq("Nordre Fjeld")
            ]
        );
        expect_that!(key("Clark Co."), eq("clark"));
        expect_that!(key("Valle Parish"), eq("valle"));
    }
}
