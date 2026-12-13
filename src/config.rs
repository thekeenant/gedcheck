//! `family.toml`: everything that differs between one family's site and another's. The toolkit
//! itself names no family; a family repository says who it is about here.

use std::path::Path;

use anyhow::Context as _;
use serde::Deserialize;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Family {
    pub site: Site,
    #[serde(default)]
    pub gedcom: Gedcom,
    /// Hand-written pages that list the ancestors who moved into a region.
    #[serde(default)]
    pub region_pages: Vec<RegionPage>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Site {
    /// The site's name in every page title and in link previews.
    pub title: String,
    /// The site's public address, ending in `/`, for canonical links and the sitemap.
    pub url: String,
    /// The person ancestor numbers count from, as a GEDCOM xref (`@I1@`).
    pub root: String,
    /// Phrases in which a page may name a compiled online tree such as Geni, for example the
    /// credit and link of an image found there. Every other mention fails the build.
    #[serde(default)]
    pub compiled_tree_credits: Vec<String>,
    /// Whether a nickname (`NAME.NICK`) is shown in quotes in a person's name. Turn it off for a
    /// tree whose NICK fields hold other things, as trees imported from some sites do.
    #[serde(default = "shown")]
    pub nicknames: bool,
    /// The only pages search engines should index, relative to the site folder. Every other
    /// HTML page gets `<meta name="robots" content="noindex, nofollow">` while `robots.txt`
    /// allows crawling so search engines can read the `noindex` tag and drop those pages from
    /// results. The sitemap lists only these pages.
    #[serde(default = "home_and_about")]
    pub indexed: Vec<String>,
}

fn shown() -> bool {
    true
}

fn home_and_about() -> Vec<String> {
    vec!["index.html".into(), "about.html".into()]
}

#[derive(Debug, Default, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Gedcom {
    /// The submitter named in exported GEDCOM files; the site title when absent.
    pub submitter: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RegionPage {
    /// The page, relative to the site folder, with an `immigrants` generated section.
    pub page: String,
    /// Words that put a place in the region ("Vermont", "New England").
    pub places: Vec<String>,
    /// Abbreviations matched only as a whole part of a place ("VT" in "Quillby, VT").
    #[serde(default)]
    pub abbreviations: Vec<String>,
    /// The family lines the page covers, each from the person it starts at.
    pub lines: Vec<Line>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Line {
    pub name: String,
    pub root: String,
}

impl Family {
    pub fn submitter(&self) -> &str {
        self.gedcom.submitter.as_deref().unwrap_or(&self.site.title)
    }
}

impl RegionPage {
    pub fn contains(&self, place: &str) -> bool {
        self.places.iter().any(|w| place.contains(w.as_str()))
            || place
                .split(',')
                .any(|part| self.abbreviations.iter().any(|a| a == part.trim()))
    }
}

pub fn parse(text: &str) -> anyhow::Result<Family> {
    let family: Family = toml::from_str(text)?;
    if !family.site.url.ends_with('/') {
        anyhow::bail!("site.url must end in /: {}", family.site.url);
    }
    Ok(family)
}

pub fn read(path: &Path) -> anyhow::Result<Family> {
    let text =
        std::fs::read_to_string(path).with_context(|| format!("reading {}", path.display()))?;
    parse(&text).with_context(|| format!("parsing {}", path.display()))
}

#[cfg(test)]
mod tests {
    use googletest::prelude::*;

    const SAMPLE: &str = r#"
[site]
title = "Example Family History"
url = "https://family.example/"
root = "@I1@"
compiled_tree_credits = ["posted to geni 2024"]

[[region_pages]]
page = "valley.html"
places = ["Green Valley"]
abbreviations = ["GV"]
lines = [{ name = "Tollefsrud", root = "@I2@" }]
"#;

    #[gtest]
    fn reads_a_family() {
        let family = super::parse(SAMPLE).unwrap();
        expect_that!(family.site.title, eq("Example Family History"));
        expect_that!(family.submitter(), eq("Example Family History"));
        expect_that!(family.region_pages[0].lines[0].root, eq("@I2@"));
    }

    #[gtest]
    fn region_matches_words_and_whole_abbreviations() {
        let page = &super::parse(SAMPLE).unwrap().region_pages[0];
        expect_that!(page.contains("Testby, Green Valley"), eq(true));
        expect_that!(page.contains("Testby, GV"), eq(true));
        expect_that!(page.contains("GVille, Elsewhere"), eq(false));
    }

    #[gtest]
    fn refuses_unknown_keys_and_a_url_without_slash() {
        let unknown = SAMPLE.replace("title =", "titel =");
        expect_that!(super::parse(&unknown).is_err(), eq(true));
        let slash = SAMPLE.replace("family.example/", "family.example");
        expect_that!(super::parse(&slash).is_err(), eq(true));
    }
}
