//! The homepage's generated sections: the family lines and the stories. Both come from the
//! tree and the research files, so they grow with the research instead of being rewritten.

use std::collections::{BTreeMap, BTreeSet};

use super::person::label;
use super::view::{Generated, HomeData, Label, LineCard, LinePage, LineStep, StoryCard};
use super::{Site, file_name, years};
use crate::places;

/// Ahnentafel numbers whose paternal lines the homepage shows: the great-grandparents.
const LINE_STARTS: std::ops::Range<u128> = 8..16;

/// A person's surname from their NAME (`Hans Olsen /Fjeld/`): its last word, without a
/// bracketed variant ("Tollefsrud (or Tolefsrud)"), or "" when it has none. A patronymic written into
/// the surname field ("Jonson Fjeild") leaves the farm name.
fn surname(site: &Site<'_>, xref: &str) -> String {
    let field = site
        .records
        .get(xref)
        .and_then(|r| r.first("NAME"))
        .and_then(|n| n.value.split('/').nth(1))
        .unwrap_or("");
    let field = field.split('(').next().unwrap_or("");
    field.split_whitespace().last().unwrap_or("").to_owned()
}

/// Spellings of one name compare equal: Fjeld, Fjehld and Fjeild; Strøm and Strøem.
fn same_name(a: &str, b: &str) -> bool {
    let key = |s: &str| {
        let mut out = String::new();
        for c in s.to_lowercase().chars() {
            let c = match c {
                'ø' | 'ö' => 'o',
                'æ' | 'ä' => 'e',
                'å' => 'a',
                other => other,
            };
            if c == 'h' && !out.is_empty() {
                continue;
            }
            out.push(c);
        }
        out.replace("ei", "e").replace("oe", "o")
    };
    key(a) == key(b)
}

/// Where a person was born or baptised, as written.
fn birthplace(site: &Site<'_>, xref: &str) -> String {
    site.records
        .get(xref)
        .and_then(|rec| {
            ["BIRT", "CHR", "BAPM"]
                .iter()
                .flat_map(|t| rec.all(t))
                .map(places::describe)
                .find(|p| !p.is_empty())
        })
        .unwrap_or_default()
}

/// From `start`, father after father: the people, youngest first, and the label of each link.
fn paternal_line<'a>(site: &Site<'a>, start: &'a str) -> (Vec<&'a str>, Vec<&'static str>) {
    let mut people = vec![start];
    let mut labels = Vec::new();
    let mut seen = BTreeSet::from([start]);
    let mut current = start;
    while let Some(famc) = site.records.get(current).and_then(|r| r.first("FAMC")) {
        let Some(father) = site
            .records
            .get(famc.value.as_str())
            .and_then(|f| f.first("HUSB"))
            .map(|h| h.value.as_str())
        else {
            break;
        };
        if !seen.insert(father) || !site.records.contains_key(father) {
            break;
        }
        labels.push(label(famc, "FATH"));
        people.push(father);
        current = father;
    }
    (people, labels)
}

/// One family line: the people from the great-grandparent up to the earliest known father,
/// and the label of each link between them.
struct Line<'a> {
    people: Vec<&'a str>,
    labels: Vec<&'static str>,
    names: Vec<String>,
}

impl Line<'_> {
    fn file(&self) -> String {
        format!(
            "line-{}",
            file_name(self.people.last().copied().unwrap_or(""))
        )
    }
}

fn lines<'a>(site: &Site<'a>) -> Vec<Line<'a>> {
    let mut by_number: BTreeMap<u128, &str> = BTreeMap::new();
    for (xref, numbers) in &site.ahnentafel {
        for n in numbers {
            if let Some(key) = site.records.get_key_value(xref.as_str()).map(|(k, _)| *k) {
                by_number.entry(*n).or_insert(key);
            }
        }
    }
    let mut out = Vec::new();
    for n in LINE_STARTS {
        let Some(start) = by_number.get(&n) else {
            continue;
        };
        if site.living.contains(*start) {
            continue;
        }
        let (mut people, mut labels) = paternal_line(site, start);
        // A great-grandfather with no known father still ends a line: count it from his son,
        // the grandparent, so the surname gets its card (n is even for a father: his child is n/2).
        if people.len() < 2
            && n % 2 == 0
            && let Some(child) = by_number.get(&(n / 2))
        {
            (people, labels) = paternal_line(site, child);
        }
        let mut names: Vec<String> = Vec::new();
        for p in &people {
            let s = surname(site, p);
            if !s.is_empty() && !names.iter().any(|n| same_name(n, &s)) {
                names.push(s);
            }
        }
        if names.is_empty() || people.len() < 2 {
            continue;
        }
        out.push(Line {
            people,
            labels,
            names,
        });
    }
    out.sort_by_key(|l| std::cmp::Reverse(l.people.len()));
    out
}

