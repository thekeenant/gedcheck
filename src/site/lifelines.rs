//! The lifelines chart's data: the root and every ancestor, with years, places, parent links,
//! and the moments the tree records (voyages, military service, land) with their ship pictures.

use std::collections::{BTreeMap, BTreeSet};

use super::Site;
use super::gazetteer;
use super::person::link_label;
use super::sources;
use super::view::lifelines::{
    History, LifeEvent, LifePerson, Lifelines, Moment, MomentKind, ParentLink, Picture, Place,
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
        let event = |tags: &[&str]| -> Option<LifeEvent> {
            let node = tags.iter().find_map(|t| rec.first(t))?;
            let years = year_range(node.text("DATE"))?;
            Some(LifeEvent {
                low: years.low,
                high: years.high,
                place: place(node.text("PLAC")),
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
            portrait: (!living)
                .then(|| {
                    site.scans
                        .portrait_of(xref)
                        .map(super::scans::Scan::web_path)
                })
                .flatten(),
            moments,
        });
    }
    Lifelines {
        year,
        root: id(site.root),
        people,
        history: history.cloned(),
    }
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
        let note = e.text("NOTE").trim();
        out.push(Moment {
            kind,
            year: years.low,
            title: title.to_owned(),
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
