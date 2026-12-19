//! `cargo run -p gedcheck -- check data/*.ged > research/checks.md` writes the findings report.
//! `cargo run -p gedcheck -- public data/tree.ged site/public/tree.ged --year 2026` writes the
//! website copy.

mod ahnentafel;
mod archive;
mod checks;
mod config;
mod dates;
mod ged7;
mod gedcom;
mod geocode;
mod land;
mod places;
mod privacy;
mod report;
mod site;
mod tree;

use std::collections::BTreeMap;
use std::fmt::Write as _;
use std::path::{Path, PathBuf};

use anyhow::Context as _;
use clap::{Parser, Subcommand};

#[derive(Parser)]
#[command(about = "Checks and exports the family GEDCOM")]
struct Cli {
    /// The family's settings: site title and address, root person, region pages.
    #[arg(long, global = true, default_value = "family.toml")]
    config: PathBuf,
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Report consistency findings as Markdown (dates, parent ages, duplicates, places).
    Check {
        #[arg(required = true)]
        gedcoms: Vec<PathBuf>,
    },
    /// Convert a Geni GEDCOM 5.5.1 export to GEDCOM 7 (used once, to start the master file).
    Convert7 {
        gedcom: PathBuf,
        out: PathBuf,
        /// The conversion date, as DD MON YYYY.
        #[arg(long)]
        date: String,
    },
    /// Check a GEDCOM 7 file against the specification.
    Validate { gedcom: PathBuf },
    /// Move Geni-converted citations onto the facts they support and classify sources, in place.
    PlaceCitations { gedcom: PathBuf },
    /// List the sources of a GEDCOM 7 file by kind, as Markdown.
    Sources { gedcom: PathBuf },
    /// Check `records/` against the master and `records/index.csv`; list what still needs a copy.
    Records {
        gedcom: PathBuf,
        #[arg(default_value = "records")]
        dir: PathBuf,
    },
    /// Look up coordinates for every place not yet in the geo file (OpenStreetMap Nominatim,
    /// one request a second), adding them to it.
    Geocode {
        gedcom: PathBuf,
        #[arg(default_value = "data/geo.tsv")]
        geo: PathBuf,
    },
    /// Look up the family parcels and plat corners of `land.tsv` in the BLM PLSS service and
    /// write them as `land.json` for the map.
    Land {
        #[arg(default_value = "data/land.tsv")]
        table: PathBuf,
        #[arg(default_value = "data/land.json")]
        out: PathBuf,
    },
    /// Write `site-data.json`, the pages as typed data, for the Astro site in `web/`.
    Export {
        gedcom: PathBuf,
        /// The folder to write `site-data.json` into.
        out: PathBuf,
        /// The website folder; its `partials/` give the header and footer.
        #[arg(long, default_value = "site")]
        site: PathBuf,
        /// Research files whose `## Story` sections are published.
        #[arg(long, default_value = "research/people")]
        research: PathBuf,
        /// The current year, which decides who counts as living.
        #[arg(long)]
        year: i32,
    },
    /// Check a site built elsewhere (the Astro site in `web/`) with the checks `site` runs on
    /// its own pages: no living person's details, no compiled tree named, no workflow text, one
    /// shared nav, and links that resolve.
    CheckSite {
        gedcom: PathBuf,
        /// The built site to check.
        built: PathBuf,
        /// The website folder; its `partials/header.html` and top-level pages.
        #[arg(long, default_value = "site")]
        site: PathBuf,
        /// The current year, which decides who counts as living.
        #[arg(long)]
        year: i32,
    },
    /// Finish the Astro site built from `export`: add the family's hand-written top-level pages
    /// with the shared header, the word index, version stamps, `sitemap.xml` and `robots.txt`.
    Finish {
        gedcom: PathBuf,
        /// The folder Astro built.
        built: PathBuf,
        /// The family's website folder: its hand-written pages and `partials/`.
        #[arg(long, default_value = "site")]
        site: PathBuf,
        /// Research files whose `## Story` sections are published.
        #[arg(long, default_value = "research/people")]
        research: PathBuf,
    },
    /// Write GEDCOM 5.5.1 from the GEDCOM 7 master, for tools that read only 5.5.1.
    Export551 { gedcom: PathBuf, out: PathBuf },
    /// Write the website's tree: the master, privacy-filtered, as GEDCOM 5.5.1 for Topola.
    Public {
        gedcom: PathBuf,
        out: PathBuf,
        /// The current year, which decides who counts as living.
        #[arg(long)]
        year: i32,
    },
}

fn read(path: &Path) -> anyhow::Result<Vec<gedcom::Node>> {
    let text =
        std::fs::read_to_string(path).with_context(|| format!("reading {}", path.display()))?;
    gedcom::parse(&text).with_context(|| format!("parsing {}", path.display()))
}

