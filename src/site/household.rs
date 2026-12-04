//! One page per couple: the household's life from the records, in date order, every
//! line cited. Each event is told once, in the household where it happened; person pages link
//! here. The family's own story for a household, when written, stands above the facts
//! (`## @F...@` sections of `research/people/households.md`).

use super::person::{FACTS, date_of};
use super::refs::Refs;
use super::view::story::{
    CameFrom, Chapter as ChapterView, ChapterRow, HouseholdChild, HouseholdLink, HouseholdPage,
    HouseholdRef, StoryEntry, Who,
};
use super::{Site, story};
use crate::dates;
use crate::gedcom::Node;
use crate::places;

/// The file of a household page, inside `people/`.
pub(super) fn file(fam: &str) -> String {
    format!("family-{}.html", fam.trim_matches('@'))
}

/// Whether a family gets a page: a couple, neither of them living.
pub(super) fn has_page(site: &Site<'_>, fam: &Node) -> bool {
    let (h, w) = (fam.text("HUSB"), fam.text("WIFE"));
    !h.is_empty()
        && !w.is_empty()
        && !site.living.contains(h)
        && !site.living.contains(w)
        && site.records.contains_key(h)
        && site.records.contains_key(w)
}

/// "Hans Fjeld and Ingrid Olsdatter".
pub(super) fn title(site: &Site<'_>, fam: &Node) -> String {
    let name = |x: &str| {
        site.tree
            .people
            .get(x)
            .map_or_else(String::new, |p| p.name.clone())
    };
    format!("{} and {}", name(fam.text("HUSB")), name(fam.text("WIFE")))
}

fn word(fact: &Node) -> String {
    let base = FACTS
        .iter()
        .find(|(t, _)| *t == fact.tag)
        .map_or("Event", |(_, w)| *w);
    match fact.text("TYPE") {
        t if fact.tag == "EVEN" && !t.is_empty() => t.to_owned(),
        _ => base.to_owned(),
    }
}

struct Row<'a> {
    year: i32,
    order: u8,
    who: Who,
    fact: &'a Node,
    what: String,
}

/// A link to the household page of `fam`.
fn household_ref(site: &Site<'_>, xref: &str, fam: &Node) -> HouseholdRef {
    HouseholdRef {
        file: file(xref),
        title: title(site, fam),
    }
}

/// The household page's data. References are numbered in reading order: the story, then each
/// chapter's text and events.
pub fn page(
    site: &Site<'_>,
    fam: &Node,
    story_text: Option<&str>,
) -> Result<HouseholdPage, String> {
    let xref = fam.xref.as_deref().unwrap_or("");
    let (husband, wife) = (fam.text("HUSB"), fam.text("WIFE"));
    let heading = title(site, fam);
    let mut refs = Refs::new(&site.sources);
    // The family's text: before any `### Place` heading it is the whole household's story; under
    // one, it belongs to the chapter of that place.
    let (intro, parts) = split_story(story_text.unwrap_or(""));
    let story = if intro.trim().is_empty() {
        None
    } else {
        Some(story::blocks(intro, &mut refs)?)
    };
    let mut rows = timeline(site, fam);
    rows.sort_by_key(|r| (r.year, r.order));
    // Where each of them came from: their parents' households.
    let mut came_from = Vec::new();
    for parent in [husband, wife] {
        if let Some(rec) = site.records.get(parent)
            && let Some(famc) = rec.first("FAMC")
            && let Some(pf) = site.records.get(famc.value.as_str())
            && has_page(site, pf)
        {
            came_from.push(CameFrom {
                person: site.link_view(parent),
                household: household_ref(site, &famc.value, pf),
            });
        }
    }
    let chapters = chapter_views(&rows, &parts, &mut refs)?;
    let children: Vec<&str> = fam.all("CHIL").map(|c| c.value.as_str()).collect();
    Ok(HouseholdPage {
        id: xref.trim_matches('@').to_owned(),
        file: file(xref),
        description: format!("The household of {heading}, from the records."),
        title: heading,
        husband: site.link_view(husband),
        wife: site.link_view(wife),
        story,
        came_from,
        chapters,
        children: children_list(site, &children),
        records_html: site.scans.section(&refs.cited(), &site.sources),
        references: refs.references(),
    })
}

