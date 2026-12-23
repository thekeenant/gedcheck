//! The generated part of the website: a page per deceased person, and surname and place
//! indexes, all from the master tree.
//!
//! Two rules are checked on the finished pages, and a breach stops the build: no page is made
//! for, or links to, a living person, and no page names Geni.

mod browse;
mod descendants;
mod finds;
pub mod gazetteer;
mod home;
mod household;
pub mod html;
mod indexes;
pub mod land;
mod lifelines;
mod lines;
mod map;
mod person;
mod refs;
pub mod scans;
mod search;
mod searches;
mod sources;
pub mod story;
pub mod view;

use std::collections::{BTreeMap, BTreeSet};

use crate::ahnentafel;
use crate::dates;
use crate::gedcom::Node;
use crate::privacy;
use crate::tree::{Person, Tree};

pub struct Page {
    /// Relative to the site root, e.g. `people/I6000000000000000042.html`.
    pub path: String,
    pub html: String,
}

pub struct Options<'a> {
    pub year: i32,
    /// The person Ahnentafel numbers count from.
    pub root: &'a str,
    /// The shared header partial, put into the hand-written pages the export splits.
    pub header: &'a str,
    pub stories: &'a BTreeMap<String, String>,
    /// `research/people/open.md`: each person's open questions and where the answer may be
    /// found, shown on their page and gathered on `people/open.html`.
    pub open: &'a BTreeMap<String, String>,
    /// Each region page as it stands, with its generated section to fill, and its settings.
    pub region_pages: &'a [(String, &'a crate::config::RegionPage)],
    /// The homepage as it stands, with its generated lines and stories sections to fill.
    pub home: Option<&'a str>,
    /// Publishable record images and their readings, by source.
    pub scans: &'a scans::Scans,
    /// The site's hand-written pages for the search: (path from the site root, title, summary).
    pub pages: &'a [(String, String, String)],
    /// Coordinates and outlines for the places the tree gives none for (`data/geo.tsv`).
    pub geo: &'a [crate::geocode::Geo],
    /// `research/finds.md`, the hand-picked latest finds.
    pub finds: Option<&'a str>,
    /// `research/searches.md`, every source searched and what it showed, found or not.
    pub searches: Option<&'a str>,
    /// Family parcels and plat overlays for the map (`data/land.json`).
    pub land: Option<&'a crate::land::Land>,
    /// `data/eras.json`, the eras and events behind the lifelines chart.
    pub history: Option<&'a view::lifelines::History>,
    /// Each photograph's size and `data/portraits.json` note, by its path in the records index.
    pub photos: &'a BTreeMap<String, view::lifelines::PhotoInfo>,
}

/// What every page builder needs to look up.
struct Site<'a> {
    tree: &'a Tree,
    records: BTreeMap<&'a str, &'a Node>,
    sources: BTreeMap<&'a str, &'a Node>,
    living: BTreeSet<&'a str>,
    /// The living people who still get a page, with name and parent/child links only: the
    /// person the site is compiled for, their parents and their brothers and sisters.
    family: BTreeSet<&'a str>,
    ahnentafel: BTreeMap<String, Vec<u128>>,
    /// The person the site is compiled for. Shown like any living person, so the relationship
    /// finder can start from them.
    root: &'a str,
    scans: &'a scans::Scans,
    /// People no chain of parent, child or spouse links joins to the root: possible relatives
    /// kept in the research, marked as such wherever they are named.
    unlinked: BTreeSet<&'a str>,
}

/// Everyone the root reaches through FAMC and FAMS links, whatever their confidence.
fn linked<'a>(records: &BTreeMap<&'a str, &'a Node>, root: &'a str) -> BTreeSet<&'a str> {
    let mut seen: BTreeSet<&str> = BTreeSet::from([root]);
    let mut todo = vec![root];
    while let Some(x) = todo.pop() {
        let Some(rec) = records.get(x) else { continue };
        let next: Vec<&str> = if rec.tag == "INDI" {
            rec.children
                .iter()
                .filter(|c| c.tag == "FAMC" || c.tag == "FAMS")
                .map(|c| c.value.as_str())
                .collect()
        } else {
            rec.children
                .iter()
                .filter(|c| matches!(c.tag.as_str(), "HUSB" | "WIFE" | "CHIL"))
                .map(|c| c.value.as_str())
                .collect()
        };
        for n in next {
            if let Some((key, _)) = records.get_key_value(n)
                && seen.insert(key)
            {
                todo.push(key);
            }
        }
    }
    seen
}

