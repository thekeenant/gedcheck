//! The lifelines chart's data: the root and every ancestor, with years, places, parent links,
//! and the moments the tree records (voyages, military service, land) with their ship pictures.

use std::collections::{BTreeMap, BTreeSet};

use super::Site;
use super::gazetteer;
use super::person::link_label;
use super::sources;
use super::view::Label;
use super::view::lifelines::{
    Bound, Crop, History, Home, LifeEvent, LifePerson, LifePortrait, Lifelines, Moment, MomentKind,
    Outside, ParentLink, PhotoInfo, Picture, PictureKind, Place,
};
use crate::dates::year_range;
use crate::gedcom::Node;

/// Where a source's ship pictures are kept in the records folder.
const SHIPS: &str = "records/ships/";

fn id(xref: &str) -> String {
    xref.trim_matches('@').to_owned()
}

/// The chart's data. `source_pages` are the source pages the site has, from the root.
pub fn data(
    site: &Site<'_>,
    year: i32,
    history: Option<&History>,
    photos: &BTreeMap<String, PhotoInfo>,
    source_pages: &BTreeSet<String>,
) -> Lifelines {
    let ancestors = &site.ahnentafel;
    let paths = place_paths(site);
    let place = |text: &str| place_in(&paths, text);
    let mut people = Vec::new();
    for (xref, numbers) in ancestors {
        let (Some(rec), Some(person)) =
            (site.records.get(xref.as_str()), site.tree.people.get(xref))
        else {
            continue;
        };
        let lowest = numbers.first().copied().unwrap_or(1);
        let living = site.living.contains(xref.as_str());
        let sex = rec.text("SEX");
        let parent = |tag: &str, role: &str| {
            let famc = rec.first("FAMC")?;
            let fam = site.records.get(famc.value.as_str())?;
            let p = fam.text(tag);
            (!p.is_empty() && ancestors.contains_key(p)).then(|| ParentLink {
                id: id(p),
                label: link_label(famc, role),
            })
        };
        // The most exact of the tags' dates ("BEF 1726" gives way to a burial on 16 March 1726),
        // the earlier tag on a tie; its place, or the first place the others give.
        let event = |tags: &[&str]| -> Option<LifeEvent> {
            let nodes: Vec<&Node> = tags.iter().filter_map(|t| rec.first(t)).collect();
            let (node, years) = nodes
                .iter()
                .filter_map(|n| Some((*n, year_range(n.text("DATE"))?)))
                .min_by_key(|(_, y)| y.high - y.low)?;
            Some(LifeEvent {
                low: years.low,
                high: years.high,
                place: place(node.text("PLAC"))
                    .or_else(|| nodes.iter().find_map(|n| place(n.text("PLAC")))),
            })
        };
        let (born, died, moments) = if living {
            // The root may show the birth year the site already gives; no place.
            let born = person
                .born()
                .filter(|r| xref == site.root && r.low == r.high)
                .map(|r| LifeEvent {
                    low: r.low,
                    high: r.high,
                    place: None,
                });
            (born, None, Vec::new())
        } else {
            (
                event(&["BIRT", "CHR", "BAPM"]),
                event(&["DEAT", "BURI"]),
                moments(site, rec, &place, source_pages),
            )
        };
        let page = (!living || site.family.contains(xref.as_str()))
            .then(|| format!("people/{}.html", id(xref)));
        people.push(LifePerson {
            id: id(xref),
            name: person.name.clone(),
            sex: (sex == "M" || sex == "F").then(|| sex.to_owned()),
            page,
            living,
            generation: lowest.ilog2(),
            number: lowest.to_string(),
            father: parent("HUSB", "FATH"),
            mother: parent("WIFE", "MOTH"),
            born,
            died,
            occupation: (!living)
                .then(|| rec.text("OCCU").trim().to_owned())
                .filter(|o| !o.is_empty()),
            portrait: (!living).then(|| portrait(site, xref, photos)).flatten(),
            moments,
            homes: if living {
                Vec::new()
            } else {
                homes(rec, &place)
            },
            outside: Outside::default(),
        });
    }
    let links: Vec<_> = people
        .iter()
        .map(|p| (p.id.clone(), p.father.clone(), p.mother.clone()))
        .collect();
    let counts = outside_counts(&id(site.root), &links);
    for p in &mut people {
        p.outside = counts.get(&p.id).copied().unwrap_or_default();
    }
    Lifelines {
        year,
        root: id(site.root),
        people,
        history: history.cloned(),
    }
}

