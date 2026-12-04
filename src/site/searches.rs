//! Sources searched: `research/searches.md` lists every record set searched for the family,
//! with what it showed, including the searches that found nothing. The
//! page `people/searches.html` shows them by family line.

use super::view::search::{Named, Outcome, Search as SearchView, SearchGroup, SearchesPage};
use super::{Site, file_name};

/// A family line and the searches made for it.
#[derive(Debug, Default, PartialEq)]
pub struct Group {
    pub name: String,
    pub searches: Vec<Search>,
}

/// One record set searched, as written under a `### ` heading.
#[derive(Debug, Default, PartialEq)]
pub struct Search {
    pub title: String,
    pub place: Option<String>,
    pub years: Option<String>,
    pub people: Vec<String>,
    pub outcome: Outcome,
    /// The tree's sources that came from it.
    pub sources: Vec<String>,
    pub text: String,
}

/// The groups in the file, in its order. Text before the first `## ` is the file's own
/// introduction and is skipped.
pub fn parse(text: &str) -> Result<Vec<Group>, String> {
    let mut out: Vec<Group> = Vec::new();
    for line in text.lines() {
        if let Some(name) = line.strip_prefix("### ") {
            let group = out
                .last_mut()
                .ok_or_else(|| format!("searches: {name:?} comes before any family line"))?;
            group.searches.push(Search {
                title: name.trim().to_owned(),
                ..Search::default()
            });
            continue;
        }
        if let Some(name) = line.strip_prefix("## ") {
            out.push(Group {
                name: name.trim().to_owned(),
                searches: Vec::new(),
            });
            continue;
        }
        let Some(search) = out.last_mut().and_then(|g| g.searches.last_mut()) else {
            continue;
        };
        let line = line.trim();
        if let Some(v) = line.strip_prefix("where:") {
            search.place = Some(v.trim().to_owned()).filter(|v| !v.is_empty());
        } else if let Some(v) = line.strip_prefix("years:") {
            search.years = Some(v.trim().to_owned()).filter(|v| !v.is_empty());
        } else if let Some(v) = line.strip_prefix("people:") {
            search
                .people
                .extend(v.split_whitespace().map(str::to_owned));
        } else if let Some(v) = line.strip_prefix("result:") {
            let mut words = v.split_whitespace();
            search.outcome = match words.next() {
                Some("found") => Outcome::Found,
                Some("partly") => Outcome::Partly,
                Some("nothing") => Outcome::Nothing,
                other => {
                    return Err(format!(
                        "searches: {}: result {other:?} is not found, partly or nothing",
                        search.title
                    ));
                }
            };
            search.sources.extend(words.map(str::to_owned));
        } else if !line.is_empty() {
            if !search.text.is_empty() {
                search.text.push(' ');
            }
            search.text.push_str(line);
        }
    }
    Ok(out)
}

/// "Fjeld" as "fjeld", "Smith and Jones" as "smith-and-jones".
fn anchor(name: &str) -> String {
    let mut out = String::new();
    for c in name.chars().flat_map(char::to_lowercase) {
        if c.is_alphanumeric() {
            out.push(c);
        } else if !out.ends_with('-') {
            out.push('-');
        }
    }
    out.trim_matches('-').to_owned()
}

/// A person named in a search: a link for the dead, the name alone for the living.
fn person(site: &Site<'_>, xref: &str, title: &str) -> Result<Named, String> {
    let p = site
        .tree
        .people
        .get(xref)
        .ok_or_else(|| format!("searches: {xref} in {title:?} is not in the tree"))?;
    let href = (!site.living.contains(xref) && xref != site.root).then(|| file_name(xref));
    Ok(Named {
        name: p.name.clone(),
        href,
    })
}

/// The page's data: each search with its people and records named and linked.
pub fn view(site: &Site<'_>, groups: &[Group]) -> Result<SearchesPage, String> {
    let built = super::sources::with_pages(site);
    let mut out = Vec::new();
    for group in groups {
        let mut searches = Vec::new();
        for s in &group.searches {
            let people = s
                .people
                .iter()
                .map(|x| person(site, x, &s.title))
                .collect::<Result<Vec<_>, _>>()?;
            let records =
                s.sources
                    .iter()
                    .map(|x| {
                        let source = site.sources.get(x.as_str()).ok_or_else(|| {
                            format!("searches: {x} in {:?} is not a source", s.title)
                        })?;
                        // A compiled source has no page, so it is named, not linked.
                        Ok(Named {
                            name: source.text("TITL").to_owned(),
                            href: built.contains(x.as_str()).then(|| super::sources::file(x)),
                        })
                    })
                    .collect::<Result<Vec<_>, String>>()?;
            searches.push(SearchView {
                title: s.title.clone(),
                outcome: s.outcome,
                place: s.place.clone(),
                years: s.years.clone(),
                people,
                text: s.text.clone(),
                records,
            });
        }
        out.push(SearchGroup {
            name: group.name.clone(),
            anchor: anchor(&group.name),
            searches,
        });
    }
    Ok(SearchesPage { groups: out })
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn reads_lines_and_searches_in_order() {
        let text = "# Sources searched\nIntro.\n\n## Fjeld\n\n### Census, 1865\nwhere: Archive\nyears: 1865\npeople: @I1@ @I2@\nresult: partly @SR1@\n\nOne.\nTwo.\n\n## Smith and Jones\n\n### Index\nresult: nothing\n";
        let groups = parse(text).unwrap();
        expect_that!(groups.len(), eq(2));
        let s = &groups[0].searches[0];
        expect_that!(s.place.as_deref(), some(eq("Archive")));
        expect_that!(s.people, elements_are![eq("@I1@"), eq("@I2@")]);
        expect_that!(s.outcome, eq(Outcome::Partly));
        expect_that!(s.sources, elements_are![eq("@SR1@")]);
        expect_that!(s.text, eq("One. Two."));
        expect_that!(groups[1].searches[0].outcome, eq(Outcome::Nothing));
        expect_that!(anchor(&groups[1].name), eq("smith-and-jones"));
        expect_that!(parse("### Before a line\n"), err(anything()));
    }
}