fn file_name(xref: &str) -> String {
    format!("{}.html", xref.trim_matches('@'))
}

/// A person's name, linked to their page unless they are living, with their years; `dir` is
/// the path from the page to the person pages.
pub(super) fn link_html(link: &view::PersonLink, dir: &str) -> String {
    match link {
        view::PersonLink::Family { file, name } => {
            format!("<a href=\"{dir}{file}\">{}</a>", html::escape(name))
        }
        view::PersonLink::Living { name } => html::escape(name),
        view::PersonLink::Person {
            file,
            name,
            years,
            unlinked,
        } => {
            let yrs = if years.is_empty() {
                String::new()
            } else {
                format!(" <span class=\"yrs\">({years})</span>")
            };
            let tag = if *unlinked {
                " <span class=\"unlinked-tag\" title=\"No record links this person to the family\">not linked</span>"
            } else {
                ""
            };
            format!(
                "<a href=\"{dir}{file}\">{}</a>{tag}{yrs}",
                html::escape(name)
            )
        }
    }
}

/// "1830–1898", "c. 1794–", or "" when nothing is known.
fn years(person: &Person) -> String {
    let year = |date: &str| {
        let range = dates::year_range(date)?;
        Some(if date.starts_with("BEF") {
            format!("bef. {}", range.high)
        } else if date.starts_with("AFT") {
            format!("aft. {}", range.low)
        } else if range.low == range.high && !date.starts_with(['A', 'B', 'C', 'E']) {
            range.low.to_string()
        } else {
            format!("c. {}", range.mid())
        })
    };
    let born = person.birth.as_ref().and_then(|e| year(&e.date));
    let died = person
        .death
        .as_ref()
        .or(person.burial.as_ref())
        .and_then(|e| year(&e.date));
    match (born, died) {
        (None, None) => String::new(),
        (b, d) => format!("{}–{}", b.unwrap_or_default(), d.unwrap_or_default()),
    }
}

impl Site<'_> {
    /// A person's name, linked to their page unless they are living, with their years.
    fn link(&self, xref: &str) -> String {
        self.link_in(xref, "")
    }

    /// A person as `link` names them, as data.
    fn link_view(&self, xref: &str) -> Option<view::PersonLink> {
        let person = self.tree.people.get(xref)?;
        let name = person.name.clone();
        Some(if self.family.contains(xref) {
            view::PersonLink::Family {
                file: file_name(xref),
                name,
            }
        } else if self.living.contains(xref) {
            view::PersonLink::Living { name }
        } else {
            view::PersonLink::Person {
                file: file_name(xref),
                name,
                years: years(person),
                unlinked: self.unlinked.contains(xref),
            }
        })
    }

    /// As `link`, from a page outside `people/`: `dir` is the path to the person pages.
    fn link_in(&self, xref: &str, dir: &str) -> String {
        self.link_view(xref)
            .map_or_else(String::new, |l| link_html(&l, dir))
    }
}

/// The root, their parents and their brothers and sisters.
fn immediate_family<'a>(records: &BTreeMap<&'a str, &'a Node>, root: &'a str) -> Vec<&'a str> {
    let mut out = vec![root];
    let Some(rec) = records.get(root) else {
        return out;
    };
    for famc in rec.all("FAMC") {
        let Some((_, fam)) = records.get_key_value(famc.value.as_str()) else {
            continue;
        };
        for child in fam
            .children
            .iter()
            .filter(|c| matches!(c.tag.as_str(), "HUSB" | "WIFE" | "CHIL"))
        {
            if let Some((key, _)) = records.get_key_value(child.value.as_str()) {
                out.push(key);
            }
        }
    }
    out
}