/// Each person's [`Outside`] counts, from the root up through `(id, father, mother)` links.
/// People the root does not reach are left out.
pub fn outside_counts(
    root: &str,
    people: &[(String, Option<ParentLink>, Option<ParentLink>)],
) -> BTreeMap<String, Outside> {
    let parents: BTreeMap<&str, Vec<&ParentLink>> = people
        .iter()
        .map(|(id, f, m)| (id.as_str(), f.iter().chain(m.iter()).collect()))
        .collect();
    // One cheapest-path search per preset: a link costs one when its label is left out.
    let search = |kept: &[Label]| -> BTreeMap<String, u32> {
        let mut best: BTreeMap<String, u32> = BTreeMap::new();
        let mut queue = std::collections::BinaryHeap::new();
        queue.push(std::cmp::Reverse((0u32, root.to_owned())));
        while let Some(std::cmp::Reverse((cost, who))) = queue.pop() {
            if best.contains_key(&who) {
                continue;
            }
            for link in parents.get(who.as_str()).into_iter().flatten() {
                let next = cost + u32::from(!kept.contains(&link.label));
                if !best.contains_key(&link.id) {
                    queue.push(std::cmp::Reverse((next, link.id.clone())));
                }
            }
            best.insert(who, cost);
        }
        best
    };
    let records = search(&[Label::Proven]);
    let supported = search(&[Label::Proven, Label::Supported]);
    let tradition = search(&[Label::Proven, Label::Supported, Label::Traditional]);
    records
        .into_iter()
        .map(|(id, r)| {
            let o = Outside {
                records: r,
                supported: supported.get(&id).copied().unwrap_or(r),
                tradition: tradition.get(&id).copied().unwrap_or(r),
            };
            (id, o)
        })
        .collect()
}

/// Residences and censuses with a year and a place.
fn homes(rec: &Node, place: &dyn Fn(&str) -> Option<Place>) -> Vec<Home> {
    rec.children
        .iter()
        .filter(|e| e.tag == "RESI" || e.tag == "CENS")
        .filter_map(|e| {
            let years = year_range(e.text("DATE"))?;
            Some(Home {
                year: years.low,
                place: place(e.text("PLAC"))?,
            })
        })
        .collect()
}

/// A person's portrait with its crop, unless it shows a thing or a group with no crop to their
/// face. A picture with no note is taken as a face, cropped from its top.
fn portrait(
    site: &Site<'_>,
    xref: &str,
    photos: &BTreeMap<String, PhotoInfo>,
) -> Option<LifePortrait> {
    let scan = site.scans.portrait_of(xref)?;
    let info = photos.get(&scan.path)?;
    let note = info.note.as_ref();
    let kind = note.map_or(PictureKind::Face, |n| n.kind);
    let thousandths = |v: f64| {
        let v = (v.clamp(0.0, 1.0) * 1000.0).round();
        // In 0..=1000 after the clamp, so it fits.
        #[expect(
            clippy::cast_possible_truncation,
            clippy::cast_sign_loss,
            reason = "clamped to 0..=1000"
        )]
        let t = v as u16;
        t
    };
    let bare = xref.trim_matches('@');
    let mine = note.and_then(|n| {
        n.people
            .iter()
            .find(|(id, _)| id.trim_matches('@') == bare)
            .map(|(_, c)| *c)
    });
    let crop = mine
        .or_else(|| note.and_then(|n| n.crop))
        .map(|[x, y, w, h]| Crop {
            x: thousandths(x),
            y: thousandths(y),
            w: thousandths(w),
            h: thousandths(h),
        });
    let shown = match kind {
        PictureKind::Face | PictureKind::Person => true,
        PictureKind::Group => crop.is_some(),
        PictureKind::Object => false,
    };
    shown.then(|| LifePortrait {
        file: scan.web_path(),
        kind,
        width: info.width,
        height: info.height,
        crop,
    })
}

/// Every place the ancestors' records name, placed once in the gazetteer.
fn place_paths(site: &Site<'_>) -> BTreeMap<String, Vec<String>> {
    let mut texts = BTreeSet::new();
    for xref in site.ahnentafel.keys() {
        if let Some(rec) = site.records.get(xref.as_str()) {
            for e in &rec.children {
                let plac = e.text("PLAC").trim();
                if !plac.is_empty() {
                    texts.insert(plac.to_owned());
                }
            }
        }
    }
    gazetteer::paths(texts.iter().map(String::as_str))
}