/// `gedcheck check`: the findings report for one or more files.
fn check_report(gedcoms: &[PathBuf]) -> anyhow::Result<String> {
    let mut checked = Vec::new();
    for path in gedcoms {
        let records = read(path)?;
        let tree = tree::build(&records);
        let mut findings = checks::run(&tree);
        places::map_checks(&records, &mut findings);
        findings.sort();
        let name = path.file_name().map_or_else(
            || path.display().to_string(),
            |n| n.to_string_lossy().into_owned(),
        );
        checked.push((name, tree, findings));
    }
    let files: Vec<report::Checked<'_>> = checked
        .iter()
        .map(|(name, tree, findings)| report::Checked {
            name,
            tree,
            findings,
        })
        .collect();
    Ok(report::markdown(&files))
}

/// SHA-256 of every file under `dir`, keyed by its path from the repository root
/// (`records/...`, taking `dir`'s own name as the first part).
fn hash_files(dir: &Path, prefix: &str, out: &mut BTreeMap<String, String>) -> anyhow::Result<()> {
    use sha2::{Digest as _, Sha256};
    for entry in std::fs::read_dir(dir).with_context(|| format!("reading {}", dir.display()))? {
        let entry = entry?;
        let name = format!("{prefix}/{}", entry.file_name().to_string_lossy());
        if entry.file_type()?.is_dir() {
            hash_files(&entry.path(), &name, out)?;
        } else {
            let bytes = std::fs::read(entry.path())?;
            let hash = Sha256::digest(&bytes)
                .iter()
                .fold(String::new(), |mut s, b| {
                    let _ = write!(s, "{b:02x}");
                    s
                });
            out.insert(name, hash);
        }
    }
    Ok(())
}

/// `gedcheck records`: the report, or an error when the archive has problems.
fn check_archive(gedcom: &Path, dir: &Path) -> anyhow::Result<String> {
    let records = read(gedcom)?;
    let index = dir.join("index.csv");
    let rows = archive::parse_index(
        &std::fs::read_to_string(&index).with_context(|| format!("reading {}", index.display()))?,
    )?;
    let prefix = dir.file_name().map_or_else(
        || "records".to_owned(),
        |n| n.to_string_lossy().into_owned(),
    );
    let mut files = BTreeMap::new();
    hash_files(dir, &prefix, &mut files)?;
    let report = archive::check(&records, &rows, &files);
    let text = archive::markdown(&report);
    if report.problems.is_empty() {
        Ok(text)
    } else {
        anyhow::bail!("{text}")
    }
}

/// `gedcheck land`: outlines and corners from the PLSS service into `out`.
fn land_json(table: &Path, out: &Path) -> anyhow::Result<String> {
    let rows = land::parse(&std::fs::read_to_string(table)?)?;
    let land = land::fetch(&rows, Path::new("."))?;
    std::fs::write(out, serde_json::to_string_pretty(&land)? + "\n")?;
    Ok(format!(
        "wrote {}: {} parcels, {} plats, {} sites\n",
        out.display(),
        land.parcels.len(),
        land.plats.len(),
        land.sites.len()
    ))
}

/// `gedcheck geocode`: look up the places not yet in `geo`, saving after each.
fn geocode_places(gedcom: &Path, geo: &Path) -> anyhow::Result<String> {
    let records = read(gedcom)?;
    let mut known = if geo.exists() {
        geocode::parse(&std::fs::read_to_string(geo)?)?
    } else {
        Vec::new()
    };
    let wanted = geocode::wanted(&records);
    let looked = geocode::run(&wanted, &mut known, |rows| {
        std::fs::write(geo, geocode::write(rows))
            .with_context(|| format!("writing {}", geo.display()))
    })?;
    Ok(format!(
        "{} places, {looked} lookups, {} found\n",
        known.len(),
        known.iter().filter(|g| g.at.is_some()).count()
    ))
}

/// `gedcheck site`: read the master, partials and research stories, write `<site>/people/`.
/// `research/people/open.md`: open questions by person id.
fn read_open(research: &Path) -> anyhow::Result<std::collections::BTreeMap<String, String>> {
    let path = research.join("open.md");
    if !path.exists() {
        return Ok(std::collections::BTreeMap::new());
    }
    Ok(
        site::story::blurb_sections(&std::fs::read_to_string(&path)?)
            .into_iter()
            .collect(),
    )
}

/// A file the family repository may leave out.
fn read_optional(path: &Path) -> anyhow::Result<Option<String>> {
    if path.exists() {
        Ok(Some(std::fs::read_to_string(path)?))
    } else {
        Ok(None)
    }
}

