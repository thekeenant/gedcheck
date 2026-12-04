//! Family land for the map: `data/land.tsv` lists parcels by their Public Land Survey
//! description and plat images by four section corners; `gedcheck land` looks the outlines and
//! corners up in the BLM PLSS CadNSDI service once and writes `data/land.json`, which the site
//! build reads without going online.

use std::collections::HashMap;
use std::time::Duration;

use anyhow::{Context as _, bail};
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// A polygon: an outer ring and any holes, each a list of [longitude, latitude].
type Polygon = Vec<Vec<[f64; 2]>>;
/// A section's parts by quarter-quarter.
type Parts = HashMap<String, Vec<Polygon>>;
/// A ring segment by its rounded end points.
type Segment = ((i64, i64), (i64, i64));

const SERVICE: &str =
    "https://gis.blm.gov/arcgis/rest/services/Cadastral/BLM_Natl_PLSS_CadNSDI/MapServer";

/// One line of a parcel row: part of a holding in one section.
#[derive(Debug, Clone, PartialEq)]
pub struct ParcelRow {
    pub id: String,
    pub township: String,
    pub section: u32,
    pub parts: Vec<String>,
    pub family: String,
    pub who: String,
    pub from: i32,
    pub to: i32,
    pub how: String,
    pub source: String,
    pub label: String,
}

#[derive(Debug, Clone, PartialEq)]
pub struct PlatRow {
    pub source: String,
    pub image: String,
    pub year: i32,
    pub township: String,
    /// Corner name ("NW26"), then the pixel it sits at.
    pub corners: Vec<(String, (f64, f64))>,
    pub blank: Vec<[u32; 4]>,
}

/// A holding as the map draws it.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Parcel {
    pub id: String,
    pub family: String,
    pub who: String,
    pub from: i32,
    pub to: i32,
    pub how: String,
    pub source: String,
    pub label: String,
    /// "SE¼ sec. 11, T115N R20W" and so on, one per section.
    pub legal: Vec<String>,
    /// Polygons, one per quarter-quarter or lot, as GeoJSON MultiPolygon coordinates.
    pub fill: Value,
    /// The holding's outside edge, without the lines between its parts.
    pub line: Vec<Vec<[f64; 2]>>,
}

/// A plat image placed on the map: its corners in longitude and latitude, top left first.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Plat {
    pub source: String,
    pub image: String,
    pub year: i32,
    /// The last year the map shows the plat for; a plat of one year only when absent. An old
    /// town plan can stand for the decades its streets stayed the same.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub to: Option<i32>,
    pub township: String,
    pub corners: [[f64; 2]; 4],
    pub blank: Vec<[u32; 4]>,
    /// A printed map in colour is laid on the map as it is, not as see-through ink.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub colour: bool,
}

/// A heritage site on or near family land, as the register gives it.
#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, ts_rs::TS)]
#[ts(export, rename = "LandSite")]
pub struct Site {
    pub id: String,
    pub lat: f64,
    pub lon: f64,
    pub name: String,
    pub what: String,
    pub url: String,
}

#[derive(Debug, Serialize, Deserialize, Default)]
pub struct Land {
    pub parcels: Vec<Parcel>,
    pub plats: Vec<Plat>,
    #[serde(default)]
    pub sites: Vec<Site>,
    /// The map panel's words, for a family whose places are not farm land.
    #[serde(default)]
    pub words: Words,
}

/// The words of the map's land panel. The defaults suit farm land and county plats.
#[derive(Debug, Serialize, Deserialize, Clone, PartialEq, ts_rs::TS)]
#[serde(default, deny_unknown_fields)]
#[ts(export, rename = "LandWords")]
pub struct Words {
    pub heading: String,
    /// The Places page's sentence about the panel.
    pub intro: String,
    /// The small label above a place's name in its popup.
    pub kind: String,
    pub show: String,
    pub plats: String,
    pub none: String,
    pub one: String,
    pub many: String,
    pub shown_one: String,
    pub shown_many: String,
}