/// One card per great-grandparent's paternal line, the longest first, each opening the
/// line's own page.
pub fn line_cards(site: &Site<'_>) -> Vec<LineCard> {
    let mut out = Vec::new();
    let mut used = BTreeSet::new();
    for line in lines(site) {
        let earliest = line.people.last().copied().unwrap_or("");
        let Some(person) = site.tree.people.get(earliest) else {
            continue;
        };
        let proven = line.labels.iter().filter(|l| **l == "proven").count();
        let yrs = years(person);
        let back_to = if yrs.is_empty() {
            person.name.clone()
        } else {
            format!("{} ({yrs})", person.name)
        };
        let proof = if proven == 0 {
            "From compiled trees, not yet checked against records.".to_owned()
        } else {
            format!("{proven} of {} links proven.", line.labels.len())
        };
        // The most recent person in the line with a portrait not already on another card
        // (a couple's photo is the portrait of both, and both may start a line).
        let picture = line
            .people
            .iter()
            .find(|x| {
                site.scans
                    .portrait_of(x)
                    .is_some_and(|s| used.insert(s.path.clone()))
            })
            .and_then(|x| picture(site, x, ""));
        out.push(LineCard {
            file: line.file(),
            picture,
            surname: line.names[0].clone(),
            surnames: line.names.join(", "),
            generations: u32::try_from(line.people.len()).unwrap_or(u32::MAX),
            back_to,
            proof,
            links: line.labels.iter().rev().map(|l| label_of(l)).collect(),
        });
    }
    out
}

fn label_of(word: &str) -> Label {
    match word {
        "proven" => Label::Proven,
        "supported" => Label::Supported,
        "traditional" => Label::Traditional,
        _ => Label::Open,
    }
}

/// Each line's page: the generations from the earliest father down, with the label of each
/// link and where each was born.
pub fn line_page_views(site: &Site<'_>) -> Vec<LinePage> {
    let mut pages = Vec::new();
    for line in lines(site) {
        let n = line.people.len();
        let steps = line
            .people
            .iter()
            .rev()
            .enumerate()
            .filter_map(|(i, xref)| {
                Some(LineStep {
                    person: site.link_view(xref)?,
                    place: birthplace(site, xref),
                    // The link from this man to his son, the next generation down.
                    father_of: (i + 1 < n).then(|| label_of(line.labels[n - 2 - i])),
                })
            })
            .collect();
        let Some(youngest) = site.link_view(line.people[0]) else {
            continue;
        };
        pages.push(LinePage {
            file: line.file(),
            title: format!("The {} line", line.names[0]),
            youngest,
            surnames: line.names.join(", "),
            steps,
        });
    }
    pages
}

/// A story's opening as plain text, cut at a word near `max` characters.
fn opening(story: &str, max: usize) -> String {
    let first = story.split("\n\n").next().unwrap_or("");
    let mut plain = String::new();
    let mut rest = first;
    // Drop source references, keep link text, drop emphasis marks.
    while let Some(i) = rest.find('[') {
        plain.push_str(&rest[..i]);
        let after = &rest[i + 1..];
        let Some(close) = after.find(']') else {
            rest = after;
            break;
        };
        let inner = &after[..close];
        let tail = &after[close + 1..];
        if !inner.starts_with('@') {
            plain.push_str(inner);
        }
        rest = tail
            .strip_prefix('(')
            .and_then(|t| t.find(')').map(|j| &t[j + 1..]))
            .unwrap_or(tail);
    }
    plain.push_str(rest);
    let plain = plain.replace('*', "").replace(" .", ".").replace(" ,", ",");
    let plain = plain.split_whitespace().collect::<Vec<_>>().join(" ");
    if plain.chars().count() <= max {
        return plain;
    }
    let cut: String = plain.chars().take(max).collect();
    let cut = cut.rsplit_once(' ').map_or(cut.as_str(), |(a, _)| a);
    format!("{} …", cut.trim_end_matches([',', ';', ':']))
}