/// Everything a site build reads from a family repository, besides the tree.
struct Inputs {
    records: Vec<gedcom::Node>,
    header: String,
    footer: String,
    stories: std::collections::BTreeMap<String, String>,
    open: std::collections::BTreeMap<String, String>,
    /// Each region page's text, in `family.region_pages` order.
    region_pages: Vec<String>,
    home: String,
    archive_dir: PathBuf,
    scans: site::scans::Scans,
    geo: Vec<geocode::Geo>,
    land: Option<land::Land>,
    history: Option<site::view::lifelines::History>,
    photos: BTreeMap<String, site::view::lifelines::PhotoInfo>,
    finds: Option<String>,
    searches: Option<String>,
    pages: Vec<(String, String, String)>,
}

/// Each portrait's size, with its note from `data/portraits.json` (optional): what it shows and
/// where the person's head and shoulders are.
fn read_photos(
    scans: &site::scans::Scans,
    repo: &Path,
) -> anyhow::Result<BTreeMap<String, site::view::lifelines::PhotoInfo>> {
    let path = repo.join("data/portraits.json");
    let mut notes: BTreeMap<String, site::view::lifelines::PortraitNote> = read_optional(&path)?
        .map(|t| serde_json::from_str(&t))
        .transpose()
        .with_context(|| format!("reading {}", path.display()))?
        .unwrap_or_default();
    let mut out = BTreeMap::new();
    for scan in scans.portraits() {
        let file = repo.join(&scan.path);
        let (width, height) = image::image_dimensions(&file)
            .with_context(|| format!("reading the size of {}", file.display()))?;
        if out.contains_key(&scan.path) {
            continue;
        }
        out.insert(
            scan.path.clone(),
            site::view::lifelines::PhotoInfo {
                width,
                height,
                note: notes.remove(&scan.path),
            },
        );
    }
    if let Some(unknown) = notes.keys().next() {
        anyhow::bail!(
            "{}: {unknown} is not anyone's portrait in the tree",
            path.display()
        );
    }
    Ok(out)
}

fn read_inputs(
    gedcom: &Path,
    site: &Path,
    research: &Path,
    family: &config::Family,
) -> anyhow::Result<Inputs> {
    let records = read(gedcom)?;
    let partial = |name: &str| {
        let path = site.join("partials").join(name);
        std::fs::read_to_string(&path).with_context(|| format!("reading {}", path.display()))
    };
    let mut files = Vec::new();
    for entry in
        std::fs::read_dir(research).with_context(|| format!("reading {}", research.display()))?
    {
        let path = entry?.path();
        if path.extension().is_some_and(|e| e == "md") {
            files.push((path.display().to_string(), std::fs::read_to_string(&path)?));
        }
    }
    let stories = site::story::collect(files.iter().map(|(p, t)| (p.as_str(), t.as_str())));
    require_cited(&stories)?;
    let mut region_pages = Vec::new();
    for region in &family.region_pages {
        let path = site.join(&region.page);
        let text = std::fs::read_to_string(&path)
            .with_context(|| format!("reading {}", path.display()))?;
        region_pages.push(text);
    }
    let home_path = site.join("index.html");
    let home = std::fs::read_to_string(&home_path)
        .with_context(|| format!("reading {}", home_path.display()))?;
    let repo = site.parent().unwrap_or(Path::new("."));
    let archive_dir = repo.join("records");
    let scans = read_scans(&records, &archive_dir)?;
    let geo = read_optional(&repo.join("data/geo.tsv"))?
        .map(|t| geocode::parse(&t))
        .transpose()?
        .unwrap_or_default();
    let land: Option<land::Land> = read_optional(&repo.join("data/land.json"))?
        .map(|t| serde_json::from_str(&t))
        .transpose()?;
    let history_path = repo.join("data/eras.json");
    let history = read_optional(&history_path)?
        .map(|t| serde_json::from_str(&t))
        .transpose()
        .with_context(|| format!("reading {}", history_path.display()))?;
    let photos = read_photos(&scans, repo)?;
    Ok(Inputs {
        history,
        photos,
        finds: read_optional(&repo.join("research/finds.md"))?,
        searches: read_optional(&repo.join("research/searches.md"))?,
        open: read_open(research)?,
        pages: static_pages(site, &family.site.title)?,
        header: partial("header.html")?,
        footer: partial("footer.html")?,
        records,
        stories,
        region_pages,
        home,
        archive_dir,
        scans,
        geo,
        land,
    })
}

impl Inputs {
    fn options<'a>(
        &'a self,
        year: i32,
        family: &'a config::Family,
        region_pages: &'a [(String, &'a config::RegionPage)],
    ) -> site::Options<'a> {
        site::Options {
            year,
            root: &family.site.root,
            header: &self.header,
            stories: &self.stories,
            open: &self.open,
            region_pages,
            home: Some(&self.home),
            scans: &self.scans,
            pages: &self.pages,
            finds: self.finds.as_deref(),
            searches: self.searches.as_deref(),
            geo: &self.geo,
            land: self.land.as_ref(),
            history: self.history.as_ref(),
            photos: &self.photos,
        }
    }

    fn region_refs<'a>(&self, family: &'a config::Family) -> Vec<(String, &'a config::RegionPage)> {
        self.region_pages
            .iter()
            .cloned()
            .zip(&family.region_pages)
            .collect()
    }
}