/// The first piece of workflow text in a page: who read a record (browser agent, Claude Code,
/// the researcher), finding numbers, issue and comment numbers, raw source ids, and notes of
/// work still to do ("to be read", "not yet read"). A lodge or cemetery number ("Lodge #12") is
/// not one.
fn workflow_text(html: &str) -> Option<String> {
    let lower = html.to_lowercase();
    for phrase in [
        "browser agent",
        "claude code",
        "claude in chrome",
        "the researcher",
        "to be read]",
        "to be read.",
        "to be read;",
        "still to be read",
        "still to be given",
        "still to be checked",
        "not yet read",
        "to be identified",
        // Vague attribution: name the source or leave it out.
        "online family tree",
        "online family trees",
        "online tree",
        "online trees",
        "online sources",
    ] {
        // A phrase ending in a letter must end a word: "not yet read", not "not yet ready".
        let whole = |&(i, _): &(usize, &str)| {
            (!phrase.ends_with(|c: char| c.is_alphabetic())
                || !lower[i + phrase.len()..].starts_with(|c: char| c.is_alphabetic()))
                // and start one: "online trees", not "GenealogieOnline Trees Index".
                && !lower[..i].ends_with(|c: char| c.is_alphabetic())
        };
        if let Some((i, _)) = lower.match_indices(phrase).find(whole) {
            return Some(html[i..i + phrase.len()].to_owned());
        }
    }
    let bytes = lower.as_bytes();
    let digit_at = |i: usize| bytes.get(i).is_some_and(u8::is_ascii_digit);
    for (i, _) in lower.match_indices(['#', 'f', 'c', '@', '[']) {
        let rest = &lower[i..];
        let hit = if let Some(number) = rest.strip_prefix('#') {
            // "(#13" or ", #13", but not "&#39;" or "Lodge #12".
            let run = number.bytes().take_while(u8::is_ascii_digit).count();
            let after = &number[run..];
            run > 0
                && (lower[..i].ends_with('(') || lower[..i].ends_with(", "))
                && (after.starts_with([')', ',', ';'])
                    || after
                        .strip_prefix(" c")
                        .is_some_and(|c| c.starts_with(|d: char| d.is_ascii_digit())))
        } else if rest.starts_with("finding ") {
            digit_at(i + 8) && !lower[..i].ends_with(|c: char| c.is_alphabetic())
        } else if let Some(after) = rest.strip_prefix('c') {
            let run = after.bytes().take_while(u8::is_ascii_digit).count();
            run >= 9 && !lower[..i].ends_with(|c: char| c.is_alphanumeric())
        } else if rest.starts_with("@sr") || rest.starts_with("[sr") {
            digit_at(i + 3)
        } else {
            false
        };
        if hit {
            let end = (i + 20).min(html.len());
            let end = (end..=html.len())
                .find(|&e| html.is_char_boundary(e))
                .unwrap_or(html.len());
            return Some(html[i..end].to_owned());
        }
    }
    None
}

/// The nav link a page belongs under: the link to the page itself when the
/// nav has one, otherwise its section: household pages under Stories, every other page under
/// `people/` under People. Top-level pages with no link of their own belong to none.
fn section_of(path: &str) -> Option<&str> {
    match path {
        p if NAV_PAGES.contains(&p) => Some(p),
        p if p.starts_with("people/family-") => Some("people/stories.html"),
        p if p.starts_with("people/") => Some("people/index.html"),
        _ => None,
    }
}

/// The pages the site nav links to, from the root. `check` refuses a page whose nav is not the
/// shared header's, so these and the partial cannot drift apart.
const NAV_PAGES: &[&str] = &[
    "index.html",
    "people/index.html",
    "people/places.html",
    "tree.html",
    "lifelines.html",
    "people/finds.html",
    "people/stories.html",
    "people/open.html",
    "about.html",
];