impl Default for Words {
    fn default() -> Self {
        Self {
            heading: "Family land".to_owned(),
            kind: "Family land".to_owned(),
            intro: "Under the map, Family land shows the farms the records place exactly, year \
                    by year, over the old county plats."
                .to_owned(),
            show: "Show this year\u{2019}s land".to_owned(),
            plats: "Old plat maps".to_owned(),
            none: "no family holding in the records for this year".to_owned(),
            one: "1 holding in the records".to_owned(),
            many: "holdings in the records".to_owned(),
            shown_one: "Plat shown:".to_owned(),
            shown_many: "Plats shown:".to_owned(),
        }
    }
}

/// The rows of `land.tsv`.
#[derive(Debug, Default)]
pub struct Table {
    pub parcels: Vec<ParcelRow>,
    pub plats: Vec<PlatRow>,
    pub sites: Vec<Site>,
}

pub fn parse(text: &str) -> anyhow::Result<Table> {
    let mut table = Table::default();
    let (parcels, plats, sites) = (&mut table.parcels, &mut table.plats, &mut table.sites);
    for (n, line) in text.lines().enumerate() {
        if line.trim().is_empty() || line.starts_with('#') {
            continue;
        }
        let f: Vec<&str> = line.split('\t').collect();
        let at = || format!("data/land.tsv line {}", n + 1);
        match f[0] {
            "parcel" if f.len() == 12 => parcels.push(ParcelRow {
                id: f[1].to_owned(),
                township: f[2].to_owned(),
                section: f[3].parse().with_context(at)?,
                parts: f[4].split_whitespace().map(str::to_owned).collect(),
                family: f[5].to_owned(),
                who: f[6].to_owned(),
                from: f[7].parse().with_context(at)?,
                to: f[8].parse().with_context(at)?,
                how: f[9].to_owned(),
                source: f[10].to_owned(),
                label: f[11].to_owned(),
            }),
            "plat" if f.len() == 7 => {
                let corners = f[5]
                    .split_whitespace()
                    .map(|c| {
                        let (name, px) = c.split_once('=')?;
                        let (x, y) = px.split_once(',')?;
                        Some((name.to_owned(), (x.parse().ok()?, y.parse().ok()?)))
                    })
                    .collect::<Option<Vec<_>>>()
                    .with_context(at)?;
                if corners.len() < 4 {
                    bail!("{}: a plat needs at least four corners", at());
                }
                let blank = f[6]
                    .split(';')
                    .filter(|b| !b.trim().is_empty())
                    .map(|b| {
                        let v: Vec<u32> =
                            b.split(',').filter_map(|x| x.trim().parse().ok()).collect();
                        <[u32; 4]>::try_from(v).ok()
                    })
                    .collect::<Option<Vec<_>>>()
                    .with_context(at)?;
                plats.push(PlatRow {
                    source: f[1].to_owned(),
                    image: f[2].to_owned(),
                    year: f[3].parse().with_context(at)?,
                    township: f[4].to_owned(),
                    corners,
                    blank,
                });
            }
            "site" if f.len() == 7 => sites.push(Site {
                id: f[1].to_owned(),
                lat: f[2].parse().with_context(at)?,
                lon: f[3].parse().with_context(at)?,
                name: f[4].to_owned(),
                what: f[5].to_owned(),
                url: f[6].to_owned(),
            }),
            _ => bail!(
                "{}: not a parcel, plat or site row of the right length",
                at()
            ),
        }
    }
    Ok(table)
}

/// The CadNSDI township id: "117N 22W" on the 5th meridian in Minnesota is "MN051170N0220W0".
pub fn plss_id(township: &str) -> anyhow::Result<String> {
    let (t, r) = township
        .split_once(' ')
        .with_context(|| format!("township {township:?}"))?;
    let split = |s: &str| -> anyhow::Result<(u32, char)> {
        let dir = s.chars().last().context("empty")?;
        Ok((s[..s.len() - 1].parse()?, dir))
    };
    let (tn, td) = split(t)?;
    let (rn, rd) = split(r)?;
    Ok(format!("MN05{tn:03}0{td}{rn:03}0{rd}0"))
}