/// `site-data.json` for the Astro site in `web/`: the pages as typed data (`site::view`).
fn write_export(
    gedcom: &Path,
    site_dir: &Path,
    research: &Path,
    out: &Path,
    year: i32,
    family: &config::Family,
) -> anyhow::Result<String> {
    let mut inputs = read_inputs(gedcom, site_dir, research, family)?;
    let tree = tree::build_with(&inputs.records, family.site.nicknames);
    // No page, chart or search entry names anyone who may be alive, the transcriptions too.
    let records = privacy::hide_living_names(&inputs.records, &tree, year);
    let living = privacy::living_full_names(&tree, year);
    let living: Vec<&str> = living.iter().map(String::as_str).collect();
    inputs.scans.map_texts(|t| privacy::redact_text(t, &living));
    for story in inputs.stories.values_mut() {
        *story = privacy::redact_text(story, &living);
    }
    let tree = tree::build_with(&records, family.site.nicknames);
    let regions = inputs.region_refs(family);
    let opts = inputs.options(year, family, &regions);
    let info = site::view::SiteInfo {
        title: family.site.title.clone(),
        url: family.site.url.clone(),
        header: inputs.header.clone(),
        footer: inputs.footer.clone(),
    };
    let data = site::export(&records, &tree, &opts, info).map_err(anyhow::Error::msg)?;
    std::fs::create_dir_all(out).with_context(|| format!("creating {}", out.display()))?;
    let path = out.join("site-data.json");
    std::fs::write(&path, serde_json::to_string(&data)?)
        .with_context(|| format!("writing {}", path.display()))?;
    Ok(format!(
        "wrote {}: {} person pages, {} living family pages\n",
        path.display(),
        data.people.len(),
        data.living.len()
    ))
}

/// `gedcheck check-site`: every page of a built site, read back and checked.
fn check_built_site(
    gedcom: &Path,
    built: &Path,
    site: &Path,
    year: i32,
    family: &config::Family,
) -> anyhow::Result<String> {
    let records = read(gedcom)?;
    let tree = tree::build_with(&records, family.site.nicknames);
    let header_path = site.join("partials").join("header.html");
    let header = std::fs::read_to_string(&header_path)
        .with_context(|| format!("reading {}", header_path.display()))?;
    let top = top_files(site)?;
    let pages = built_pages(built)?;
    let checks = site::Checks {
        year,
        root: &family.site.root,
        compiled_tree_credits: &family.site.compiled_tree_credits,
        header: &header,
        top_files: &top,
    };
    site::check_built(&records, &tree, &checks, &pages).map_err(anyhow::Error::msg)?;
    Ok(format!(
        "checked {} pages in {}: no living details, no compiled trees named, one nav, every link built\n",
        pages.len(),
        built.display()
    ))
}

/// The HTML and JSON files under `dir`, with paths from `dir` as the site sees them.
fn built_pages(dir: &Path) -> anyhow::Result<Vec<site::Page>> {
    let mut pages = Vec::new();
    let mut stack = vec![dir.to_path_buf()];
    while let Some(d) = stack.pop() {
        for entry in std::fs::read_dir(&d).with_context(|| format!("reading {}", d.display()))? {
            let path = entry?.path();
            if path.is_dir() {
                stack.push(path);
                continue;
            }
            let wanted = path
                .extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("html") || e.eq_ignore_ascii_case("json"));
            if !wanted {
                continue;
            }
            let rel = path.strip_prefix(dir)?;
            let rel: Vec<String> = rel
                .components()
                .map(|c| c.as_os_str().to_string_lossy().into_owned())
                .collect();
            pages.push(site::Page {
                path: rel.join("/"),
                html: std::fs::read_to_string(&path)
                    .with_context(|| format!("reading {}", path.display()))?,
            });
        }
    }
    pages.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(pages)
}

/// The HTML pages directly in `dir` and in `dir/people/`, by path from the site root.
fn built_html_pages(dir: &Path) -> anyhow::Result<Vec<site::Page>> {
    let mut pages = Vec::new();
    for (folder, prefix) in [(dir.to_path_buf(), ""), (dir.join("people"), "people/")] {
        for entry in
            std::fs::read_dir(&folder).with_context(|| format!("reading {}", folder.display()))?
        {
            let path = entry?.path();
            let html = path
                .extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("html"));
            if let (true, Some(name)) = (html, path.file_name().and_then(|n| n.to_str())) {
                pages.push(site::Page {
                    path: format!("{prefix}{name}"),
                    html: std::fs::read_to_string(&path)
                        .with_context(|| format!("reading {}", path.display()))?,
                });
            }
        }
    }
    pages.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(pages)
}

