//! Latest finds: `research/finds.md` holds hand-picked finds, newest first. The homepage
//! shows the newest few as picture cards; `people/finds.html` lists them all.

use super::view::{FindAbout, FindCard, FindPage, FindPicture, SourceLink};
use super::{Site, file_name};

/// One find as written in `research/finds.md`.
#[derive(Debug, Default, PartialEq)]
pub struct Find {
    pub date: String,
    pub headline: String,
    pub person: Option<String>,
    pub link: Option<String>,
    pub picture: Option<String>,
    pub text: String,
    /// The sources the find rests on (`records: @SR1@ @SR2@`), listed under the card.
    pub records: Vec<String>,
}

/// The finds in the file, in its order. Text before the first `## ` heading is the file's own
/// introduction and is skipped.
pub fn parse(text: &str) -> Result<Vec<Find>, String> {
    let mut out: Vec<Find> = Vec::new();
    for line in text.lines() {
        if let Some(head) = line.strip_prefix("## ") {
            let (date, headline) = head
                .split_once(": ")
                .ok_or_else(|| format!("finds: {head:?} is not \"YYYY-MM-DD: Headline\""))?;
            if date.len() != 10 || !date.chars().all(|c| c.is_ascii_digit() || c == '-') {
                return Err(format!("finds: {date:?} is not a date"));
            }
            out.push(Find {
                date: date.to_owned(),
                headline: headline.trim().to_owned(),
                ..Find::default()
            });
            continue;
        }
        let Some(find) = out.last_mut() else {
            continue;
        };
        let line = line.trim();
        if let Some(v) = line.strip_prefix("person:") {
            find.person = Some(v.trim().to_owned());
        } else if let Some(v) = line.strip_prefix("link:") {
            find.link = Some(v.trim().to_owned());
        } else if let Some(v) = line.strip_prefix("records:") {
            find.records.extend(v.split_whitespace().map(str::to_owned));
        } else if let Some(v) = line.strip_prefix("picture:") {
            find.picture = Some(v.trim().to_owned());
        } else if !line.is_empty() {
            if !find.text.is_empty() {
                find.text.push(' ');
            }
            find.text.push_str(line);
        }
    }
    Ok(out)
}

/// "2026-12-01" as "1 December 2026".
fn long_date(date: &str) -> String {
    const MONTHS: [&str; 12] = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ];
    let mut parts = date.split('-');
    let (Some(y), Some(m), Some(d)) = (parts.next(), parts.next(), parts.next()) else {
        return date.to_owned();
    };
    let month = m
        .parse::<usize>()
        .ok()
        .and_then(|m| MONTHS.get(m.wrapping_sub(1)));
    match (d.parse::<u32>(), month) {
        (Ok(d), Some(month)) => format!("{d} {month} {y}"),
        _ => date.to_owned(),
    }
}

/// The newest `limit` finds as picture cards, with paths from the site root.
pub fn card_views(site: &Site<'_>, finds: &[Find], limit: usize) -> Result<Vec<FindCard>, String> {
    let mut out = Vec::new();
    for find in finds.iter().take(limit) {
        let target = target(site, find, "")?;
        let href = if find.records.is_empty() {
            target
        } else {
            format!("people/{}", page_name(find))
        };
        let picture = match find.picture.as_deref() {
            None => None,
            Some("portrait") => {
                let xref = find.person.as_deref().unwrap_or_default();
                Some(
                    site.scans
                        .portrait_of(xref)
                        .ok_or_else(|| format!("finds: {} has no portrait", find.headline))?,
                )
            }
            Some(source) => Some(
                site.scans
                    .of(source)
                    .first()
                    .ok_or_else(|| format!("finds: {source} has no image to show"))?,
            ),
        };
        out.push(FindCard {
            href,
            picture: picture.map(super::scans::Scan::web_path),
            date: long_date(&find.date),
            headline: find.headline.clone(),
            unlinked: is_unlinked(site, find),
            text: find.text.clone(),
        });
    }
    Ok(out)
}

fn is_unlinked(site: &Site<'_>, find: &Find) -> bool {
    find.person
        .as_deref()
        .is_some_and(|x| site.unlinked.contains(x))
}