/// A place with its country and region. One the gazetteer cannot put in a country keeps its
/// last part ("…, Greece") as the country.
fn place_in(paths: &BTreeMap<String, Vec<String>>, text: &str) -> Option<Place> {
    let text = text.trim();
    let path = paths.get(text)?;
    let placed = path.first()?.as_str() != "Not placed";
    let country = if placed {
        path.first()?.clone()
    } else {
        text.rsplit(',')
            .next()
            .map_or("Not placed", str::trim)
            .to_owned()
    };
    Some(Place {
        text: text.to_owned(),
        country,
        region: if placed { path.get(1).cloned() } else { None },
    })
}

/// The voyages, military service and land in one record, in date order.
fn moments(
    site: &Site<'_>,
    rec: &Node,
    place: &dyn Fn(&str) -> Option<Place>,
    source_pages: &BTreeSet<String>,
) -> Vec<Moment> {
    let mut out = Vec::new();
    for e in &rec.children {
        let (kind, title) = match e.tag.as_str() {
            "EMIG" => (MomentKind::Voyage, "Emigrated"),
            "IMMI" => (MomentKind::Voyage, "Arrived"),
            "PROP" => (MomentKind::Land, "Land"),
            "EVEN" if e.text("TYPE").eq_ignore_ascii_case("military service") => {
                (MomentKind::Military, "Military service")
            }
            _ => continue,
        };
        let Some(years) = year_range(e.text("DATE")) else {
            continue;
        };
        let cited: Vec<&str> = e.all("SOUR").map(|s| s.value.as_str()).collect();
        let source = cited
            .iter()
            .map(|s| format!("people/{}", sources::file(s)))
            .find(|f| source_pages.contains(f));
        let mut pictures = Vec::new();
        let mut seen = BTreeSet::new();
        for s in &cited {
            for scan in site.scans.of(s) {
                if scan.path.starts_with(SHIPS) && seen.insert(scan.path.clone()) {
                    let page = format!("people/{}", sources::file(s));
                    pictures.push(Picture {
                        file: scan.web_path(),
                        credit: scan.credit.clone(),
                        link: if source_pages.contains(&page) {
                            page
                        } else {
                            scan.archive.clone()
                        },
                        title: scan.title.clone(),
                    });
                }
            }
        }
        let note = without_refs(e.text("NOTE"));
        let note = note.trim();
        let what = without_refs(&e.value);
        let what = what.trim();
        // "BEF 1786" and "AFT 1786" are drawn at 1786, not across a century.
        let date = e.text("DATE").trim().to_ascii_uppercase();
        let (year, bound) = if date.starts_with("BEF") || date.starts_with("TO ") {
            (years.high, Some(Bound::Before))
        } else if date.starts_with("AFT") || (date.starts_with("FROM") && !date.contains(" TO ")) {
            (years.low, Some(Bound::After))
        } else {
            (years.low, None)
        };
        out.push(Moment {
            kind,
            year,
            bound,
            title: title.to_owned(),
            what: (!what.is_empty() && kind != MomentKind::Voyage).then(|| what.to_owned()),
            note: (!note.is_empty()).then(|| note.to_owned()),
            place: place(e.text("PLAC")),
            source,
            cites: cited.iter().map(|c| (*c).to_owned()).collect(),
            pictures,
        });
    }
    out.sort_by_key(|m| m.year);
    out
}

/// A note without the source marks the research writes in it ("[SR306]", "[@SR306@]"); the chart
/// names no source ids.
fn without_refs(note: &str) -> String {
    let mut out = String::with_capacity(note.len());
    let mut rest = note;
    while let Some(at) = rest.find('[') {
        let after = &rest[at + 1..];
        let inner_end = after.find(']');
        let is_ref = inner_end.is_some_and(|end| {
            let inner = after[..end].trim_matches('@');
            inner.len() > 2
                && inner.starts_with("SR")
                && inner[2..].chars().all(|c| c.is_ascii_digit())
        });
        if let (true, Some(end)) = (is_ref, inner_end) {
            out.push_str(rest[..at].trim_end());
            rest = &after[end + 1..];
        } else {
            out.push_str(&rest[..=at]);
            rest = after;
        }
    }
    out.push_str(rest);
    out
}

#[cfg(test)]
mod tests {
    use super::without_refs;
    use googletest::prelude::*;

    #[gtest]
    fn drops_source_marks_from_notes() {
        expect_that!(
            without_refs("dated 22 February 1699 [SR306]. Also [@SR2@] here [a note]."),
            eq("dated 22 February 1699. Also here [a note].")
        );
    }
}