/// The quarter-quarters a description covers: "SE" is four, "W2NE" two, "NESE" one.
pub fn quarter_quarters(part: &str) -> anyhow::Result<Vec<String>> {
    const Q: [&str; 4] = ["NE", "NW", "SE", "SW"];
    let halves = |h: &str| -> Option<[&str; 2]> {
        match h {
            "N2" => Some(["NE", "NW"]),
            "S2" => Some(["SE", "SW"]),
            "E2" => Some(["NE", "SE"]),
            "W2" => Some(["NW", "SW"]),
            _ => None,
        }
    };
    let p = part.to_uppercase();
    let out = if Q.contains(&p.as_str()) {
        Q.iter().map(|qq| format!("{qq}{p}")).collect()
    } else if p.len() == 4 && Q.contains(&&p[..2]) && Q.contains(&&p[2..]) {
        vec![p]
    } else if p.len() == 4
        && let Some(hs) = halves(&p[..2])
        && Q.contains(&&p[2..])
    {
        hs.iter().map(|h| format!("{h}{}", &p[2..])).collect()
    } else {
        bail!("cannot read the part {part:?}")
    };
    Ok(out)
}

/// The edge of a set of polygons: every ring segment that only one polygon has.
pub fn outline(polygons: &[Vec<Vec<[f64; 2]>>]) -> Vec<Vec<[f64; 2]>> {
    #[expect(
        clippy::cast_possible_truncation,
        reason = "coordinates in degrees times a million fit easily"
    )]
    let k = |p: [f64; 2]| ((p[0] * 1e6).round() as i64, (p[1] * 1e6).round() as i64);
    let mut count: HashMap<Segment, usize> = HashMap::new();
    let mut segments = Vec::new();
    for poly in polygons {
        for ring in poly {
            for w in ring.windows(2) {
                let (a, b) = (k(w[0]), k(w[1]));
                if a == b {
                    continue;
                }
                *count
                    .entry(if a < b { (a, b) } else { (b, a) })
                    .or_default() += 1;
                segments.push((a, b, w[0], w[1]));
            }
        }
    }
    segments
        .into_iter()
        .filter(|(a, b, _, _)| count[&if a < b { (*a, *b) } else { (*b, *a) }] == 1)
        .map(|(_, _, p, q)| vec![p, q])
        .collect()
}

/// The projective map that best sends `from` to `to` (four or more pairs), by least squares.
/// Both point sets are centred and scaled first, so pixels and degrees weigh alike.
pub fn fit_homography(from: &[(f64, f64)], to: &[(f64, f64)]) -> Option<[f64; 9]> {
    if from.len() < 4 || from.len() != to.len() {
        return None;
    }
    // (centre x, centre y, scale): the scale makes the mean distance from the centre 1.
    let norm = |pts: &[(f64, f64)]| {
        #[expect(clippy::cast_precision_loss, reason = "a handful of points")]
        let n = pts.len() as f64;
        let (cx, cy) = pts
            .iter()
            .fold((0.0, 0.0), |a, p| (a.0 + p.0 / n, a.1 + p.1 / n));
        let d = pts.iter().map(|p| (p.0 - cx).hypot(p.1 - cy)).sum::<f64>() / n;
        (cx, cy, if d > 0.0 { 1.0 / d } else { 1.0 })
    };
    let (fx, fy, fs) = norm(from);
    let (tx, ty, ts) = norm(to);
    let mut ata = [[0.0f64; 9]; 8];
    for (p, q) in from.iter().zip(to) {
        let (x, y) = ((p.0 - fx) * fs, (p.1 - fy) * fs);
        let (u, v) = ((q.0 - tx) * ts, (q.1 - ty) * ts);
        for (row, rhs) in [
            ([x, y, 1.0, 0.0, 0.0, 0.0, -u * x, -u * y], u),
            ([0.0, 0.0, 0.0, x, y, 1.0, -v * x, -v * y], v),
        ] {
            for (i, ri) in row.iter().enumerate() {
                for (j, rj) in row.iter().enumerate() {
                    ata[i][j] += ri * rj;
                }
                ata[i][8] += ri * rhs;
            }
        }
    }
    let hn = solve8(ata)?;
    // H = T_to^-1 * Hn * T_from, with T(p) = (p - c) * s.
    let t_from = [fs, 0.0, -fx * fs, 0.0, fs, -fy * fs, 0.0, 0.0, 1.0];
    let t_to_inv = [1.0 / ts, 0.0, tx, 0.0, 1.0 / ts, ty, 0.0, 0.0, 1.0];
    let h = mul3(&mul3(&t_to_inv, &hn), &t_from);
    Some(h.map(|v| v / h[8]))
}

