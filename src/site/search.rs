//! `search.json`: one index for the search box and the results page, so both find the same
//! things. One entry per person, place and page:
//!
//! `{"k":"p"|"l"|"g", "n" name, "s" detail (years, the places around, or a summary),
//!   "u" link relative to the site root}`
//!
//! A living person has a name and `"s":"living"` only, and no link: they have no page.

use super::browse::json_str;
use super::view::search::{SearchEntry, SearchKind};
use super::{Site, file_name, years};

/// The index's entries. `places` comes from `indexes::place_list`; `pages` is (path, title,
/// summary).
pub fn entries(
    site: &Site<'_>,
    places: &[(String, String, String)],
    pages: &[(String, String, String)],
) -> Vec<SearchEntry> {
    let mut rows = Vec::new();
    for (xref, person) in &site.tree.people {
        if !site.records.contains_key(xref.as_str()) {
            continue;
        }
        let u = Some(format!("people/{}", file_name(xref)));
        if site.living.contains(xref.as_str()) {
            rows.push(SearchEntry {
                k: SearchKind::Person,
                n: person.name.clone(),
                s: Some(super::LIVING_DETAIL.to_owned()),
                u: u.filter(|_| site.family.contains(xref.as_str())),
            });
            continue;
        }
        let yrs = years(person);
        rows.push(SearchEntry {
            k: SearchKind::Person,
            n: person.name.clone(),
            s: Some(yrs).filter(|y| !y.is_empty()),
            u,
        });
    }
    for (id, name, within) in places {
        rows.push(SearchEntry {
            k: SearchKind::Place,
            n: name.clone(),
            s: Some(within.clone()),
            u: Some(format!("people/places.html#{id}")),
        });
    }
    for (path, title, summary) in pages {
        rows.push(SearchEntry {
            k: SearchKind::Page,
            n: title.clone(),
            s: Some(summary.clone()),
            u: Some(path.clone()),
        });
    }
    rows
}

/// `search-text.json`: the readable text of every person, source and story page, for the
/// results page to search words in ("revolutionary war"), not only names. Built from the
/// finished pages, after the privacy check, so it holds nothing a page does not show.
/// `[{"u" link, "t" title, "x" text}]`.
pub fn text_index(pages: &[super::Page]) -> String {
    const LISTS: [&str; 6] = [
        "index.html",
        "search.html",
        "tree.html",
        "people/index.html",
        "people/sources.html",
        "people/places.html",
    ];
    let mut rows = Vec::new();
    for page in pages {
        let html = std::path::Path::new(&page.path)
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("html"));
        if !html || LISTS.contains(&page.path.as_str()) {
            continue;
        }
        let Some(main) = between(&page.html, "<main", "</main>") else {
            continue;
        };
        let title = between(main, "<h1", "</h1>").map_or(String::new(), plain);
        let text = plain(main);
        rows.push(format!(
            "{{\"u\":{},\"t\":{},\"x\":{}}}",
            json_str(&page.path),
            json_str(&title),
            json_str(&text)
        ));
    }
    format!("[\n{}\n]\n", rows.join(",\n"))
}

/// The part of `html` from the first `open` to the next `close`.
fn between<'a>(html: &'a str, open: &str, close: &str) -> Option<&'a str> {
    let start = html.find(open)?;
    let end = html[start..].find(close)? + start;
    Some(&html[start..end])
}

/// Text without tags, scripts or drawings, entities decoded, spaces collapsed.
fn plain(html: &str) -> String {
    let mut out = String::with_capacity(html.len() / 2);
    let mut rest = html;
    while let Some(lt) = rest.find('<') {
        out.push_str(&rest[..lt]);
        out.push(' ');
        rest = &rest[lt..];
        let skip = ["<script", "<svg", "<style"]
            .iter()
            .find(|t| rest.starts_with(*t))
            .map(|t| format!("</{}>", &t[1..]));
        let end = match skip {
            Some(close) => rest.find(&close).map_or(rest.len(), |i| i + close.len()),
            None => rest.find('>').map_or(rest.len(), |i| i + 1),
        };
        rest = &rest[end..];
    }
    out.push_str(rest);
    let decoded = out
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&nbsp;", " ")
        .replace("&amp;", "&");
    decoded.split_whitespace().collect::<Vec<_>>().join(" ")
}