/// Each chapter: its heading, the family's text for it when written, then its events with their
/// sources.
fn chapter_views(
    rows: &[Row<'_>],
    parts: &[(String, String)],
    refs: &mut Refs<'_>,
) -> Result<Vec<ChapterView>, String> {
    let mut out = Vec::new();
    for ch in chapters(rows) {
        let years = if ch.first == 0 {
            String::new()
        } else if ch.first == ch.last {
            ch.first.to_string()
        } else {
            format!("{}–{}", ch.first, ch.last)
        };
        let story = parts
            .iter()
            .find(|(h, _)| h.eq_ignore_ascii_case(&ch.place))
            .map(|(_, text)| story::blocks(text, refs))
            .transpose()?;
        let rows = ch
            .rows
            .iter()
            .map(|r| {
                let detail = r.fact.value.trim();
                ChapterRow {
                    date: date_of(r.fact),
                    who: r.who.clone(),
                    what: if detail.is_empty() || detail == "Y" {
                        r.what.clone()
                    } else {
                        format!("{}: {detail}", r.what)
                    },
                    place: places::describe(r.fact),
                    cites: refs.cites(&r.fact.children),
                }
            })
            .collect();
        out.push(ChapterView {
            place: ch.place,
            years,
            story,
            rows,
        });
    }
    Ok(out)
}

/// `### Heading` sections of a household story, after the text that comes before them.
fn split_story(text: &str) -> (&str, Vec<(String, String)>) {
    let Some(at) = text
        .find("### ")
        .filter(|&i| i == 0 || text[..i].ends_with('\n'))
    else {
        return (text, Vec::new());
    };
    let mut parts: Vec<(String, String)> = Vec::new();
    for line in text[at..].lines() {
        if let Some(head) = line.strip_prefix("### ") {
            parts.push((head.trim().to_owned(), String::new()));
        } else if let Some((_, body)) = parts.last_mut() {
            body.push_str(line);
            body.push('\n');
        }
    }
    (&text[..at], parts)
}

struct Chapter<'r, 'a> {
    place: String,
    first: i32,
    last: i32,
    rows: Vec<&'r Row<'a>>,
}

/// Countries say too little to tell one home from the next.
const COUNTRIES: &[&str] = &[
    "england",
    "scotland",
    "wales",
    "united states",
    "usa",
    "sweden",
    "sverige",
    "norway",
    "norge",
    "germany",
    "deutschland",
    "bundesrepublik deutschland",
    "canada",
    "ireland",
];

fn place_parts(place: &str) -> Vec<String> {
    place
        .split(',')
        .map(|c| {
            c.trim()
                .trim_start_matches(|ch: char| ch.is_ascii_digit() || ch == ' ')
                .to_lowercase()
        })
        .filter(|c| !c.is_empty() && !COUNTRIES.contains(&c.as_str()))
        .collect()
}

/// The events grouped by where the household lived: a new chapter starts when an event's place
/// shares nothing with the chapter's places. An event with no place, or only a country, stays in
/// the chapter it falls in.
fn chapters<'r, 'a>(rows: &'r [Row<'a>]) -> Vec<Chapter<'r, 'a>> {
    let mut out: Vec<(Vec<String>, Chapter<'r, 'a>)> = Vec::new();
    for r in rows {
        let parts = place_parts(&places::describe(r.fact));
        let year = (r.year != i32::MIN && r.year != i32::MAX).then_some(r.year);
        let same = out
            .last()
            .is_some_and(|(seen, _)| parts.is_empty() || parts.iter().any(|p| seen.contains(p)));
        if !same {
            let name = places::describe(r.fact)
                .split(',')
                .map(|c| {
                    c.trim()
                        .trim_start_matches(|ch: char| ch.is_ascii_digit() || ch == ' ')
                })
                .find(|c| !c.is_empty())
                .unwrap_or("Where not recorded")
                .to_owned();
            out.push((
                Vec::new(),
                Chapter {
                    place: name,
                    first: year.unwrap_or(0),
                    last: year.unwrap_or(0),
                    rows: Vec::new(),
                },
            ));
        }
        if let Some((seen, ch)) = out.last_mut() {
            seen.extend(parts);
            if let Some(y) = year {
                if ch.first == 0 || y < ch.first {
                    ch.first = y;
                }
                ch.last = ch.last.max(y);
            }
            ch.rows.push(r);
        }
    }
    out.into_iter().map(|(_, ch)| ch).collect()
}