fn mul3(a: &[f64; 9], b: &[f64; 9]) -> [f64; 9] {
    let mut out = [0.0; 9];
    for r in 0..3 {
        for c in 0..3 {
            out[r * 3 + c] = (0..3).map(|k| a[r * 3 + k] * b[k * 3 + c]).sum();
        }
    }
    out
}

/// Solves the 8x8 system of rows (8 coefficients, then the right-hand side); h33 = 1.
fn solve8(mut m: [[f64; 9]; 8]) -> Option<[f64; 9]> {
    for col in 0..8 {
        let pivot = (col..8).max_by(|&a, &b| m[a][col].abs().total_cmp(&m[b][col].abs()))?;
        if m[pivot][col].abs() < 1e-12 {
            return None;
        }
        m.swap(col, pivot);
        for row in 0..8 {
            if row != col {
                let f = m[row][col] / m[col][col];
                let pivot_row = m[col];
                for (cell, p) in m[row].iter_mut().zip(pivot_row).skip(col) {
                    *cell -= f * p;
                }
            }
        }
    }
    let mut h = [0.0; 9];
    for (i, hi) in h.iter_mut().enumerate().take(8) {
        *hi = m[i][8] / m[i][i];
    }
    h[8] = 1.0;
    Some(h)
}

/// How far apart two longitude/latitude points are, in metres (near enough for a township).
pub fn metres((x1, y1): (f64, f64), (x2, y2): (f64, f64)) -> f64 {
    let lat = f64::midpoint(y1, y2).to_radians();
    ((x2 - x1) * 111_320.0 * lat.cos()).hypot((y2 - y1) * 110_540.0)
}

pub fn apply(h: &[f64; 9], (x, y): (f64, f64)) -> (f64, f64) {
    let w = h[6] * x + h[7] * y + h[8];
    (
        (h[0] * x + h[1] * y + h[2]) / w,
        (h[3] * x + h[4] * y + h[5]) / w,
    )
}

fn query(agent: &ureq::Agent, layer: u32, filter: &str) -> anyhow::Result<Vec<Value>> {
    std::thread::sleep(Duration::from_millis(300));
    let body: Value = agent
        .get(&format!("{SERVICE}/{layer}/query"))
        .query("where", filter)
        .query("outFields", "*")
        .query("outSR", "4326")
        .query("f", "geojson")
        .call()?
        .into_string()
        .map(|t| serde_json::from_str(&t))??;
    Ok(body["features"].as_array().cloned().unwrap_or_default())
}

fn rings(geometry: &Value) -> Vec<Polygon> {
    let to_ring = |r: &Value| -> Vec<[f64; 2]> {
        r.as_array()
            .into_iter()
            .flatten()
            .filter_map(|p| Some([p[0].as_f64()?, p[1].as_f64()?]))
            .collect()
    };
    let to_poly = |p: &Value| -> Vec<Vec<[f64; 2]>> {
        p.as_array().into_iter().flatten().map(to_ring).collect()
    };
    match geometry["type"].as_str() {
        Some("Polygon") => vec![to_poly(&geometry["coordinates"])],
        Some("MultiPolygon") => geometry["coordinates"]
            .as_array()
            .into_iter()
            .flatten()
            .map(to_poly)
            .collect(),
        _ => Vec::new(),
    }
}

fn bounds(polys: &[Vec<Vec<[f64; 2]>>]) -> [f64; 4] {
    let mut b = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    for p in polys.iter().flatten().flatten() {
        b = [
            b[0].min(p[0]),
            b[1].min(p[1]),
            b[2].max(p[0]),
            b[3].max(p[1]),
        ];
    }
    b
}