/// `gedcheck finish`: what the Rust build does after writing its pages, done to the Astro build.
/// The word index is made from the generated pages only, before the hand-written ones are added,
/// as `site` makes it.
fn finish(
    gedcom: &Path,
    site: &Path,
    research: &Path,
    built: &Path,
    family: &config::Family,
) -> anyhow::Result<String> {
    let generated = built_html_pages(built)?;
    let text = site::search_text(&generated);
    std::fs::write(built.join("search-text.json"), text)?;
    let header_path = site.join("partials/header.html");
    let header = std::fs::read_to_string(&header_path)
        .with_context(|| format!("reading {}", header_path.display()))?;
    let mut added = 0;
    for name in top_files(site)? {
        let to = built.join(&name);
        if to.exists() {
            continue;
        }
        let html = std::fs::read_to_string(site.join(&name))?;
        std::fs::write(&to, site::with_shared_header(&name, &html, &header))?;
        added += 1;
    }
    let top: Vec<site::Page> = built_html_pages(built)?
        .into_iter()
        .filter(|p| !p.path.contains('/'))
        .collect();
    site::check_nav(&top, &header).map_err(anyhow::Error::msg)?;
    let copied = copy_static(site, built)?;
    let inputs = read_inputs(gedcom, site, research, family)?;
    let images = write_scans(&inputs.scans, &inputs.archive_dir, built)?;
    if let Some(land) = &inputs.land {
        write_overlays(
            &inputs.scans,
            land,
            site.parent().unwrap_or(Path::new(".")),
            built,
        )?;
    }
    stamp_pages(built)?;
    seo(
        built,
        &family.site.url,
        &family.site.title,
        &family.site.indexed,
    )?;
    Ok(format!(
        "finished {}: {} generated pages indexed, {added} hand-written pages added, \
         {copied} static files copied, {images} record images\n",
        built.display(),
        generated.len()
    ))
}

/// The family's own files that are not pages: vendored scripts, images, fonts. Anything the
/// Astro build already wrote wins, so the toolkit's built scripts replace stale family copies.
/// Partials, the generated `people/` and `records/` folders and the old `build/` folder are
/// left out.
fn copy_static(site: &Path, built: &Path) -> anyhow::Result<usize> {
    const SKIP: &[&str] = &["partials", "people", "records", "build"];
    let mut copied = 0;
    let mut stack = vec![site.to_path_buf()];
    while let Some(dir) = stack.pop() {
        for entry in
            std::fs::read_dir(&dir).with_context(|| format!("reading {}", dir.display()))?
        {
            let path = entry?.path();
            let rel = path.strip_prefix(site)?;
            if path.is_dir() {
                if dir != site || !SKIP.iter().any(|s| rel == Path::new(s)) {
                    stack.push(path);
                }
                continue;
            }
            if path
                .extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("html"))
            {
                continue;
            }
            let to = built.join(rel);
            if to.exists() {
                continue;
            }
            if let Some(parent) = to.parent() {
                std::fs::create_dir_all(parent)?;
            }
            std::fs::copy(&path, &to).with_context(|| format!("copying {}", path.display()))?;
            copied += 1;
        }
    }
    Ok(copied)
}

/// Every factual sentence carries its own citation, so an uncited sentence stops the build
/// before anything is written.
fn require_cited(stories: &std::collections::BTreeMap<String, String>) -> anyhow::Result<()> {
    let uncited: Vec<String> = stories
        .iter()
        .flat_map(|(id, s)| {
            site::story::uncited(s)
                .into_iter()
                .map(move |line| format!("{id}: {line}"))
        })
        .collect();
    if uncited.is_empty() {
        return Ok(());
    }
    anyhow::bail!(
        "{} story sentences have no citation of their own:\n{}",
        uncited.len(),
        uncited.join("\n")
    )
}

fn top_files(site: &Path) -> anyhow::Result<Vec<String>> {
    let mut out = Vec::new();
    for entry in std::fs::read_dir(site).with_context(|| format!("reading {}", site.display()))? {
        let path = entry?.path();
        if path
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("html"))
            && let Some(name) = path.file_name().and_then(|n| n.to_str())
        {
            out.push(name.to_owned());
        }
    }
    Ok(out)
}

fn static_pages(site: &Path, site_title: &str) -> anyhow::Result<Vec<(String, String, String)>> {
    let between = |text: &str, start: &str, end: &str| {
        text.split_once(start)
            .and_then(|(_, rest)| rest.split_once(end))
            .map(|(inner, _)| inner.trim().to_owned())
    };
    let mut pages = Vec::new();
    for entry in std::fs::read_dir(site).with_context(|| format!("reading {}", site.display()))? {
        let path = entry?.path();
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        let html = path
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("html"));
        if !html || name == "family.html" {
            continue;
        }
        let text = std::fs::read_to_string(&path)
            .with_context(|| format!("reading {}", path.display()))?;
        let Some(title) = between(&text, "<title>", "</title>") else {
            continue;
        };
        let title = title
            .trim_end_matches(&format!(" · {site_title}"))
            .replace("&amp;", "&");
        let summary =
            between(&text, "<meta name=\"description\" content=\"", "\"").unwrap_or_default();
        pages.push((name.to_owned(), title, summary));
    }
    pages.sort();
    Ok(pages)
}

