//! One person's page: infobox, story, facts with references, family with link labels. The page
//! is gathered once as data (`view::PersonPage`, `view::LivingPage`), which `gedcheck export`
//! writes for the Astro site and `render` turns into the Rust-built HTML.

use std::fmt::Write as _;

use super::refs::Refs;
use super::view::{
    Card, CardGroup, Cited, Cites, Fact, FamilyView, InfoRow, Infobox, Label, LinkedParent,
    LivingPage, Marriage, ParentSlot, PersonPage, Portrait,
};
use super::{Site, descendants, file_name, story, years};
use crate::dates;
use crate::gedcom::Node;
use crate::places;

/// Events and facts shown, in life order, with the word for each.
pub(super) const FACTS: &[(&str, &str)] = &[
    ("BIRT", "Born"),
    ("CHR", "Christened"),
    ("BAPM", "Baptised"),
    ("CONF", "Confirmed"),
    ("GRAD", "Graduated"),
    ("EMIG", "Emigrated"),
    ("IMMI", "Immigrated"),
    ("NATU", "Naturalised"),
    ("OCCU", "Occupation"),
    ("EDUC", "Education"),
    ("RESI", "Residence"),
    ("PROP", "Property"),
    ("EVEN", "Event"),
    ("TITL", "Title"),
    ("DEAT", "Died"),
    ("BURI", "Buried"),
    ("CREM", "Cremated"),
    ("PROB", "Probate"),
    ("WILL", "Will"),
];

pub(super) fn date_of(event: &Node) -> String {
    let Some(date) = event.first("DATE") else {
        return String::new();
    };
    if date.value.is_empty() {
        date.text("PHRASE").to_owned()
    } else {
        dates::display(&date.value)
    }
}

/// "9 March 1830, Nordre Fjeld, Valle" for the infobox, as plain text.
fn when_where(event: &Node) -> String {
    let parts: Vec<String> = [date_of(event), places::describe(event)]
        .into_iter()
        .filter(|p| !p.is_empty())
        .collect();
    parts.join(", ")
}

fn name_text(name: &Node) -> String {
    name.value
        .replace(['/', '|'], " ")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

/// The confidence label on the link from this child to the parent in `role` (FATH or MOTH).
pub(super) fn link_label(famc: &Node, role: &str) -> Label {
    // One _CONF may name both parents, with a _ROLE line for each.
    let conf = famc.all("_CONF").find(|c| {
        let mut roles = c.all("_ROLE").peekable();
        roles.peek().is_none() || roles.any(|r| r.value == role)
    });
    match conf.map(|c| c.value.as_str()) {
        Some("proven") => Label::Proven,
        Some("supported") => Label::Supported,
        Some("traditional") => Label::Traditional,
        _ => Label::Open,
    }
}

/// As `link_label`, as the label's word.
pub(super) fn label(famc: &Node, role: &str) -> &'static str {
    link_label(famc, role).as_str()
}

fn facts(rec: &Node, refs: &mut Refs<'_>) -> Vec<Fact> {
    let mut rows = Vec::new();
    for (i, name) in rec.all("NAME").enumerate() {
        rows.push(Fact::Name {
            label: if i == 0 { "Name" } else { "Also known as" }.to_owned(),
            name: name_text(name),
            cites: refs.cites(&name.children),
        });
    }
    // Life order: births first, deaths and after last, the rest by year in between.
    let mut found: Vec<((u8, i32), usize, &Node, &str)> = Vec::new();
    for (i, (tag, word)) in FACTS.iter().enumerate() {
        for fact in rec.all(tag) {
            let stage = match *tag {
                "BIRT" | "CHR" | "BAPM" => 0,
                "DEAT" | "BURI" | "CREM" | "PROB" | "WILL" => 2,
                _ => 1,
            };
            let year = dates::year_range(fact.text("DATE")).map_or(i32::MAX, |r| r.low);
            found.push(((stage, year), i, fact, word));
        }
    }
    found.sort_by_key(|f| (f.0, f.1));
    for (_, _, fact, word) in found {
        // An EVEN says what it is in its TYPE.
        let word = match fact.text("TYPE") {
            t if fact.tag == "EVEN" && !t.is_empty() => t,
            _ => word,
        };
        let detail = fact.value.trim();
        let (date, place) = (date_of(fact), places::describe(fact));
        if detail == "Y" && date.is_empty() && place.is_empty() {
            rows.push(Fact::Undated {
                what: word.to_owned(),
                cites: refs.cites(&fact.children),
            });
            continue;
        }
        if (detail.is_empty() || detail == "Y") && date.is_empty() && place.is_empty() {
            continue;
        }
        let what = if detail.is_empty() || detail == "Y" {
            word.to_owned()
        } else {
            format!("{word}: {detail}")
        };
        rows.push(Fact::Dated {
            what,
            date,
            place,
            cites: refs.cites(&fact.children),
        });
    }
    rows
}