/// The parts of a section, keyed by their quarter-quarter. Lots along the township's north or
/// west edge have no aliquot name and are keyed by the quarter-quarter their centre falls in.
fn section_parts(agent: &ureq::Agent, section_id: &str) -> anyhow::Result<Parts> {
    let features = query(agent, 3, &format!("FRSTDIVID='{section_id}'"))?;
    if features.is_empty() {
        bail!("no parts found for {section_id}");
    }
    let all: Vec<_> = features
        .iter()
        .flat_map(|f| rings(&f["geometry"]))
        .collect();
    let [x0, y0, x1, y1] = bounds(&all);
    let mut out: HashMap<String, Vec<_>> = HashMap::new();
    for f in &features {
        let polys = rings(&f["geometry"]);
        let name = f["properties"]["SECDIVNO"]
            .as_str()
            .unwrap_or_default()
            .to_uppercase();
        let key = if name.len() == 4 && name.chars().all(|c| "NESW".contains(c)) {
            name
        } else {
            let [a, b, c, d] = bounds(&polys);
            let (cx, cy) = (
                (f64::midpoint(a, c) - x0) / (x1 - x0),
                (f64::midpoint(b, d) - y0) / (y1 - y0),
            );
            let cell = |v: f64| [0.25, 0.5, 0.75].iter().filter(|&&b| v >= b).count();
            let (col, row) = (cell(cx), cell(1.0 - cy));
            let ew = |c: usize| if c.is_multiple_of(2) { 'W' } else { 'E' };
            let ns = |r: usize| if r.is_multiple_of(2) { 'N' } else { 'S' };
            format!("{}{}{}{}", ns(row), ew(col), ns(row / 2), ew(col / 2))
        };
        out.entry(key).or_default().extend(polys);
    }
    Ok(out)
}

/// The corner of a section ("NW26") as longitude and latitude: the section's vertex nearest
/// that corner of its bounds.
fn corner(
    agent: &ureq::Agent,
    cache: &mut HashMap<String, Vec<Polygon>>,
    township: &str,
    name: &str,
) -> anyhow::Result<(f64, f64)> {
    let (dir, sec) = name.split_at(2);
    let sec: u32 = sec.parse().with_context(|| format!("corner {name}"))?;
    let id = format!("{}SN{sec:02}0", plss_id(township)?);
    if !cache.contains_key(&id) {
        let features = query(agent, 2, &format!("FRSTDIVID='{id}'"))?;
        cache.insert(
            id.clone(),
            features
                .iter()
                .flat_map(|f| rings(&f["geometry"]))
                .collect(),
        );
    }
    let polys = &cache[&id];
    if polys.is_empty() {
        bail!("no section {id}");
    }
    let [x0, y0, x1, y1] = bounds(polys);
    let target = match dir {
        "NW" => (x0, y1),
        "NE" => (x1, y1),
        "SW" => (x0, y0),
        "SE" => (x1, y0),
        _ => bail!("corner {name}: use NW, NE, SW or SE"),
    };
    let scale = target.1.to_radians().cos();
    polys
        .iter()
        .flatten()
        .flatten()
        .min_by(|a, b| {
            let d = |p: &[f64; 2]| ((p[0] - target.0) * scale).hypot(p[1] - target.1);
            d(a).total_cmp(&d(b))
        })
        .map(|p| (p[0], p[1]))
        .context("empty section")
}

fn png_size(path: &std::path::Path) -> anyhow::Result<(u32, u32)> {
    let (w, h) = image::image_dimensions(path).with_context(|| path.display().to_string())?;
    Ok((w, h))
}