/// Marks the site nav's link for the page's section with `aria-current="page"`, and only that
/// one: any earlier mark is removed first.
pub fn mark_current(path: &str, html: &str) -> String {
    let Some(start) = html.find("<nav aria-label=\"Site\">") else {
        return html.to_owned();
    };
    let end = html[start..]
        .find("</nav>")
        .map_or(html.len(), |e| start + e);
    let nav = html[start..end].replace(" aria-current=\"page\"", "");
    let mut nav = nav;
    if let Some(target) = section_of(path) {
        // The link's href is relative to the page: strip the leading "../" a people/ page uses.
        let depth = path.matches('/').count();
        let href = format!("href=\"{}{target}\"", "../".repeat(depth));
        if let Some(at) = nav.find(&href) {
            let close = at + href.len();
            nav = format!("{} aria-current=\"page\"{}", &nav[..close], &nav[close..]);
        }
    }
    format!("{}{nav}{}", &html[..start], &html[end..])
}

/// A hand-written page with its header replaced by the shared one, so every page shows the same
/// nav, then marked for its section.
pub fn with_shared_header(path: &str, html: &str, header: &str) -> String {
    let depth = path.matches('/').count();
    let root = "../".repeat(depth);
    let out = match (
        html.find("<header class=\"site-header\">"),
        html.find("</header>"),
    ) {
        (Some(a), Some(b)) if b > a => {
            let shared = header.replace("{root}", &root);
            format!(
                "{}{}{}",
                &html[..a],
                shared.trim_end(),
                &html[b + "</header>".len()..]
            )
        }
        _ => html.to_owned(),
    };
    mark_current(path, &out)
}

/// Every page's nav is the shared header's, and the header links exactly the pages `NAV_PAGES`
/// marks: one nav for the whole site, by construction.
pub fn check_nav(pages: &[Page], header: &str) -> Result<(), String> {
    let want = bare_nav(&header.replace("{root}", "")).ok_or("the header has no site nav")?;
    let links: Vec<&str> = want
        .split("href=\"")
        .skip(1)
        .filter_map(|r| r.split('"').next())
        .collect();
    if links != NAV_PAGES {
        return Err(format!(
            "the header's nav links {links:?}, but NAV_PAGES lists {NAV_PAGES:?}"
        ));
    }
    for page in pages {
        if let Some(nav) = bare_nav(&page.html)
            && nav != want
        {
            return Err(format!(
                "{} has a different nav from the shared header",
                page.path
            ));
        }
        if page.html.matches("aria-current=\"page\"").count() > 1 {
            return Err(format!(
                "{} marks more than one nav link as current",
                page.path
            ));
        }
    }
    Ok(())
}

/// The site nav of a page with the current-page mark removed, for comparing pages.
pub fn bare_nav(html: &str) -> Option<String> {
    let start = html.find("<nav aria-label=\"Site\">")?;
    let end = start + html[start..].find("</nav>")?;
    Some(
        html[start..end]
            .replace(" aria-current=\"page\"", "")
            .replace("../", ""),
    )
}

/// Every link from a generated page to another page of the site goes to one that exists: a page
/// built here or a hand-written page at the top level.
fn check_links(pages: &[Page], top_files: &[String]) -> Result<(), String> {
    let mut known: BTreeSet<String> = pages.iter().map(|p| p.path.clone()).collect();
    known.extend(top_files.iter().cloned());
    let is_html = |path: &str| {
        std::path::Path::new(path)
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("html"))
    };
    for page in pages.iter().filter(|p| is_html(&p.path)) {
        let dir = page.path.rsplit_once('/').map_or("", |(d, _)| d);
        for part in page.html.split("href=\"").skip(1) {
            let Some(target) = part.split('"').next() else {
                continue;
            };
            // A script that set a missing link as text writes "null" or "undefined" (#3).
            if matches!(target, "null" | "undefined") {
                return Err(format!("{} has a link to \"{target}\"", page.path));
            }
            let target = target.split(['#', '?']).next().unwrap_or_default();
            if !is_html(target) || target.contains("://") || target.starts_with('/') {
                continue;
            }
            let resolved = resolve(dir, target);
            if !known.contains(&resolved) {
                return Err(format!(
                    "{} links to {target}, which is not built",
                    page.path
                ));
            }
        }
    }
    Ok(())
}