fn read_scans(records: &[gedcom::Node], dir: &Path) -> anyhow::Result<site::scans::Scans> {
    let index = dir.join("index.csv");
    let rows = archive::parse_index(
        &std::fs::read_to_string(&index).with_context(|| format!("reading {}", index.display()))?,
    )?;
    let mut texts = std::collections::BTreeMap::new();
    let root = dir.parent().unwrap_or(Path::new("."));
    for obj in records.iter().filter(|r| r.tag == "OBJE") {
        let Some(file) = obj.first("FILE") else {
            continue;
        };
        let Some(rel) = file.value.strip_prefix("../") else {
            continue;
        };
        if Path::new(rel)
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("md"))
        {
            let path = root.join(rel);
            let text = std::fs::read_to_string(&path)
                .with_context(|| format!("reading {}", path.display()))?;
            texts.insert(rel.to_owned(), text);
        }
    }
    // Transcriptions kept beside an image, linked or not.
    for row in &rows {
        let Some(folder) = Path::new(&row.file).parent() else {
            continue;
        };
        for name in ["transcription.md", "translation.md"] {
            let rel = format!("{}/{name}", folder.display());
            let path = root.join(&rel);
            if !texts.contains_key(&rel) && path.exists() {
                let text = std::fs::read_to_string(&path)
                    .with_context(|| format!("reading {}", path.display()))?;
                texts.insert(rel, text);
            }
        }
    }
    Ok(site::scans::collect(records, &rows, &texts))
}

/// Writes a web-sized copy of each publishable scan to `<site>/records/`, after clearing it so
/// a scan that stops being publishable leaves the site too.
/// Gives every page's links to the stylesheet and scripts a version from their contents, so a
/// deploy reaches readers past the CDN's cache. Hand-written top-level pages are stamped in
/// place too.
fn stamp_pages(site: &Path) -> anyhow::Result<()> {
    use sha2::{Digest, Sha256};
    let mut assets = vec!["style.css".to_owned()];
    for entry in std::fs::read_dir(site.join("assets"))? {
        let path = entry?.path();
        let script = path
            .extension()
            .is_some_and(|e| e.eq_ignore_ascii_case("js"));
        if let (true, Some(name)) = (script, path.file_name().and_then(|n| n.to_str())) {
            assets.push(format!("assets/{name}"));
        }
    }
    let mut versions = Vec::new();
    for asset in assets {
        let bytes = std::fs::read(site.join(&asset)).with_context(|| format!("reading {asset}"))?;
        let hash = Sha256::digest(&bytes);
        let short = hash.iter().take(4).fold(String::new(), |mut s, b| {
            let _ = write!(s, "{b:02x}");
            s
        });
        versions.push((asset, short));
    }
    for dir in [site.to_path_buf(), site.join("people")] {
        for entry in std::fs::read_dir(&dir)? {
            let path = entry?.path();
            if !path
                .extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("html"))
            {
                continue;
            }
            let html = std::fs::read_to_string(&path)
                .with_context(|| format!("reading {}", path.display()))?;
            let stamped = site::html::stamp(&html, &versions);
            if stamped != html {
                std::fs::write(&path, stamped)
                    .with_context(|| format!("writing {}", path.display()))?;
            }
        }
    }
    Ok(())
}

/// Allows crawlers to fetch every page so search engines can read `noindex` tags on pages outside
/// `indexed` and remove them from results (blocking with `Disallow: /` prevents crawlers from
/// seeing `noindex`).
fn robots(site_url: &str) -> String {
    format!("User-agent: *\nAllow: /\n\nSitemap: {site_url}sitemap.xml\n")
}