pub fn fetch(table: &Table, root: &std::path::Path) -> anyhow::Result<Land> {
    let (parcels, plats) = (&table.parcels, &table.plats);
    let agent = ureq::AgentBuilder::new()
        .user_agent("gedcheck-land/1.0 (a private family history site)")
        .timeout(Duration::from_secs(60))
        .build();
    let mut sections: HashMap<String, Parts> = HashMap::new();
    let mut land = Land {
        sites: table.sites.clone(),
        ..Land::default()
    };
    let mut order: Vec<String> = Vec::new();
    let mut by_id: HashMap<String, Parcel> = HashMap::new();
    for row in parcels {
        let sid = format!("{}SN{:02}0", plss_id(&row.township)?, row.section);
        if !sections.contains_key(&sid) {
            sections.insert(sid.clone(), section_parts(&agent, &sid)?);
        }
        let parts = &sections[&sid];
        let mut polys = Vec::new();
        for p in &row.parts {
            for qq in quarter_quarters(p)? {
                let got = parts
                    .get(&qq)
                    .with_context(|| format!("{} has no {qq} in {sid}", row.id))?;
                polys.extend(got.iter().cloned());
            }
        }
        let legal = format!(
            "{} sec. {}, T{} R{}",
            row.parts
                .iter()
                .map(|p| pretty(p))
                .collect::<Vec<_>>()
                .join(" and "),
            row.section,
            row.township.split(' ').next().unwrap_or_default(),
            row.township.split(' ').nth(1).unwrap_or_default()
        );
        let entry = by_id.entry(row.id.clone()).or_insert_with(|| {
            order.push(row.id.clone());
            Parcel {
                id: row.id.clone(),
                family: row.family.clone(),
                who: row.who.clone(),
                from: row.from,
                to: row.to,
                how: row.how.clone(),
                source: row.source.clone(),
                label: row.label.clone(),
                legal: Vec::new(),
                fill: Value::Array(Vec::new()),
                line: Vec::new(),
            }
        });
        entry.legal.push(legal);
        if let Value::Array(a) = &mut entry.fill {
            a.extend(
                polys
                    .iter()
                    .map(|p| serde_json::to_value(p).unwrap_or_default()),
            );
        }
    }
    for id in order {
        let mut p = by_id.remove(&id).context("parcel")?;
        let polys: Vec<Polygon> = serde_json::from_value(p.fill.clone())?;
        p.line = outline(&polys);
        land.parcels.push(p);
    }
    let mut section_cache: HashMap<String, Vec<Polygon>> = HashMap::new();
    for row in plats {
        land.plats
            .push(place_plat(&agent, &mut section_cache, row, root)?);
    }
    Ok(land)
}

/// A plat placed on the map from its section corners, and a line on how well they fit.
fn place_plat(
    agent: &ureq::Agent,
    section_cache: &mut HashMap<String, Vec<Polygon>>,
    row: &PlatRow,
    root: &std::path::Path,
) -> anyhow::Result<Plat> {
    let mut px = Vec::new();
    let mut geo = Vec::new();
    for (name, at) in &row.corners {
        px.push(*at);
        geo.push(corner(agent, section_cache, &row.township, name)?);
    }
    let h = fit_homography(&px, &geo).context("the plat's corners are in a line")?;
    // How far each corner lands from where the survey puts it.
    let misses: Vec<(f64, &str)> = px
        .iter()
        .zip(&geo)
        .zip(&row.corners)
        .map(|((p, g), (name, _))| (metres(apply(&h, *p), *g), name.as_str()))
        .collect();
    if let Some((worst, name)) = misses.iter().copied().max_by(|a, b| a.0.total_cmp(&b.0)) {
        #[expect(clippy::cast_precision_loss, reason = "a handful of corners")]
        let mean = misses.iter().map(|m| m.0).sum::<f64>() / misses.len() as f64;
        eprintln!(
            "{} {}: {} corners, mean miss {mean:.0} m, worst {worst:.0} m at {name}",
            row.source,
            row.year,
            misses.len()
        );
    }
    let (w, ht) = png_size(&root.join(&row.image))?;
    let (w, ht) = (f64::from(w), f64::from(ht));
    let c = [(0.0, 0.0), (w, 0.0), (w, ht), (0.0, ht)].map(|p| {
        let (x, y) = apply(&h, p);
        [x, y]
    });
    Ok(Plat {
        source: row.source.clone(),
        image: row.image.clone(),
        year: row.year,
        to: None,
        township: row.township.clone(),
        corners: c,
        blank: row.blank.clone(),
        colour: false,
    })
}