/// A story worth a place on the homepage runs to a few paragraphs: a life, or a year of one,
/// told from the records. Shorter openings stay on the person's page.
const STORY_MIN_CHARS: usize = 1500;

/// A card's picture, from the site root: the person's portrait, else the first image of a
/// record their story cites, so each story opens on a face or a page of its evidence.
fn picture(site: &Site<'_>, xref: &str, story: &str) -> Option<String> {
    let scan = site.scans.portrait_of(xref).or_else(|| {
        story
            .split("[@")
            .skip(1)
            .filter_map(|rest| rest.split_once("@]").map(|(id, _)| format!("@{id}@")))
            .find_map(|source| site.scans.of(&source).first())
    });
    scan.map(super::scans::Scan::web_path)
}

/// One card per person with a full story, oldest first.
pub fn story_cards(site: &Site<'_>, stories: &BTreeMap<String, String>) -> Vec<StoryCard> {
    let mut cards: Vec<(i32, StoryCard)> = Vec::new();
    for (xref, story) in stories {
        if site.living.contains(xref.as_str()) || story.trim().chars().count() < STORY_MIN_CHARS {
            continue;
        }
        let Some(person) = site.tree.people.get(xref.as_str()) else {
            continue;
        };
        let born = person.born().map_or(i32::MAX, |r| r.low);
        cards.push((
            born,
            StoryCard {
                file: file_name(xref),
                picture: picture(site, xref, story),
                name: person.name.clone(),
                years: years(person),
                opening: opening(story, 160),
            },
        ));
    }
    cards.sort_by_key(|c| c.0);
    cards.into_iter().map(|(_, c)| c).collect()
}

/// The homepage, the region pages, the line pages and the finds, as `gedcheck export` writes
/// them for the Astro site.
pub fn data(site: &Site<'_>, opts: &super::Options<'_>) -> Result<HomeData, String> {
    let finds = super::finds::parse(opts.finds.unwrap_or_default())?;
    let header = opts.header;
    let mut filled = Vec::new();
    if let Some(page) = opts.home {
        let mut sections = Vec::new();
        // With no finds the homepage keeps the section as written.
        if !finds.is_empty() {
            sections.push((
                "finds",
                Generated::Finds {
                    cards: super::finds::card_views(site, &finds, 6)?,
                },
            ));
        }
        sections.push((
            "lines",
            Generated::Lines {
                cards: line_cards(site),
            },
        ));
        sections.push((
            "stories",
            Generated::Stories {
                cards: story_cards(site, opts.stories),
            },
        ));
        filled.push(super::lines::split("index.html", page, header, sections)?);
    }
    for (page, region) in opts.region_pages {
        let rows = super::lines::immigrant_rows(site, region);
        filled.push(super::lines::split(
            &region.page,
            page,
            header,
            vec![("immigrants", Generated::Immigrants { rows })],
        )?);
    }
    Ok(HomeData {
        filled,
        lines: line_page_views(site),
        finds: super::finds::card_views(site, &finds, usize::MAX)?,
        find_pages: super::finds::page_views(site, &finds)?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn openings_are_plain_text_cut_at_a_word() {
        expect_that!(
            opening(
                "He was *confirmed* in [Valle](https://x) in 1809 [@SR298@]. More.\n\nNext.",
                200
            ),
            eq("He was confirmed in Valle in 1809. More.")
        );
        expect_that!(opening("one two three four", 10), eq("one two …"));
        expect_that!(same_name("Fjehld", "Fjeild"), eq(true));
        expect_that!(same_name("Strøem", "Strøm"), eq(true));
        expect_that!(same_name("Example", "Fjeld"), eq(false));
    }
}