/// One relative as a card: name and years linking to their page, or the name alone for a
/// living person (no page, no dates).
fn card(site: &Site<'_>, xref: &str) -> Card {
    let Some(person) = site.tree.people.get(xref) else {
        return Card::Unknown {
            text: "Not known".to_owned(),
        };
    };
    if site.family.contains(xref) {
        return Card::Family {
            file: file_name(xref),
            name: person.name.clone(),
            detail: super::LIVING_DETAIL.to_owned(),
        };
    }
    if site.living.contains(xref) {
        return Card::Living {
            name: person.name.clone(),
            detail: super::LIVING_DETAIL.to_owned(),
        };
    }
    // Living people never show a photo; everyone else shows their portrait when there is one.
    Card::Person {
        file: file_name(xref),
        name: person.name.clone(),
        years: years(person),
        picture: site
            .scans
            .portrait_of(xref)
            .map(super::scans::Scan::web_path),
    }
}

fn cards(site: &Site<'_>, people: impl Iterator<Item = String>) -> Vec<Card> {
    people.map(|x| card(site, &x)).collect()
}

/// Parents (with the label on each link), brothers and sisters, then each marriage with its
/// children.
fn family(site: &Site<'_>, rec: &Node, refs: &mut Refs<'_>) -> FamilyView {
    let me = rec.xref.as_deref().unwrap_or("");
    let parent_links: Vec<&Node> = rec.all("FAMC").collect();
    let mut parents = Vec::new();
    for famc in &parent_links {
        let Some(fam) = site.records.get(famc.value.as_str()) else {
            continue;
        };
        for (tag, role, word) in [("HUSB", "FATH", "Father"), ("WIFE", "MOTH", "Mother")] {
            let parent = fam.text(tag);
            parents.push(ParentSlot {
                role: word.to_owned(),
                parent: (!parent.is_empty()).then(|| LinkedParent {
                    card: card(site, parent),
                    label: link_label(famc, role),
                }),
            });
        }
    }
    if parent_links.is_empty() {
        for word in ["Father", "Mother"] {
            parents.push(ParentSlot {
                role: word.to_owned(),
                parent: None,
            });
        }
    }
    // Brothers and sisters: the other children of the first parent family.
    let siblings = parent_links
        .first()
        .and_then(|famc| site.records.get(famc.value.as_str()))
        .map(|fam| {
            cards(
                site,
                fam.all("CHIL")
                    .filter(|c| c.value != me)
                    .map(|c| c.value.clone()),
            )
        })
        .unwrap_or_default();
    let mut marriages = Vec::new();
    for fams in rec.all("FAMS") {
        let Some(fam) = site.records.get(fams.value.as_str()) else {
            continue;
        };
        let spouse = [fam.text("HUSB"), fam.text("WIFE")]
            .into_iter()
            .find(|x| !x.is_empty() && *x != me);
        let mut married = None;
        let mut family_records = None;
        // A marriage date or place would date a living spouse.
        if spouse.is_some_and(|s| !site.living.contains(s)) {
            if let Some(marr) = fam.first("MARR") {
                let text = when_where(marr);
                if !text.is_empty() {
                    married = Some(Cited {
                        text,
                        cites: refs.cites(&marr.children),
                    });
                }
            }
            if fam.first("SOUR").is_some()
                && let Cites::Refs { numbers } = refs.cites(&fam.children)
            {
                family_records = Some(numbers);
            }
        }
        marriages.push(Marriage {
            spouse: spouse.map_or_else(
                || Card::Unknown {
                    text: "Spouse not known".to_owned(),
                },
                |s| card(site, s),
            ),
            married,
            family_records,
            children: cards(site, fam.all("CHIL").map(|c| c.value.clone())),
        });
    }
    FamilyView {
        parents,
        siblings,
        marriages,
    }
}

fn infobox(site: &Site<'_>, rec: &Node, name: &str) -> Infobox {
    let mut rows = Vec::new();
    for (tag, word) in [
        ("BIRT", "Born"),
        ("BAPM", "Baptised"),
        ("CHR", "Christened"),
        ("DEAT", "Died"),
        ("BURI", "Buried"),
    ] {
        if let Some(event) = rec.first(tag) {
            let value = when_where(event);
            if !value.is_empty() {
                rows.push(InfoRow {
                    label: word.to_owned(),
                    value,
                });
            }
        }
    }
    let occupations: Vec<&str> = rec
        .all("OCCU")
        .map(|o| o.value.trim())
        .filter(|v| !v.is_empty())
        .collect();
    if !occupations.is_empty() {
        rows.push(InfoRow {
            label: "Occupation".to_owned(),
            value: occupations.join("; "),
        });
    }
    let xref = rec.xref.as_deref().unwrap_or("");
    let ancestor_numbers = site
        .ahnentafel
        .get(xref)
        .filter(|n| n.iter().all(|&n| n > 1))
        .map(|numbers| {
            numbers
                .iter()
                .map(u128::to_string)
                .collect::<Vec<_>>()
                .join(", ")
        });
    Infobox {
        caption: name.to_owned(),
        portrait: site.scans.portrait_of(xref).map(portrait),
        rows,
        ancestor_numbers,
    }
}

