//! Generated sections of the hand-written line pages. A page marks a section with
//! `<!-- generated:NAME -->` and `<!-- /generated:NAME -->`; the build replaces what is between.

use std::collections::{BTreeMap, VecDeque};

use super::Site;
use super::html::escape;
use super::person::{date_of, link_label};
use super::view::{FilledPage, Generated, ImmigrantRow, Label, PagePart};
use crate::config::RegionPage;
use crate::places;

/// A hand-written page as `fill` and `with_shared_header` build it, split into its own HTML
/// and the named sections the build fills. Text between a section's markers is dropped.
pub fn split(
    path: &str,
    page: &str,
    header: &str,
    sections: Vec<(&str, Generated)>,
) -> Result<FilledPage, String> {
    let page = super::with_shared_header(path, page, header);
    let mut found = Vec::new();
    for (name, section) in sections {
        let start = format!("<!-- generated:{name} -->");
        let end = format!("<!-- /generated:{name} -->");
        let (Some(a), Some(b)) = (page.find(&start), page.find(&end)) else {
            return Err(format!("the page has no {start} ... {end} section"));
        };
        let a = a + start.len();
        if b < a {
            return Err(format!("{end} comes before {start}"));
        }
        found.push((a, b, section));
    }
    found.sort_by_key(|f| f.0);
    let mut parts = Vec::new();
    let mut at = 0;
    for (a, b, section) in found {
        if a < at {
            return Err(format!("{path}: generated sections overlap"));
        }
        parts.push(PagePart::Html {
            html: format!("{}\n", &page[at..a]),
        });
        parts.push(PagePart::Generated { section });
        at = b;
    }
    parts.push(PagePart::Html {
        html: page[at..].to_owned(),
    });
    Ok(FilledPage {
        path: path.to_owned(),
        parts,
    })
}

/// Each ancestor of `root` (following first parent families), with the child they were reached
/// from and the parent's role (FATH or MOTH).
fn ancestors<'a>(site: &Site<'a>, root: &'a str) -> BTreeMap<&'a str, (&'a str, &'static str)> {
    let mut out = BTreeMap::new();
    let mut queue = VecDeque::from([root]);
    while let Some(child) = queue.pop_front() {
        let Some(rec) = site.records.get(child) else {
            continue;
        };
        let Some(fam) = rec
            .first("FAMC")
            .and_then(|f| site.records.get(f.value.as_str()))
        else {
            continue;
        };
        for (tag, role) in [("HUSB", "FATH"), ("WIFE", "MOTH")] {
            let Some(parent) = fam.first(tag).map(|p| p.value.as_str()) else {
                continue;
            };
            if !out.contains_key(parent) {
                out.insert(parent, (child, role));
                queue.push_back(parent);
            }
        }
    }
    out
}

/// Rows for the immigrants on the region's lines, earliest born first: ancestors born outside the
/// region who died in it.
pub fn immigrant_rows(site: &Site<'_>, region: &RegionPage) -> Vec<ImmigrantRow> {
    // Person to the lines they are on and how they were reached from the first of them.
    let mut found: BTreeMap<&str, (Vec<&str>, &str, &'static str)> = BTreeMap::new();
    for line in &region.lines {
        for (xref, (child, role)) in ancestors(site, &line.root) {
            found
                .entry(xref)
                .or_insert_with(|| (Vec::new(), child, role))
                .0
                .push(line.name.as_str());
        }
    }
    let mut rows: Vec<(i32, String, ImmigrantRow)> = Vec::new();
    for (xref, (on_lines, child, role)) in found {
        let Some(rec) = site.records.get(xref) else {
            continue;
        };
        // The first of the events that has a place: a baptism stands in for a birth with no
        // place, a burial for a death.
        let placed = |tags: &[&'static str]| {
            tags.iter()
                .flat_map(|t| rec.all(t))
                .find(|e| !places::describe(e).is_empty())
        };
        let (Some(birth), Some(death)) =
            (placed(&["BIRT", "CHR", "BAPM"]), placed(&["DEAT", "BURI"]))
        else {
            continue;
        };
        let (born_at, died_at) = (places::describe(birth), places::describe(death));
        if region.contains(&born_at) || !region.contains(&died_at) {
            continue;
        }
        let link_label = site
            .records
            .get(child)
            .and_then(|c| c.all("FAMC").next())
            .map_or(Label::Open, |famc| link_label(famc, role));
        let year = site
            .tree
            .people
            .get(xref)
            .and_then(crate::tree::Person::born)
            .map_or(i32::MAX, |r| r.low);
        let Some(person) = site.link_view(xref) else {
            continue;
        };
        let line_names = on_lines.join(", ");
        rows.push((
            year,
            line_names.clone(),
            ImmigrantRow {
                lines: line_names,
                person,
                born: date_of(birth),
                born_at,
                died: date_of(death),
                died_at,
                label: link_label,
            },
        ));
    }
    // Ties fall to the row as written, as they always have.
    rows.sort_by_cached_key(|(year, names, row)| (*year, names.clone(), row_html(row)));
    rows.into_iter().map(|(_, _, r)| r).collect()
}

/// One row of the table. Person links go from the site root into `people/`.
fn row_html(r: &ImmigrantRow) -> String {
    let l = r.label.as_str();
    format!(
        "<tr><td>{}</td><td>{}</td><td>{}</td><td>{}</td><td>{}</td><td>{}</td>\
         <td><span class=\"label label-{l}\">{l}</span></td></tr>",
        escape(&r.lines),
        super::link_html(&r.person, "people/"),
        escape(&r.born),
        escape(&r.born_at),
        escape(&r.died),
        escape(&r.died_at),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn splits_a_page_at_its_generated_sections_with_the_shared_header() {
        let page = "<!doctype html>\n<header class=\"site-header\">old</header>\n<p>Intro.</p>\n\
                    <!-- generated:b -->\nstale\n<!-- /generated:b -->\n<p>Mid.</p>\n\
                    <!-- generated:a -->\n<!-- /generated:a -->\n<p>End.</p>\n";
        let header =
            "<header class=\"site-header\"><a href=\"{root}index.html\">Home</a></header>\n";
        let filled = split(
            "index.html",
            page,
            header,
            vec![
                ("a", Generated::Lines { cards: Vec::new() }),
                ("b", Generated::Stories { cards: Vec::new() }),
            ],
        )
        .unwrap();
        let kinds: Vec<String> = filled
            .parts
            .iter()
            .map(|p| match p {
                PagePart::Html { html } => html.clone(),
                PagePart::Generated { section } => match section {
                    Generated::Stories { .. } => "[stories]".to_owned(),
                    Generated::Lines { .. } => "[lines]".to_owned(),
                    _ => "[other]".to_owned(),
                },
            })
            .collect();
        expect_that!(
            kinds.concat(),
            eq(
                "<!doctype html>\n<header class=\"site-header\"><a href=\"index.html\">Home</a></header>\n\
                <p>Intro.</p>\n<!-- generated:b -->\n[stories]<!-- /generated:b -->\n<p>Mid.</p>\n\
                <!-- generated:a -->\n[lines]<!-- /generated:a -->\n<p>End.</p>\n"
            )
        );
        expect_that!(
            split(
                "x.html",
                page,
                header,
                vec![("c", Generated::Lines { cards: Vec::new() })]
            ),
            err(contains_substring("no <!-- generated:c -->"))
        );
    }
}