/// Search-engine basics: a canonical link and preview tags on every page, `noindex, nofollow` on
/// every page outside `indexed`, and a `robots.txt` and `sitemap.xml` pointing to `indexed` pages.
fn seo(site: &Path, site_url: &str, site_title: &str, indexed: &[String]) -> anyhow::Result<()> {
    let mut urls = Vec::new();
    for (dir, prefix) in [(site.to_path_buf(), ""), (site.join("people"), "people/")] {
        let mut paths: Vec<_> = std::fs::read_dir(&dir)?
            .filter_map(|e| e.ok().map(|e| e.path()))
            .collect();
        paths.sort();
        for path in paths {
            let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
                continue;
            };
            if !path
                .extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("html"))
            {
                continue;
            }
            let rel = format!("{prefix}{name}");
            let html = std::fs::read_to_string(&path)
                .with_context(|| format!("reading {}", path.display()))?;
            let want_indexed = indexed.contains(&rel);
            let mut tagged = site::html::seo_tags(&html, &format!("{site_url}{rel}"), site_title);
            if !want_indexed {
                tagged = site::html::noindex_tag(&tagged);
            }
            if tagged != html {
                std::fs::write(&path, &tagged)
                    .with_context(|| format!("writing {}", path.display()))?;
            }
            if want_indexed && !tagged.contains("content=\"noindex") {
                urls.push(rel);
            }
        }
    }
    let mut map = String::from(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n",
    );
    for url in &urls {
        let _ = writeln!(
            map,
            "  <url><loc>{site_url}{}</loc></url>",
            url.replace('&', "&amp;")
        );
    }
    map.push_str("</urlset>\n");
    std::fs::write(site.join("sitemap.xml"), map)?;
    std::fs::write(site.join("robots.txt"), robots(site_url))?;
    Ok(())
}

/// The see-through plat copies the map lays over the land.
/// `root` is the family repository the plat images are named from; `site` is where they go.
fn write_overlays(
    scans: &site::scans::Scans,
    land: &land::Land,
    root: &Path,
    site: &Path,
) -> anyhow::Result<()> {
    for plat in site::land::shown(scans, land) {
        let from = root.join(&plat.image);
        let img = image::open(&from).with_context(|| format!("reading {}", from.display()))?;
        let to = site.join(site::land::overlay_path(plat));
        if let Some(parent) = to.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let saved = if plat.colour {
            let longest = site::land::COLOUR_SIDE;
            img.resize(longest, longest, image::imageops::FilterType::Lanczos3)
                .to_rgb8()
                .save(&to)
        } else {
            site::land::overlay(&img, &plat.blank).save(&to)
        };
        saved.with_context(|| format!("writing {}", to.display()))?;
    }
    Ok(())
}

fn write_scans(scans: &site::scans::Scans, archive: &Path, site: &Path) -> anyhow::Result<usize> {
    const WIDTH: u32 = 1600;
    let out_dir = site.join("records");
    if out_dir.exists() {
        std::fs::remove_dir_all(&out_dir)
            .with_context(|| format!("clearing {}", out_dir.display()))?;
    }
    let root = archive.parent().unwrap_or(Path::new("."));
    let mut count = 0;
    for scan in scans.images() {
        let from = root.join(&scan.path);
        let to = site.join(scan.web_path());
        if let Some(parent) = to.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let mut img = image::open(&from)
            .with_context(|| format!("reading {}", from.display()))?
            .to_rgb8();
        // Black out what the record says about living people before anything is scaled.
        for r in &scan.redact {
            for y in r.y..(r.y + r.height).min(img.height()) {
                for x in r.x..(r.x + r.width).min(img.width()) {
                    img.put_pixel(x, y, image::Rgb([0, 0, 0]));
                }
            }
        }
        let img = image::DynamicImage::ImageRgb8(img);
        // The source page's full-size copy: the biggest image we have, redactions kept.
        let full = site.join(scan.full_path());
        let mut file = std::io::BufWriter::new(
            std::fs::File::create(&full).with_context(|| format!("writing {}", full.display()))?,
        );
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut file, 85)
            .encode_image(&img.to_rgb8())
            .with_context(|| format!("encoding {}", full.display()))?;
        let img = if img.width() > WIDTH {
            img.resize(WIDTH, u32::MAX, image::imageops::FilterType::Lanczos3)
        } else {
            img
        };
        let mut file = std::io::BufWriter::new(
            std::fs::File::create(&to).with_context(|| format!("writing {}", to.display()))?,
        );
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut file, 80)
            .encode_image(&img.to_rgb8())
            .with_context(|| format!("encoding {}", to.display()))?;
        count += 1;
    }
    // Whole documents go up exactly as the archive supplied them (less any pages left out
    // before they were filed).
    for doc in scans.documents() {
        let to = site.join(&doc.path);
        if let Some(parent) = to.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::copy(root.join(&doc.path), &to)
            .with_context(|| format!("copying {}", doc.path))?;
    }
    Ok(count)
}

/// The Geni GEDCOM 5.5.1 export converted to GEDCOM 7.
fn convert7(gedcom: &Path, out: &Path, date: &str) -> anyhow::Result<String> {
    let records = read(gedcom)?;
    let note = format!(
        "Converted from the Geni GEDCOM 5.5.1 export {} on {date}.",
        gedcom
            .file_name()
            .map_or_else(String::new, |n| n.to_string_lossy().into_owned())
    );
    let opts = ged7::convert::Options { date, note: &note };
    let (converted, summary) = ged7::convert::from_551(&records, &opts);
    std::fs::write(out, gedcom::serialize(&converted))
        .with_context(|| format!("writing {}", out.display()))?;
    Ok(format!("wrote {}: {summary:?}\n", out.display()))
}