/// A relative link from a folder, as a path from the site root: ("people", "../about.html") is
/// "about.html".
fn resolve(dir: &str, target: &str) -> String {
    let mut parts: Vec<&str> = dir.split('/').filter(|p| !p.is_empty()).collect();
    for seg in target.split('/') {
        match seg {
            ".." => {
                parts.pop();
            }
            "." | "" => {}
            s => parts.push(s),
        }
    }
    parts.join("/")
}

/// No page names Geni outside the family's listed credits, and no page is about, or links to, a
/// living person outside the immediate family (`family`), whose pages carry name and links only.
fn check(
    pages: &[Page],
    living: &BTreeSet<&str>,
    family: &BTreeSet<&str>,
    credits: &[String],
) -> Result<(), String> {
    for page in pages {
        let lower = page.html.to_lowercase();
        let mut from = 0;
        while let Some(i) = lower[from..].find("geni") {
            let at = from + i;
            let before = lower[..at].chars().next_back();
            let after = lower[at + 4..].chars().next();
            let allowed = credits.iter().any(|phrase| {
                let phrase = phrase.to_lowercase();
                phrase
                    .find("geni")
                    .is_some_and(|lead| at >= lead && lower[at - lead..].starts_with(&phrase))
            });
            if !allowed
                && !before.is_some_and(char::is_alphabetic)
                && !after.is_some_and(char::is_alphabetic)
            {
                return Err(format!("{} names Geni", page.path));
            }
            from = at + 4;
        }
        if let Some(found) = workflow_text(&page.html) {
            return Err(format!(
                "{} says how the research was done: {found}",
                page.path
            ));
        }
        for xref in living.iter().filter(|x| !family.contains(*x)) {
            let file = file_name(xref);
            if page.path.ends_with(&file) || page.html.contains(&format!("href=\"{file}\"")) {
                return Err(format!("{} shows the living person {xref}", page.path));
            }
        }
    }
    Ok(())
}

/// Everyone with open questions, each linked to the section on their page.
/// The Open questions page: everyone with an open question who has died, by name, with their
/// first question.
fn open_index(site: &Site<'_>, open: &BTreeMap<String, String>) -> Vec<view::story::OpenEntry> {
    let mut people: Vec<(&str, &str)> = open
        .iter()
        .filter(|(x, _)| !site.living.contains(x.as_str()) && site.records.contains_key(x.as_str()))
        .map(|(x, t)| (x.as_str(), t.as_str()))
        .collect();
    people.sort_by_key(|(x, _)| site.tree.people.get(*x).map(|p| p.name.clone()));
    people
        .into_iter()
        .map(|(xref, text)| view::story::OpenEntry {
            file: file_name(xref),
            name: site
                .tree
                .people
                .get(xref)
                .map_or_else(String::new, |p| p.name.clone()),
            first_question: text
                .lines()
                .find(|l| l.starts_with("### "))
                .map_or("", |l| l.trim_start_matches("### ").trim())
                .to_owned(),
        })
        .collect()
}

/// Every household page as data, in record order.
fn households(
    site: &Site<'_>,
    records: &[Node],
    opts: &Options<'_>,
) -> Result<Vec<view::story::HouseholdPage>, String> {
    records
        .iter()
        .filter(|r| r.tag == "FAM")
        .filter_map(|r| Some((r.xref.as_deref()?, r)))
        .filter(|(_, r)| household::has_page(site, r))
        .map(|(xref, fam)| {
            let story = opts.stories.get(xref).map(String::as_str);
            household::page(site, fam, story).map_err(|e| format!("{xref}: {e}"))
        })
        .collect()
}

/// A dead person's page as data, with their story and open questions.
fn person_view(
    site: &Site<'_>,
    rec: &Node,
    opts: &Options<'_>,
) -> Result<view::PersonPage, String> {
    let xref = rec.xref.as_deref().unwrap_or("");
    let story = opts.stories.get(xref).map(String::as_str);
    let open = opts.open.get(xref).map(String::as_str);
    person::page(site, rec, story, open).map_err(|e| format!("{xref}: {e}"))
}

/// What a living person shows beside their name. No years: the person the site is compiled for
/// is shown like everyone else alive.
const LIVING_DETAIL: &str = "living";