/// "W2NE" as "W½NE¼".
fn pretty(part: &str) -> String {
    let p = part.to_uppercase();
    match p.len() {
        2 => format!("{p}¼"),
        4 if p.as_bytes()[1] == b'2' => format!("{}½{}¼", &p[..1], &p[2..]),
        4 => format!("{}¼{}¼", &p[..2], &p[2..]),
        _ => p,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn an_old_land_file_keeps_its_farm_words_and_one_year_plats() {
        let plat = r#"{"source":"@SR1@","image":"records/p/a.png","year":1878,"township":"T1","corners":[[0,0],[1,0],[1,1],[0,1]],"blank":[]}"#;
        let old: Land =
            serde_json::from_str(&format!(r#"{{"parcels":[],"plats":[{plat}]}}"#)).unwrap();
        expect_that!(old.words, eq(&Words::default()));
        expect_that!(old.words.heading, eq("Family land"));
        expect_that!(old.plats[0].to, none());
        let town: Land = serde_json::from_str(&format!(
            r#"{{"parcels":[],"plats":[{}],"words":{{"heading":"Places in town"}}}}"#,
            plat.replace("\"year\":1878", "\"year\":1890,\"to\":1937")
        ))
        .unwrap();
        expect_that!(town.plats[0].to, some(eq(1937)));
        expect_that!(town.words.heading, eq("Places in town"));
        expect_that!(town.words.plats, eq("Old plat maps"));
    }

    #[gtest]
    fn names_the_township_as_the_survey_does() {
        expect_that!(plss_id("117N 22W").unwrap(), eq("MN051170N0220W0"));
        expect_that!(plss_id("115N 20W").unwrap(), eq("MN051150N0200W0"));
    }

    #[gtest]
    fn reads_parts_of_a_section() {
        expect_that!(
            quarter_quarters("SE").unwrap(),
            unordered_elements_are![eq("NESE"), eq("NWSE"), eq("SESE"), eq("SWSE")]
        );
        expect_that!(
            quarter_quarters("W2NE").unwrap(),
            unordered_elements_are![eq("NWNE"), eq("SWNE")]
        );
        expect_that!(quarter_quarters("nese").unwrap(), elements_are![eq("NESE")]);
        expect_that!(quarter_quarters("lot 2"), err(anything()));
        expect_that!(pretty("W2NE"), eq("W½NE¼"));
        expect_that!(pretty("NESE"), eq("NE¼SE¼"));
    }

    #[gtest]
    fn draws_only_the_outside_edge() {
        let sq = |x: f64| {
            vec![vec![
                [x, 0.0],
                [x + 1.0, 0.0],
                [x + 1.0, 1.0],
                [x, 1.0],
                [x, 0.0],
            ]]
        };
        // Two squares side by side share one edge, which is dropped.
        expect_that!(outline(&[sq(0.0), sq(1.0)]).len(), eq(6));
    }

    #[gtest]
    fn maps_pixels_to_places_through_four_corners() {
        let px = [(0.0, 0.0), (100.0, 0.0), (100.0, 100.0), (0.0, 100.0)];
        let geo = [(-92.0, 44.0), (-91.0, 44.0), (-91.0, 43.0), (-92.0, 43.0)];
        let h = fit_homography(&px, &geo).unwrap();
        let (x, y) = apply(&h, (50.0, 50.0));
        expect_that!(x, near(-91.5, 1e-9));
        expect_that!(y, near(43.5, 1e-9));
    }

    #[gtest]
    fn fits_many_corners_at_once() {
        // Nine grid points under a known slightly tilted map: the fit puts every one back.
        let truth = |(x, y): (f64, f64)| (-92.0 + x * 1e-4 + y * 2e-6, 44.0 - y * 1e-4 + x * 1e-6);
        let px: Vec<(f64, f64)> = [0.0, 500.0, 1000.0]
            .iter()
            .flat_map(|&x| [0.0, 400.0, 800.0].map(|y| (x, y)))
            .collect();
        let geo: Vec<(f64, f64)> = px.iter().map(|&p| truth(p)).collect();
        let h = fit_homography(&px, &geo).unwrap();
        for (&p, &g) in px.iter().zip(&geo) {
            let got = apply(&h, p);
            expect_that!(got.0, near(g.0, 1e-9));
            expect_that!(got.1, near(g.1, 1e-9));
        }
        expect_that!(fit_homography(&px[..3], &geo[..3]), none());
    }

    #[gtest]
    fn reads_the_land_table() {
        let text = "# note\nparcel\ta\t102N 9W\t11\tSE\tBerg\tThomas\t1855\t1855\tcash\t@SR1@\tproven\n\
                    plat\t@SR2@\tr/p.png\t1896\t108N 13W\tNW26=1,2 NE25=3,2 SW35=1,4 SE36=3,4\t1,2,3,4\n";
        let Table { parcels, plats, .. } = parse(text).unwrap();
        expect_that!(parcels[0].parts, elements_are![eq("SE")]);
        expect_that!(plats[0].corners[1], eq(&("NE25".to_owned(), (3.0, 2.0))));
        expect_that!(plats[0].blank, elements_are![eq(&[1, 2, 3, 4])]);
    }
}