/// `gedcheck validate`: every rule the GEDCOM 7 specification sets, or an error listing them.
fn validate_report(gedcom: &Path) -> anyhow::Result<String> {
    let problems = ged7::validate::validate(&read(gedcom)?);
    let mut text = format!("{} problems\n", problems.len());
    for p in &problems {
        let _ = writeln!(text, "{}: {}", p.path, p.message);
    }
    if !problems.is_empty() {
        anyhow::bail!(text);
    }
    Ok(text)
}

/// `gedcheck place-citations`: move citations to the facts they support, if the result is valid.
fn place_citations(gedcom: &Path) -> anyhow::Result<String> {
    let mut records = read(gedcom)?;
    let summary = ged7::citations::place(&mut records);
    let problems = ged7::validate::validate(&records);
    if let Some(p) = problems.first() {
        anyhow::bail!(
            "not written: {} problems, first {}: {}",
            problems.len(),
            p.path,
            p.message
        );
    }
    std::fs::write(gedcom, gedcom::serialize(&records))
        .with_context(|| format!("writing {}", gedcom.display()))?;
    Ok(format!("wrote {}: {summary:?}\n", gedcom.display()))
}

fn main() -> anyhow::Result<()> {
    let cli = Cli::parse();
    let output = match cli.command {
        Command::Check { gedcoms } => check_report(&gedcoms)?,
        Command::Convert7 { gedcom, out, date } => convert7(&gedcom, &out, &date)?,
        Command::Validate { gedcom } => validate_report(&gedcom)?,
        Command::PlaceCitations { gedcom } => place_citations(&gedcom)?,
        Command::Records { gedcom, dir } => check_archive(&gedcom, &dir)?,
        Command::Sources { gedcom } => ged7::sources::listing(&read(&gedcom)?),
        Command::Export {
            gedcom,
            out,
            site,
            research,
            year,
        } => write_export(
            &gedcom,
            &site,
            &research,
            &out,
            year,
            &config::read(&cli.config)?,
        )?,
        Command::CheckSite {
            gedcom,
            built,
            site,
            year,
        } => check_built_site(&gedcom, &built, &site, year, &config::read(&cli.config)?)?,
        Command::Finish {
            gedcom,
            built,
            site,
            research,
        } => finish(
            &gedcom,
            &site,
            &research,
            &built,
            &config::read(&cli.config)?,
        )?,
        Command::Export551 { gedcom, out } => {
            let (records, summary) = ged7::export551::to_551(
                &read(&gedcom)?,
                env!("CARGO_PKG_VERSION"),
                config::read(&cli.config)?.submitter(),
            );
            std::fs::write(&out, ged7::export551::to_text(&records))
                .with_context(|| format!("writing {}", out.display()))?;
            format!("wrote {}: {summary:?}\n", out.display())
        }
        Command::Geocode { gedcom, geo } => geocode_places(&gedcom, &geo)?,
        Command::Land { table, out } => land_json(&table, &out)?,
        Command::Public { gedcom, out, year } => {
            let records = read(&gedcom)?;
            let tree = tree::build(&records);
            // The download names no one who may be alive either.
            let records = privacy::hide_living_names(&records, &tree, year);
            let tree = tree::build(&records);
            let public = privacy::public_copy(&records, &tree, year);
            let (public, _) = ged7::export551::to_551(
                &public,
                env!("CARGO_PKG_VERSION"),
                config::read(&cli.config)?.submitter(),
            );
            std::fs::write(&out, ged7::export551::to_text(&public))
                .with_context(|| format!("writing {}", out.display()))?;
            let living = tree
                .people
                .values()
                .filter(|p| privacy::is_living(p, &tree, year))
                .count();
            format!(
                "wrote {}: {} people, {living} reduced to name only\n",
                out.display(),
                tree.people.len()
            )
        }
    };
    #[expect(clippy::print_stdout, reason = "this is a CLI; stdout is its output")]
    {
        print!("{output}");
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The example family exported twice gives byte-identical data: no hash-map order or
    /// unstable sort decides what the site shows (issue #1).
    #[test]
    fn exporting_the_example_family_twice_gives_the_same_bytes() {
        let example = Path::new(env!("CARGO_MANIFEST_DIR")).join("example");
        let family = config::read(&example.join("family.toml")).unwrap();
        let out = std::env::temp_dir().join(format!("gedcheck-determinism-{}", std::process::id()));
        let export = |name: &str| {
            let dir = out.join(name);
            write_export(
                &example.join("data/tree.ged"),
                &example.join("site"),
                &example.join("research/people"),
                &dir,
                2026,
                &family,
            )
            .unwrap();
            std::fs::read(dir.join("site-data.json")).unwrap()
        };
        let (first, second) = (export("a"), export("b"));
        std::fs::remove_dir_all(&out).unwrap();
        assert!(first == second, "two exports of the same tree differ");
    }
}