/// Who counts as living in `year`, and the living people of the root's immediate family, whose
/// pages carry a name and links only.
fn living_and_family<'a>(
    records: &BTreeMap<&'a str, &'a Node>,
    tree: &'a Tree,
    year: i32,
    root: &'a str,
) -> (BTreeSet<&'a str>, BTreeSet<&'a str>) {
    let living: BTreeSet<&str> = tree
        .people
        .values()
        .filter(|p| privacy::is_living(p, tree, year))
        .map(|p| p.xref.as_str())
        .collect();
    let family = immediate_family(records, root)
        .into_iter()
        .filter(|x| living.contains(x))
        .collect();
    (living, family)
}

/// What a site built elsewhere (the Astro site in `web/`) is checked against.
pub struct Checks<'a> {
    pub year: i32,
    pub root: &'a str,
    /// Phrases in which a page may name a compiled online tree (`family.toml`).
    pub compiled_tree_credits: &'a [String],
    /// The shared header partial, whose nav every page must carry.
    pub header: &'a str,
    /// The hand-written pages at the site's top level, which links may point to.
    pub top_files: &'a [String],
}

/// The checks `build` runs on its own pages, on finished pages read back from a built site: no
/// compiled tree named, no workflow text, no living person outside the immediate family, one
/// shared nav, and every link to a page that exists.
pub fn check_built(
    records: &[Node],
    tree: &Tree,
    checks: &Checks<'_>,
    pages: &[Page],
) -> Result<(), String> {
    let by_xref: BTreeMap<&str, &Node> = records
        .iter()
        .filter(|r| r.tag == "INDI" || r.tag == "FAM")
        .filter_map(|r| Some((r.xref.as_deref()?, r)))
        .collect();
    let (living, family) = living_and_family(&by_xref, tree, checks.year, checks.root);
    // As in `build`, the hand-written top-level pages are held to the nav check only; their
    // words and links are the family's own.
    let generated: Vec<Page> = pages
        .iter()
        .filter(|p| !checks.top_files.contains(&p.path))
        .map(|p| Page {
            path: p.path.clone(),
            html: p.html.clone(),
        })
        .collect();
    check(&generated, &living, &family, checks.compiled_tree_credits)?;
    check_living_names(&generated, tree, &living)?;
    check_nav(pages, checks.header)?;
    check_links(&generated, checks.top_files)
}

/// The page before and after its shared footer; all of it, when it has none.
fn around_footer(html: &str) -> (&str, &str) {
    html.split_once("<footer class=\"site-footer\">")
        .and_then(|(before, rest)| Some((before, rest.split_once("</footer>")?.1)))
        .unwrap_or((html, ""))
}

/// No page names a living person. A name someone who has died also had is allowed: the page is
/// about them. One-word names are too common to tell apart, so only full names are checked. The
/// footer is the family's own partial, where whoever compiled the site may sign it.
fn check_living_names(pages: &[Page], tree: &Tree, living: &BTreeSet<&str>) -> Result<(), String> {
    let dead: BTreeSet<&str> = tree
        .people
        .values()
        .filter(|p| !living.contains(p.xref.as_str()))
        .flat_map(crate::tree::Person::names)
        .collect();
    let names: BTreeSet<&str> = living
        .iter()
        .filter_map(|x| tree.people.get(*x))
        .flat_map(crate::tree::Person::names)
        .filter(|n| n.split_whitespace().count() >= 2 && !dead.contains(n))
        .filter(|n| *n != crate::privacy::LIVING_NAME)
        .collect();
    let found: Vec<String> = pages
        .iter()
        .flat_map(|page| {
            let (before, after) = around_footer(&page.html);
            names
                .iter()
                .filter(move |n| {
                    [before, after]
                        .iter()
                        .any(|part| !crate::privacy::name_spans(part, n).is_empty())
                })
                .map(move |name| format!("{} names a living person: {name}", page.path))
        })
        .collect();
    if found.is_empty() {
        Ok(())
    } else {
        Err(found.join("\n"))
    }
}