/// The household's events: the marriage, the children's births (and deaths of those who never
/// married), and the couple's own facts while the household lasted, then their deaths.
fn timeline<'a>(site: &Site<'a>, fam: &'a Node) -> Vec<Row<'a>> {
    let (husband, wife) = (fam.text("HUSB"), fam.text("WIFE"));
    let children: Vec<&str> = fam.all("CHIL").map(|c| c.value.as_str()).collect();
    let mut rows: Vec<Row<'_>> = Vec::new();
    let year_of = |n: &Node| dates::year_range(n.text("DATE")).map(crate::dates::YearRange::mid);
    if let Some(marr) = fam.first("MARR") {
        rows.push(Row {
            year: year_of(marr).unwrap_or(i32::MIN),
            order: 0,
            who: Who::Both,
            fact: marr,
            what: "Married".to_owned(),
        });
    }
    // The span of the household: from the marriage (or the first child) to the later death.
    let mut start = fam.first("MARR").and_then(year_of);
    let mut end = None::<i32>;
    for parent in [husband, wife] {
        if let Some(rec) = site.records.get(parent) {
            let died = rec.first("DEAT").and_then(year_of);
            end = match (end, died) {
                (Some(a), Some(b)) => Some(a.max(b)),
                (a, b) => a.or(b),
            };
        }
    }
    for c in &children {
        if site.living.contains(c) {
            continue;
        }
        let Some(rec) = site.records.get(c) else {
            continue;
        };
        let birth = rec
            .first("BIRT")
            .or_else(|| rec.first("BAPM"))
            .or_else(|| rec.first("CHR"));
        if let Some(b) = birth {
            let y = year_of(b);
            start = match (start, y) {
                (Some(a), Some(b)) => Some(a.min(b)),
                (a, b) => a.or(b),
            };
            rows.push(Row {
                year: y.unwrap_or(i32::MAX),
                order: 1,
                who: Who::Person {
                    person: site.link_view(c),
                },
                fact: b,
                what: if b.tag == "BIRT" { "Born" } else { "Baptised" }.to_owned(),
            });
        }
        // A child who died before marrying is part of this household's story.
        if rec.first("FAMS").is_none()
            && let Some(d) = rec.first("DEAT")
        {
            rows.push(Row {
                year: year_of(d).unwrap_or(i32::MAX),
                order: 3,
                who: Who::Person {
                    person: site.link_view(c),
                },
                fact: d,
                what: "Died".to_owned(),
            });
        }
    }
    let within = |y: Option<i32>| match (y, start, end) {
        (Some(year), Some(first), Some(last)) => year >= first && year <= last,
        (Some(year), Some(first), None) => year >= first,
        _ => false,
    };
    for parent in [husband, wife] {
        let Some(rec) = site.records.get(parent) else {
            continue;
        };
        for (tag, _) in FACTS {
            if matches!(*tag, "BIRT" | "CHR" | "BAPM" | "CONF" | "TITL") {
                continue;
            }
            for fact in rec.all(tag) {
                let y = year_of(fact);
                let late = matches!(*tag, "DEAT" | "BURI" | "CREM" | "PROB" | "WILL");
                if !late && !within(y) {
                    continue;
                }
                rows.push(Row {
                    year: y.unwrap_or(i32::MAX),
                    order: if late { 4 } else { 2 },
                    who: Who::Person {
                        person: site.link_view(parent),
                    },
                    fact,
                    what: word(fact),
                });
            }
        }
    }
    rows
}

/// The children, oldest first, each with the households they made that have a page.
fn children_list(site: &Site<'_>, children: &[&str]) -> Vec<HouseholdChild> {
    let mut children = children.to_vec();
    children.sort_by_key(|c| {
        site.tree
            .people
            .get(*c)
            .and_then(crate::tree::Person::born)
            .map_or(i32::MAX, crate::dates::YearRange::mid)
    });
    children
        .into_iter()
        .map(|c| HouseholdChild {
            person: site.link_view(c),
            households: site
                .records
                .get(c)
                .map(|r| {
                    r.all("FAMS")
                        .filter_map(|f| site.records.get(f.value.as_str()).map(|n| (f, n)))
                        .filter(|(_, n)| has_page(site, n))
                        .map(|(f, n)| household_ref(site, &f.value, n))
                        .collect()
                })
                .unwrap_or_default(),
        })
        .collect()
}

/// The households a person page links to: the one the person grew up in and their own.
pub(super) fn links(site: &Site<'_>, rec: &Node) -> Vec<HouseholdLink> {
    let mut out = Vec::new();
    for (tag, word) in [("FAMC", "Grew up in"), ("FAMS", "Household")] {
        for f in rec.all(tag) {
            if let Some(n) = site.records.get(f.value.as_str())
                && has_page(site, n)
            {
                out.push(HouseholdLink {
                    word: word.to_owned(),
                    file: file(&f.value),
                    title: title(site, n),
                });
            }
        }
    }
    out
}

/// Every household page, those with a written story first, then the root's own lines by
/// Ahnentafel number, then the rest by name.
pub(super) fn index(
    site: &Site<'_>,
    records: &[Node],
    stories: &std::collections::BTreeMap<String, String>,
) -> Vec<StoryEntry> {
    let mut rows: Vec<(bool, u128, String, String)> = records
        .iter()
        .filter(|r| r.tag == "FAM" && has_page(site, r))
        .filter_map(|r| {
            let xref = r.xref.as_deref()?;
            let number = site
                .ahnentafel
                .get(r.text("HUSB"))
                .and_then(|n| n.iter().min().copied())
                .unwrap_or(u128::MAX);
            Some((
                !stories.contains_key(xref),
                number,
                title(site, r),
                xref.to_owned(),
            ))
        })
        .collect();
    rows.sort();
    rows.into_iter()
        .map(|(todo, _, title, xref)| StoryEntry {
            file: file(&xref),
            title,
            written: !todo,
        })
        .collect()
}