/// Where a find is about: the person's page or its link, checked.
fn target(site: &Site<'_>, find: &Find, root: &str) -> Result<String, String> {
    match (&find.person, &find.link) {
        (Some(xref), _) => {
            if !site.tree.people.contains_key(xref.as_str()) {
                return Err(format!("finds: {} is not in the tree", find.headline));
            }
            if site.living.contains(xref.as_str()) || xref == site.root {
                return Err(format!("finds: {} is about someone living", find.headline));
            }
            Ok(format!("{root}people/{}", file_name(xref)))
        }
        (None, Some(link)) => Ok(format!("{root}{link}")),
        (None, None) => Err(format!("finds: {} links nowhere", find.headline)),
    }
}

/// A find's own page: "find-2025-06-14-the-mill-on-the-river.html".
pub fn page_name(find: &Find) -> String {
    let mut slug = String::new();
    for c in find.headline.chars().flat_map(char::to_lowercase) {
        if c.is_ascii_alphanumeric() {
            slug.push(c);
        } else if !slug.ends_with('-') {
            slug.push('-');
        }
    }
    let slug: String = slug.trim_matches('-').chars().take(60).collect();
    format!("find-{}-{}.html", find.date, slug.trim_end_matches('-'))
}

/// One page per find with records: the card's text, its picture, whom it is about and the
/// records it rests on.
pub fn page_views(site: &Site<'_>, finds: &[Find]) -> Result<Vec<FindPage>, String> {
    let mut out = Vec::new();
    for find in finds.iter().filter(|f| !f.records.is_empty()) {
        let picture = match find.picture.as_deref() {
            None => None,
            Some("portrait") => site
                .scans
                .portrait_of(find.person.as_deref().unwrap_or_default()),
            Some(source) => site.scans.of(source).first(),
        };
        // The picture opens its source: the record, its transcription and translation.
        let picture = picture.map(|s| FindPicture {
            href: s
                .source
                .as_deref()
                .map_or_else(|| format!("../{}", s.full_path()), super::sources::file),
            src: s.web_path(),
            title: s.title.clone(),
        });
        let about = target(site, find, "../")?;
        let about = match find.person.as_deref().and_then(|x| site.link_view(x)) {
            Some(link) => FindAbout::Person { link },
            None => FindAbout::Page {
                href: about,
                text: find.headline.clone(),
            },
        };
        let records =
            find.records
                .iter()
                .map(|xref| {
                    let source = site.sources.get(xref.as_str()).ok_or_else(|| {
                        format!("finds: {xref} in {} is not a source", find.headline)
                    })?;
                    Ok(SourceLink {
                        file: super::sources::file(xref),
                        title: source.text("TITL").to_owned(),
                    })
                })
                .collect::<Result<Vec<_>, String>>()?;
        out.push(FindPage {
            file: page_name(find),
            headline: find.headline.clone(),
            unlinked: is_unlinked(site, find),
            date: long_date(&find.date),
            picture,
            text: find.text.clone(),
            about,
            records,
        });
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn reads_finds_newest_first_as_written() {
        let text = "# Latest finds\nIntro.\n\n## 2026-12-01: A portrait\nperson: @I1@\npicture: portrait\n\nOne line.\nTwo.\n\n## 2026-11-30: A page\nlink: homestead.html\n\nText.\n";
        let finds = parse(text).unwrap();
        expect_that!(finds.len(), eq(2));
        expect_that!(finds[0].person.as_deref(), some(eq("@I1@")));
        expect_that!(finds[0].text, eq("One line. Two."));
        expect_that!(finds[1].link.as_deref(), some(eq("homestead.html")));
        expect_that!(long_date(&finds[1].date), eq("30 November 2026"));
        expect_that!(parse("## yesterday: x\n"), err(anything()));
        let with = parse(
            "## 2025-06-14: A shop\nlink: x.html\nrecords: @SR1@ @SR2@\nrecords: @SR3@\n\nText.\n",
        )
        .unwrap();
        expect_that!(
            with[0].records,
            elements_are![eq("@SR1@"), eq("@SR2@"), eq("@SR3@")]
        );
        expect_that!(with[0].text, eq("Text."));
        expect_that!(page_name(&with[0]), eq("find-2025-06-14-a-shop.html"));
    }
}