/// What every page builder looks up: the tree indexed, and who is living, family or unlinked.
fn site_of<'a>(records: &'a [Node], tree: &'a Tree, opts: &Options<'a>) -> Site<'a> {
    let by_tag = |tag: &'static str| {
        records
            .iter()
            .filter(move |r| r.tag == tag)
            .filter_map(|r| Some((r.xref.as_deref()?, r)))
    };
    let records_by_xref: BTreeMap<&str, &Node> = by_tag("INDI").chain(by_tag("FAM")).collect();
    let (living, family) = living_and_family(&records_by_xref, tree, opts.year, opts.root);
    let reached = linked(&records_by_xref, opts.root);
    let unlinked = tree
        .people
        .keys()
        .map(String::as_str)
        .filter(|x| !reached.contains(x))
        .collect();
    Site {
        tree,
        unlinked,
        records: records_by_xref,
        sources: by_tag("SOUR").collect(),
        living,
        family,
        ahnentafel: ahnentafel::numbers(tree, opts.root),
        root: opts.root,
        scans: opts.scans,
    }
}

/// The site's pages as data, for the Astro site (`gedcheck export`): every dead person's page,
/// the living immediate family's name-only pages and the People index. Living people outside
/// the immediate family are left out, as in `build`.
pub fn export(
    records: &[Node],
    tree: &Tree,
    opts: &Options<'_>,
    info: view::SiteInfo,
) -> Result<view::SiteData, String> {
    let site = site_of(records, tree, opts);
    let mut people = Vec::new();
    let mut living = Vec::new();
    for (xref, rec) in records
        .iter()
        .filter(|r| r.tag == "INDI")
        .filter_map(|r| Some((r.xref.as_deref()?, r)))
    {
        if site.family.contains(xref) {
            living.push(person::living(&site, rec));
        } else if !site.living.contains(xref) {
            people.push(person_view(&site, rec, opts)?);
        }
    }
    let (sources, source_index) = sources::views(&site);
    let places = indexes::place_tree(&site);
    let (map, mapped) = map::build(&places, opts.geo);
    let places_page =
        indexes::places_page(&places, &mapped, opts.land.map(|l| l.words.intro.as_str()));
    // The land panel links a source only when it has a page.
    let source_pages: BTreeSet<String> = sources::with_pages(&site)
        .into_iter()
        .map(|x| format!("people/{}", sources::file(x)))
        .collect();
    let searches = opts
        .searches
        .map(|text| searches::view(&site, &searches::parse(text)?))
        .transpose()?;
    Ok(view::SiteData {
        site: info,
        people,
        living,
        people_index: indexes::people_index(&site),
        sources,
        source_index,
        places: places_page,
        map,
        land: opts.land.map(|l| land::data(&site, l, &source_pages)),
        home: home::data(&site, opts)?,
        households: households(&site, records, opts)?,
        stories: household::index(&site, records, opts.stories),
        open_questions: open_index(&site, opts.open),
        search: search::entries(
            &site,
            &indexes::place_list(&places),
            &pages_for_search(opts),
        ),
        people_data: browse::people(&site),
        searches,
        lifelines: lifelines::data(&site, opts.year, opts.history, opts.photos, &source_pages),
    })
}

/// `search-text.json` from finished pages: the readable text of each, for the results page.
pub fn search_text(pages: &[Page]) -> String {
    search::text_index(pages)
}

/// The pages the search lists besides people and places: the hand-written ones and the main
/// indexes, as (path, title, summary).
fn pages_for_search(opts: &Options<'_>) -> Vec<(String, String, String)> {
    let mut pages = opts.pages.to_vec();
    pages.push((
        "people/sources.html".to_owned(),
        "Sources".to_owned(),
        "Every record the site cites, with images and transcriptions.".to_owned(),
    ));
    pages.push((
        "people/index.html".to_owned(),
        "People".to_owned(),
        "Everyone who has died, by surname.".to_owned(),
    ));
    pages.push((
        "people/places.html".to_owned(),
        "Places".to_owned(),
        "Every place on a map and from the country down.".to_owned(),
    ));
    pages
}

#[cfg(test)]
mod tests;