/// A living person in the immediate family: name, parents, brothers and sisters, children
/// and the ancestor chart. No dates, places, facts or records.
pub fn living(site: &Site<'_>, rec: &Node) -> LivingPage {
    let xref = rec.xref.as_deref().unwrap_or("");
    let name = site
        .tree
        .people
        .get(xref)
        .map_or_else(String::new, |p| p.name.clone());
    let parents: Vec<String> = rec
        .all("FAMC")
        .filter_map(|f| site.records.get(f.value.as_str()))
        .flat_map(|fam| [fam.text("HUSB"), fam.text("WIFE")])
        .filter(|x| !x.is_empty())
        .map(str::to_owned)
        .collect();
    let siblings: Vec<String> = rec
        .all("FAMC")
        .filter_map(|f| site.records.get(f.value.as_str()))
        .flat_map(|fam| fam.all("CHIL").map(|c| c.value.clone()))
        .filter(|c| c != xref)
        .collect();
    let children: Vec<String> = rec
        .all("FAMS")
        .filter_map(|f| site.records.get(f.value.as_str()))
        .flat_map(|fam| fam.all("CHIL").map(|c| c.value.clone()))
        .collect();
    let groups = [
        ("Parents", parents),
        ("Brothers and sisters", siblings),
        ("Children", children),
    ]
    .into_iter()
    .filter(|(_, people)| !people.is_empty())
    .map(|(heading, people)| CardGroup {
        heading: heading.to_owned(),
        cards: cards(site, people.into_iter()),
    })
    .collect();
    LivingPage {
        id: xref.trim_matches('@').to_owned(),
        file: file_name(xref),
        name,
        // The person the site is compiled for also shows the birth year they agreed to.
        detail: super::LIVING_DETAIL.to_owned(),
        groups,
    }
}

/// The `<title>` and description: name, years and places, for searches.
fn head(site: &Site<'_>, xref: &str, name: &str) -> (String, String) {
    let Some(person) = site.tree.people.get(xref) else {
        return (
            name.to_owned(),
            format!("{name}: life events, family and sources."),
        );
    };
    let yrs = years(person);
    let title = if yrs.is_empty() {
        name.to_owned()
    } else {
        format!("{name} ({yrs})")
    };
    let place = |e: &Option<crate::tree::Event>| {
        e.as_ref()
            .map(|e| e.place.clone())
            .filter(|p| !p.is_empty())
    };
    let mut description = title.clone();
    if let Some(p) = place(&person.birth) {
        let _ = write!(description, ", born at {p}");
    }
    if let Some(p) = place(&person.death) {
        let _ = write!(description, ", died at {p}");
    }
    description.push_str(": life events, family and sources from the original records.");
    (title, description)
}

fn portrait(p: &super::scans::Scan) -> Portrait {
    Portrait {
        href: p.target(),
        src: p.web_path(),
        title: p.title.clone(),
        credit: p.credit.clone(),
    }
}

/// The full page of someone who has died. References are numbered in reading order: story,
/// family, facts, then the record as a whole.
pub fn page(
    site: &Site<'_>,
    rec: &Node,
    story_text: Option<&str>,
    open: Option<&str>,
) -> Result<PersonPage, String> {
    let xref = rec.xref.as_deref().unwrap_or("");
    let name = site
        .tree
        .people
        .get(xref)
        .map_or_else(String::new, |p| p.name.clone());
    let mut refs = Refs::new(&site.sources);
    let story = story_text
        .map(|s| story::blocks(s, &mut refs))
        .transpose()?;
    let family = family(site, rec, &mut refs);
    let facts = facts(rec, &mut refs);
    let other_records = match refs.cites(&rec.children) {
        Cites::Refs { numbers } => Some(numbers),
        Cites::Needed => None,
    };
    let open = open.map(|o| story::open_blocks(o, &mut refs)).transpose()?;
    // The name in the person's own language and script ("Γιώργος Παπαδόπουλος"), under the
    // heading: each NAME whose TYPE is OTHER with a language as its PHRASE.
    let native_names = rec
        .all("NAME")
        .filter(|n| {
            n.first("TYPE")
                .is_some_and(|t| t.value == "OTHER" && !t.text("PHRASE").is_empty())
        })
        .map(name_text)
        .collect();
    let (head_title, description) = head(site, xref, &name);
    Ok(PersonPage {
        id: xref.trim_matches('@').to_owned(),
        file: file_name(xref),
        head_title,
        description,
        unlinked: site.unlinked.contains(xref),
        native_names,
        infobox: infobox(site, rec, &name),
        households: super::household::links(site, rec),
        story,
        photographs: site.scans.photos_of(xref).iter().map(portrait).collect(),
        family,
        facts,
        open,
        other_records,
        descendants: descendants::tree(site, rec),
        records_html: site.scans.section(&refs.cited(), &site.sources),
        references: refs.references(),
        name,
    })
}
