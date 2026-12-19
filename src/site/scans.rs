//! Record scans on person pages: each cited source's images from `records/` that
//! `records/index.csv` marks publishable, linked to the record's page at the archive, with our
//! transcription and translation beneath.

pub(super) mod render;

use std::collections::BTreeMap;
use std::fmt::Write as _;

use super::html::escape;
use super::view::{self, DocumentLink, ReadingParagraph, RecordImage, RecordPart, Span};
use crate::archive::{Redaction, Row};
use crate::gedcom::Node;

/// One image of a record, as the site serves it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Scan {
    /// Path from the site root: `records/<folder>/<file>`, the web-sized copy.
    pub path: String,
    pub title: String,
    /// The image's own page at the archive.
    pub archive: String,
    /// Who holds the original, for the credit line.
    pub credit: String,
    /// Boxes to black out on the site's copy.
    pub redact: Vec<Redaction>,
    /// The source whose page shows this image, when a source links it.
    pub source: Option<String>,
    /// A photograph (`FORM` with `MEDI PHOTO`), not a page of writing: it has nothing to transcribe.
    pub photo: bool,
}

impl Scan {
    /// Where the site serves its copy: the same path, always as a JPEG.
    pub fn web_path(&self) -> String {
        match self.path.rsplit_once('.') {
            Some((stem, ext)) if !ext.eq_ignore_ascii_case("jpg") => format!("{stem}.jpg"),
            _ => self.path.clone(),
        }
    }

    /// The full-size copy the source page opens: `<stem>-full.jpg`.
    pub fn full_path(&self) -> String {
        let web = self.web_path();
        match web.rsplit_once('.') {
            Some((stem, ext)) => format!("{stem}-full.{ext}"),
            None => format!("{web}-full"),
        }
    }

    /// Where a click on the image goes: the source's page, or the archive.
    pub fn target(&self) -> String {
        self.source
            .as_deref()
            .map_or_else(|| self.archive.clone(), super::sources::file)
    }
}

/// The transcription and translation kept with a record.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Reading {
    pub transcription: String,
    pub translation: String,
}

impl Scans {
    /// Every transcription, translation and title passed through `f`, as for taking out living names.
    pub fn map_texts(&mut self, f: impl Fn(&str) -> String) {
        for r in self
            .readings
            .values_mut()
            .chain(self.by_folder.values_mut())
        {
            r.transcription = f(&r.transcription);
            r.translation = f(&r.translation);
        }
        let scans = self
            .by_source
            .values_mut()
            .flatten()
            .chain(self.portraits.values_mut())
            .chain(self.photos.values_mut().flatten());
        for scan in scans {
            scan.title = f(&scan.title);
        }
        for doc in self.documents.values_mut().flatten() {
            doc.title = f(&doc.title);
        }
    }
}

#[derive(Debug, Default)]
pub struct Scans {
    by_source: BTreeMap<String, Vec<Scan>>,
    readings: BTreeMap<String, Reading>,
    /// The transcription and translation kept in each image folder (`records/<folder>`).
    by_folder: BTreeMap<String, Reading>,
    /// A person's portrait: an image linked from their own record.
    portraits: BTreeMap<String, Scan>,
    /// A person's other photographs, after the portrait, in the order their record links them.
    photos: BTreeMap<String, Vec<Scan>>,
    /// Whole documents (PDFs) a source links, published as they are.
    documents: BTreeMap<String, Vec<Document>>,
}

/// A whole file published beside a source's images, such as an archive's PDF of a case file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Document {
    /// From the repository root: "records/<folder>/<name>.pdf"; served at the same path.
    pub path: String,
    pub title: String,
    pub credit: String,
}

/// "../records/digitalarkivet-10000-1/img1.jpg" to ("records/digitalarkivet-10000-1", "img1.jpg").
fn split(file: &str) -> Option<(&str, &str)> {
    file.strip_prefix("../")?.rsplit_once('/')
}

/// The image's page at the archive. Digitalarkivet folders are named
/// `digitalarkivet-<view>-<image>` and their images `img<n>.jpg` (or `card.jpg`, the folder's
/// own image); anything else links to the source's publication URL.
fn archive_url(folder: &str, name: &str, source: &Node) -> String {
    let base = folder.trim_start_matches("records/");
    if let Some(rest) = base.strip_prefix("digitalarkivet-")
        && let Some((view, first)) = rest.split_once('-')
    {
        let image = name
            .strip_prefix("img")
            .and_then(|n| n.strip_suffix(".jpg"))
            .unwrap_or(first);
        return format!("https://media.digitalarkivet.no/view/{view}/{image}");
    }
    let publ = source.text("PUBL");
    publ.find("http")
        .map(|i| publ[i..].split_whitespace().next().unwrap_or("").to_owned())
        .unwrap_or_default()
}

/// The credit line: the index row's, or the archive the folder name says.
fn credit(folder: &str, row: Option<&Row>) -> String {
    match row.map(|r| r.credit.trim()) {
        Some(c) if !c.is_empty() => c.to_owned(),
        _ => holder(folder).to_owned(),
    }
}

fn holder(folder: &str) -> &'static str {
    let base = folder.trim_start_matches("records/");
    if base.starts_with("digitalarkivet-") {
        "Arkivverket, Digitalarkivet"
    } else if base.starts_with("nb-") {
        "Nasjonalbiblioteket"
    } else {
        "the archive"
    }
}

/// Gathers the publishable scans of every source. `texts` maps `records/...md` paths to their
/// contents, read by the caller.
pub fn collect(records: &[Node], rows: &[Row], texts: &BTreeMap<String, String>) -> Scans {
    let rows: BTreeMap<&str, &Row> = rows.iter().map(|r| (r.file.as_str(), r)).collect();
    let objects: BTreeMap<&str, &Node> = records
        .iter()
        .filter(|r| r.tag == "OBJE")
        .filter_map(|r| Some((r.xref.as_deref()?, r)))
        .collect();
    let mut scans = Scans::default();
    // Each publishable image, by its OBJE id, as the first source linking it shows it.
    let mut archives: BTreeMap<&str, Scan> = BTreeMap::new();
    for source in records.iter().filter(|r| r.tag == "SOUR") {
        let Some(xref) = source.xref.as_deref() else {
            continue;
        };
        for link in source.all("OBJE") {
            let Some(obj) = objects.get(link.value.as_str()) else {
                continue;
            };
            let file = obj.first("FILE");
            let Some((folder, name)) = file.and_then(|f| split(&f.value)) else {
                continue;
            };
            let path = format!("{folder}/{name}");
            if name == "transcription.md" || name == "translation.md" {
                let reading = scans.readings.entry(xref.to_owned()).or_default();
                let text = texts.get(&path).cloned().unwrap_or_default();
                if name == "transcription.md" {
                    reading.transcription = text;
                } else {
                    reading.translation = text;
                }
            } else if name.to_ascii_lowercase().ends_with(".pdf") {
                if let Some(row) = rows.get(path.as_str()).filter(|r| r.publishable) {
                    let title = file.map_or("", |f| f.text("TITL")).to_owned();
                    scans.add_document(xref, folder, path, title, row);
                }
            } else if let Some(row) = rows.get(path.as_str()).filter(|r| r.publishable) {
                let scan = Scan {
                    archive: archive_url(folder, name, source),
                    credit: credit(folder, Some(row)),
                    redact: row.redact.clone(),
                    title: file.map_or("", |f| f.text("TITL")).to_owned(),
                    source: Some(xref.to_owned()),
                    photo: is_photo(file),
                    path,
                };
                // A transcription kept beside the image counts even with no OBJE of its own.
                for (file, slot) in [("transcription.md", 0), ("translation.md", 1)] {
                    let Some(text) = texts.get(&format!("{folder}/{file}")) else {
                        continue;
                    };
                    let own = scans.by_folder.entry(folder.to_owned()).or_default();
                    if slot == 0 {
                        own.transcription.clone_from(text);
                    } else {
                        own.translation.clone_from(text);
                    }
                    let reading = scans.readings.entry(xref.to_owned()).or_default();
                    let field = if slot == 0 {
                        &mut reading.transcription
                    } else {
                        &mut reading.translation
                    };
                    if field.is_empty() {
                        field.clone_from(text);
                    }
                }
                archives.insert(link.value.as_str(), scan.clone());
                scans
                    .by_source
                    .entry(xref.to_owned())
                    .or_default()
                    .push(scan);
            }
        }
    }
    // A portrait is an image the person's own record links: the one marked `_PRIM Y`, else the
    // first. Linked by a source too, it takes that source's archive page; a family photo no
    // source links (an Ancestry member upload) is credited and linked from its index row.
    for person in records.iter().filter(|r| r.tag == "INDI") {
        let Some(xref) = person.xref.as_deref() else {
            continue;
        };
        let mut links: Vec<&Node> = person.all("OBJE").collect();
        links.sort_by_key(|l| l.text("_PRIM") != "Y");
        let mut found = links
            .iter()
            .filter_map(|link| portrait_from(link, &archives, &objects, &rows));
        if let Some(scan) = found.next() {
            scans.portraits.insert(xref.to_owned(), scan);
        }
        let rest: Vec<Scan> = found.collect();
        if !rest.is_empty() {
            scans.photos.insert(xref.to_owned(), rest);
        }
    }
    scans
}

/// The portrait a person's OBJE link points to: the image as a source shows it, else a family
/// photo credited and linked from its index row.
fn portrait_from(
    link: &Node,
    archives: &BTreeMap<&str, Scan>,
    objects: &BTreeMap<&str, &Node>,
    rows: &BTreeMap<&str, &Row>,
) -> Option<Scan> {
    if let Some(scan) = archives.get(link.value.as_str()) {
        return Some(scan.clone());
    }
    let file = objects.get(link.value.as_str())?.first("FILE")?;
    let (folder, name) = split(&file.value)?;
    let path = format!("{folder}/{name}");
    let row = rows
        .get(path.as_str())
        .filter(|r| r.publishable && !r.from_url.is_empty())?;
    Some(Scan {
        archive: row.from_url.clone(),
        credit: credit(folder, Some(row)),
        redact: row.redact.clone(),
        title: file.text("TITL").to_owned(),
        source: None,
        photo: is_photo(Some(file)),
        path,
    })
}

/// Whether an OBJE's FILE is marked a photograph: `2 FORM ...` with `3 MEDI PHOTO`.
fn is_photo(file: Option<&Node>) -> bool {
    file.and_then(|f| f.first("FORM"))
        .is_some_and(|form| form.text("MEDI").eq_ignore_ascii_case("PHOTO"))
}

impl Scans {
    fn add_document(&mut self, source: &str, folder: &str, path: String, title: String, row: &Row) {
        self.documents
            .entry(source.to_owned())
            .or_default()
            .push(Document {
                title,
                credit: credit(folder, Some(row)),
                path,
            });
    }

    /// Every image the site must serve, once each.
    pub fn images(&self) -> Vec<&Scan> {
        let mut seen = std::collections::BTreeSet::new();
        self.by_source
            .values()
            .flatten()
            .chain(self.portraits.values())
            .chain(self.photos.values().flatten())
            .filter(|s| seen.insert(s.path.as_str()))
            .collect()
    }

    /// Every person's portrait.
    pub fn portraits(&self) -> impl Iterator<Item = &Scan> {
        self.portraits.values()
    }

    /// Every photo of the person after the infobox portrait, for the Photographs section.
    pub fn photos_of(&self, xref: &str) -> &[Scan] {
        self.photos.get(xref).map_or(&[], Vec::as_slice)
    }

    /// The "Records" section for a page: one figure per cited source that has scans, in
    /// reference order. `cited` is (reference number, source xref). Empty when none has.
    pub fn section(&self, cited: &[(usize, String)], titles: &BTreeMap<&str, &Node>) -> String {
        let mut out = String::new();
        for (n, source) in cited {
            let Some(images) = self.by_source.get(source) else {
                continue;
            };
            let title = titles.get(source.as_str()).map_or("", |s| s.text("TITL"));
            let _ = writeln!(
                out,
                "<figure class=\"scan\">\n<figcaption><b>{}</b> <a href=\"#ref-{n}\">[{n}]</a></figcaption>",
                escape(title)
            );
            // Each folder holds one record's pages and its transcription: show the pages, then
            // that transcription, so a file of many records pairs every page with its own text.
            let folder = |img: &Scan| img.path.rsplit_once('/').map_or("", |(f, _)| f).to_owned();
            let folders: std::collections::BTreeSet<String> = images.iter().map(folder).collect();
            out.push_str("<div class=\"scan-groups\">\n");
            let mut start = 0;
            while start < images.len() {
                let here = folder(&images[start]);
                let end = images[start..]
                    .iter()
                    .position(|img| folder(img) != here)
                    .map_or(images.len(), |k| start + k);
                out.push_str("<div class=\"scan-group\">\n<div class=\"scan-images\">\n");
                for img in &images[start..end] {
                    let _ = writeln!(
                        out,
                        "<a href=\"{0}\" title=\"Open the source: the full-size image, the original at {2}, the transcription\"><img src=\"../{1}\" alt=\"{3}\" loading=\"lazy\"></a>",
                        escape(&img.target()),
                        escape(&img.web_path()),
                        escape(&img.credit),
                        escape(&img.title)
                    );
                }
                out.push_str("</div>\n");
                let reading = self.by_folder.get(&here).or_else(|| {
                    (folders.len() == 1)
                        .then(|| self.readings.get(source))
                        .flatten()
                });
                let html = reading.map(reading_html).unwrap_or_default();
                if html.is_empty() {
                    out.push_str("<p class=\"hatnote\">Not yet transcribed.</p>\n");
                } else {
                    out.push_str(&html);
                }
                out.push_str("</div>\n");
                start = end;
            }
            out.push_str("</div>\n<p class=\"scan-credit\">");
            let links: Vec<String> = images
                .iter()
                .map(|img| {
                    format!(
                        "<a href=\"{}\">{}</a>",
                        escape(&img.archive),
                        escape(img.title.rsplit(", ").next().unwrap_or(&img.title))
                    )
                })
                .collect();
            let _ = writeln!(
                out,
                "Original: {}. View at the archive: {}.</p>",
                escape(&images[0].credit),
                links.join(" · ")
            );
            out.push_str("</figure>\n");
        }
        if out.is_empty() {
            return out;
        }
        format!(
            "<h2>Records</h2>\n<p class=\"hatnote\">Pages of the original records cited below. \
             Tap a page to open its source: the full-size image, the transcription and a link \
             to the original.</p>\n{out}"
        )
    }
}

impl Scans {
    /// A person's portrait, as the site serves it.
    pub fn portrait_of(&self, xref: &str) -> Option<&Scan> {
        self.portraits.get(xref)
    }

    /// A source's images.
    pub fn of(&self, source: &str) -> &[Scan] {
        self.by_source.get(source).map_or(&[], Vec::as_slice)
    }

    /// Every whole document the site must copy, once each.
    pub fn documents(&self) -> Vec<&Document> {
        let mut seen = std::collections::BTreeSet::new();
        self.documents
            .values()
            .flatten()
            .filter(|d| seen.insert(d.path.as_str()))
            .collect()
    }

    /// A source's whole documents, for its page.
    pub fn documents_of(&self, source: &str) -> Vec<DocumentLink> {
        self.documents
            .get(source)
            .into_iter()
            .flatten()
            .map(|doc| DocumentLink {
                path: doc.path.clone(),
                title: doc.title.clone(),
                credit: doc.credit.clone(),
            })
            .collect()
    }

    /// A source page's record: each image at full size with its credit and archive link, each
    /// folder's transcription after that folder's images, so a file of several records shows
    /// every one; pages of writing with none say "Not yet transcribed".
    pub fn record(&self, source: &str) -> Vec<RecordPart> {
        let mut out = Vec::new();
        let images = self.of(source);
        let folder = |img: &Scan| img.path.rsplit_once('/').map_or("", |(f, _)| f).to_owned();
        let folders: std::collections::BTreeSet<String> = images.iter().map(folder).collect();
        let mut shown = Vec::new();
        for (i, img) in images.iter().enumerate() {
            out.push(RecordPart::Image {
                image: RecordImage {
                    src: img.web_path(),
                    full: img.full_path(),
                    title: img.title.clone(),
                    credit: img.credit.clone(),
                    // A record the archive supplied directly has no page of its own there.
                    archive: Some(img.archive.clone()).filter(|a| !a.is_empty()),
                },
            });
            let here = folder(img);
            if images.get(i + 1).is_some_and(|next| folder(next) == here) {
                continue;
            }
            // One folder only: a transcription linked from the source itself counts too.
            let reading = self.by_folder.get(&here).or_else(|| {
                (folders.len() == 1)
                    .then(|| self.readings.get(source))
                    .flatten()
            });
            let photos_only = images.iter().filter(|i| folder(i) == here).all(|i| i.photo);
            match reading.and_then(reading_view) {
                Some(view) => {
                    out.push(RecordPart::Reading { reading: view });
                    shown.push(reading.cloned());
                }
                None if !photos_only => out.push(RecordPart::NotTranscribed),
                None => {}
            }
        }
        // A transcription linked from the source, not kept beside any of its images.
        if let Some(reading) = self.readings.get(source)
            && !shown.contains(&Some(reading.clone()))
            && (images.is_empty() || folders.len() > 1)
            && let Some(view) = reading_view(reading)
        {
            out.push(RecordPart::Reading { reading: view });
        }
        out
    }
}

/// The transcription's fenced block and the translation's paragraphs, folded away.
fn reading_html(reading: &Reading) -> String {
    reading_view(reading).map_or_else(String::new, |v| render::reading(&v, false))
}

/// A record's transcription and translation as data, or `None` when there is nothing to show.
fn reading_view(reading: &Reading) -> Option<view::Reading> {
    // A fenced block is the transcription; a file without one is all transcription after its
    // heading, with its opening note on how it was read shown as a note.
    let mut note = String::new();
    let blocks: Vec<&str> = reading
        .transcription
        .split("```")
        .skip(1)
        .step_by(2)
        .map(|b| b.trim_matches('\n'))
        .collect();
    let fenced: String = if blocks.is_empty() {
        let mut body = Vec::new();
        for para in reading.transcription.split("\n\n") {
            // A heading line is dropped; text straight under it is kept.
            let para = para.trim_matches('\n');
            let para = if para.starts_with('#') {
                para.split_once('\n').map_or("", |(_, rest)| rest)
            } else {
                para
            };
            if para.trim().is_empty() {
                continue;
            }
            if note.is_empty() && body.is_empty() && para.starts_with("Transcribed") {
                note = para.replace('\n', " ");
                continue;
            }
            body.push(para);
        }
        body.join("\n\n")
    } else {
        blocks.join("\n\n")
    };
    // The translator's notes and credit are not the record's words: they are set apart.
    let is_note = |p: &str| {
        [
            "Note:",
            "Notes:",
            "Translation by",
            "The record is in English",
        ]
        .iter()
        .any(|n| p.starts_with(n))
    };
    let translation: Vec<ReadingParagraph> = reading
        .translation
        .split("\n\n")
        .map(str::trim)
        .filter(|p| !p.is_empty() && !p.starts_with('#') && !p.starts_with("Faithful rather"))
        .map(|p| ReadingParagraph {
            note: is_note(p),
            spans: spans(&p.replace('\n', " ")),
        })
        .collect();
    if fenced.is_empty() && translation.is_empty() {
        return None;
    }
    Some(view::Reading {
        note: Some(note).filter(|n| !n.is_empty()),
        transcription: Some(fenced).filter(|f| !f.is_empty()),
        translation,
    })
}

/// `*word*` marks italics: every other run between asterisks, an unclosed one to the end.
fn spans(text: &str) -> Vec<Span> {
    text.split('*')
        .enumerate()
        .map(|(i, part)| Span {
            text: part.to_owned(),
            italic: i % 2 == 1,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gedcom;
    use googletest::prelude::*;

    /// A record's parts as the export writes them, to search like the page they make.
    fn json<T: serde::Serialize>(value: &T) -> String {
        serde_json::to_string(value).unwrap()
    }

    const MASTER: &str = "0 @S1@ SOUR\n1 TITL Tingbok 1801-1809\n1 PUBL Digitalarkivet image, https://media.digitalarkivet.no/view/10000/1\n\
                          1 OBJE @M1@\n1 OBJE @M2@\n1 OBJE @M3@\n1 _KIND original\n\
                          0 @S2@ SOUR\n1 TITL Census\n1 OBJE @M4@\n1 _KIND index\n\
                          0 @M1@ OBJE\n1 FILE ../records/digitalarkivet-10000-1/img1.jpg\n2 FORM image/jpeg\n2 TITL Tingbok, image 1\n\
                          0 @M2@ OBJE\n1 FILE ../records/digitalarkivet-10000-1/transcription.md\n2 FORM text/markdown\n\
                          0 @M3@ OBJE\n1 FILE ../records/digitalarkivet-10000-1/translation.md\n2 FORM text/markdown\n\
                          0 @M4@ OBJE\n1 FILE ../records/familysearch-x/page.jpg\n2 FORM image/jpeg\n";

    fn row(file: &str, publishable: bool) -> Row {
        Row {
            file: file.to_owned(),
            source: String::new(),
            sha256: String::new(),
            publishable,
            credit: String::new(),
            redact: Vec::new(),
            from_url: String::new(),
        }
    }

    fn scans(publish: bool) -> (Vec<Node>, Scans) {
        let records = gedcom::parse(MASTER).unwrap();
        let texts = BTreeMap::from([
            (
                "records/digitalarkivet-10000-1/transcription.md".to_owned(),
                "# T\n\n```\nTil hans Søn Ole\n```\n".to_owned(),
            ),
            (
                "records/digitalarkivet-10000-1/translation.md".to_owned(),
                "# Translation\n\nFaithful rather than smooth.\n\nTo *his son* Ole.\n".to_owned(),
            ),
        ]);
        let rows = [
            row("records/digitalarkivet-10000-1/img1.jpg", publish),
            row("records/familysearch-x/page.jpg", false),
        ];
        let scans = collect(&records, &rows, &texts);
        (records, scans)
    }

    #[gtest]
    fn shows_publishable_scans_linked_to_the_archive_with_the_reading() {
        let (records, scans) = scans(true);
        let titles: BTreeMap<&str, &Node> = records
            .iter()
            .filter_map(|r| Some((r.xref.as_deref()?, r)))
            .collect();
        let html = scans.section(&[(2, "@S1@".to_owned()), (3, "@S2@".to_owned())], &titles);
        expect_that!(
            json(&scans.record("@S1@")),
            all![
                contains_substring("\"full\":\"records/digitalarkivet-10000-1/img1-full.jpg\""),
                contains_substring("\"archive\":\"https://media.digitalarkivet.no/view/10000/1\""),
                contains_substring("\"kind\":\"reading\"")
            ]
        );
        expect_that!(
            html,
            contains_substring(
                "<a href=\"source-S1.html\" title=\"Open the source: the full-size image, the original at \
                 Arkivverket, Digitalarkivet, the transcription\"><img src=\"../records/digitalarkivet-10000-1/img1.jpg\""
            )
        );
        expect_that!(html, contains_substring("<a href=\"#ref-2\">[2]</a>"));
        expect_that!(html, contains_substring("<pre>Til hans Søn Ole</pre>"));
        expect_that!(html, contains_substring("<p>To <i>his son</i> Ole.</p>"));
        expect_that!(html, not(contains_substring("Faithful")));
        expect_that!(html, not(contains_substring("familysearch")));
        expect_that!(
            scans
                .images()
                .iter()
                .map(|s| s.path.as_str())
                .collect::<Vec<_>>(),
            elements_are![eq(&"records/digitalarkivet-10000-1/img1.jpg")]
        );
    }

    #[gtest]
    fn shows_nothing_that_is_not_publishable() {
        let (records, scans) = scans(false);
        let titles: BTreeMap<&str, &Node> = records
            .iter()
            .filter_map(|r| Some((r.xref.as_deref()?, r)))
            .collect();
        expect_that!(scans.section(&[(1, "@S1@".to_owned())], &titles), eq(""));
        expect_that!(scans.images().len(), eq(0));
    }

    #[gtest]
    fn publishes_a_pdf_as_a_document_with_no_archive_link_on_its_pages() {
        let records = gedcom::parse(
            "0 @S1@ SOUR\n1 TITL Burial case file\n1 OBJE @M1@\n1 OBJE @M2@\n\
             0 @M1@ OBJE\n1 FILE ../records/nara-x/file.pdf\n2 FORM application/pdf\n2 TITL The whole file\n\
             0 @M2@ OBJE\n1 FILE ../records/nara-x-p1/page.jpg\n2 FORM image/jpeg\n2 TITL Page 1\n",
        )
        .unwrap();
        let rows = [
            row("records/nara-x/file.pdf", true),
            row("records/nara-x-p1/page.jpg", true),
        ];
        let scans = collect(&records, &rows, &BTreeMap::new());
        // The PDF is copied as it is and linked, never drawn as an image.
        expect_that!(scans.documents().len(), eq(1));
        expect_that!(scans.images().len(), eq(1));
        expect_that!(
            json(&scans.documents_of("@S1@")),
            contains_substring("\"path\":\"records/nara-x/file.pdf\",\"title\":\"The whole file\"")
        );
        // A page the archive supplied directly has nowhere at the archive to link.
        expect_that!(
            json(&scans.record("@S1@")),
            all![
                contains_substring("\"archive\":null"),
                not(contains_substring("\"archive\":\"http"))
            ]
        );
    }

    #[gtest]
    fn takes_the_primary_portrait_and_credits_a_family_photo_from_its_row() {
        let records = gedcom::parse(
            "0 @I1@ INDI\n1 NAME Eileen /Example/\n1 OBJE @M1@\n1 OBJE @M2@\n2 _PRIM Y\n\
             0 @M1@ OBJE\n1 FILE ../records/a/other.png\n2 FORM image/png\n\
             0 @M2@ OBJE\n1 FILE ../records/ancestry-x/portrait.png\n2 FORM image/png\n2 TITL Eileen Example\n",
        )
        .unwrap();
        let mut photo = row("records/ancestry-x/portrait.png", true);
        photo.credit = "Photo shared by V. O. on Ancestry, 11 Apr 2015".to_owned();
        photo.from_url = "https://www.ancestry.com/media/1".to_owned();
        let rows = [row("records/a/other.png", true), photo];
        let scans = collect(&records, &rows, &BTreeMap::new());
        let p = scans.portrait_of("@I1@").unwrap();
        expect_that!(p.target(), eq("https://www.ancestry.com/media/1"));
        expect_that!(p.web_path(), eq("records/ancestry-x/portrait.jpg"));
        expect_that!(
            p.credit,
            eq("Photo shared by V. O. on Ancestry, 11 Apr 2015")
        );
    }

    #[gtest]
    fn shows_every_other_photo_of_a_person_under_photographs() {
        let records = gedcom::parse(
            "0 @I1@ INDI\n1 NAME Gene /Example/\n1 OBJE @M1@\n1 OBJE @M2@\n2 _PRIM Y\n\
             0 @M1@ OBJE\n1 FILE ../records/b/portrait.png\n2 FORM image/png\n2 TITL Gene, 1944\n\
             0 @M2@ OBJE\n1 FILE ../records/a/portrait.png\n2 FORM image/png\n2 TITL Gene, 1940\n",
        )
        .unwrap();
        let mut rows = [
            row("records/a/portrait.png", true),
            row("records/b/portrait.png", true),
        ];
        for r in &mut rows {
            r.from_url = "https://archive.org/x".to_owned();
        }
        let scans = collect(&records, &rows, &BTreeMap::new());
        expect_that!(
            scans.portrait_of("@I1@").map(Scan::web_path),
            some(eq("records/a/portrait.jpg"))
        );
        let photos: Vec<String> = scans.photos_of("@I1@").iter().map(Scan::web_path).collect();
        expect_that!(photos, elements_are![eq("records/b/portrait.jpg")]);
        expect_that!(scans.photos_of("@I2@").len(), eq(0));
    }

    #[gtest]
    fn each_image_shows_its_own_folders_transcription_or_says_none_yet() {
        // One source with pages from two folders shows both
        // transcriptions, and an image with none says so.
        let records = gedcom::parse(
            "0 @S1@ SOUR\n1 TITL Pension file\n1 OBJE @M1@\n1 OBJE @M2@\n1 OBJE @M3@\n1 _KIND original\n\
             0 @M1@ OBJE\n1 FILE ../records/a/p1.png\n2 FORM image/png\n2 TITL Page 1\n\
             0 @M2@ OBJE\n1 FILE ../records/b/p2.png\n2 FORM image/png\n2 TITL Page 2\n\
             0 @M3@ OBJE\n1 FILE ../records/c/p3.png\n2 FORM image/png\n2 TITL Page 3\n",
        )
        .unwrap();
        let texts = BTreeMap::from([
            (
                "records/a/transcription.md".to_owned(),
                "# T\n\n```\nFirst page\n```\n".to_owned(),
            ),
            (
                "records/b/transcription.md".to_owned(),
                "# T\n\nTranscribed from the image.\n\n## Page 2\nSecond page\n".to_owned(),
            ),
        ]);
        let rows = [
            row("records/a/p1.png", true),
            row("records/b/p2.png", true),
            row("records/c/p3.png", true),
        ];
        let html = json(&collect(&records, &rows, &texts).record("@S1@"));
        let first = html.find("First page").unwrap_or(usize::MAX);
        let second = html.find("Second page").unwrap_or(usize::MAX);
        let none = html.find("notTranscribed").unwrap_or(usize::MAX);
        let p2 = html.find("p2.jpg").unwrap_or(usize::MAX);
        let p3 = html.find("p3.jpg").unwrap_or(usize::MAX);
        expect_that!(first, lt(p2));
        expect_that!(p2, lt(second));
        expect_that!(second, lt(p3));
        expect_that!(p3, lt(none));
        expect_that!(none, lt(usize::MAX));
    }

    #[gtest]
    fn a_person_pages_records_pair_each_page_with_its_own_transcription() {
        // A pension file of many records showed every page, then only the
        // first page's transcription.
        let records = gedcom::parse(
            "0 @S1@ SOUR\n1 TITL Pension file\n1 OBJE @M1@\n1 OBJE @M2@\n1 OBJE @M3@\n1 _KIND original\n\
             0 @M1@ OBJE\n1 FILE ../records/a/p1.png\n2 FORM image/png\n2 TITL Page 1\n\
             0 @M2@ OBJE\n1 FILE ../records/b/p2.png\n2 FORM image/png\n2 TITL Page 2\n\
             0 @M3@ OBJE\n1 FILE ../records/c/p3.png\n2 FORM image/png\n2 TITL Page 3\n",
        )
        .unwrap();
        let texts = BTreeMap::from([
            (
                "records/a/transcription.md".to_owned(),
                "# T\n\n```\nFirst page\n```\n".to_owned(),
            ),
            (
                "records/b/transcription.md".to_owned(),
                "# T\n\n```\nSecond page\n```\n\n```\nIts last lines\n```\n".to_owned(),
            ),
        ]);
        let rows = [
            row("records/a/p1.png", true),
            row("records/b/p2.png", true),
            row("records/c/p3.png", true),
        ];
        let titles = BTreeMap::new();
        let html = collect(&records, &rows, &texts).section(&[(1, "@S1@".to_owned())], &titles);
        let at = |s: &str| html.find(s).unwrap_or(usize::MAX);
        expect_that!(at("p1.jpg"), lt(at("First page")));
        expect_that!(at("First page"), lt(at("p2.jpg")));
        expect_that!(at("p2.jpg"), lt(at("Second page")));
        expect_that!(at("Second page"), lt(at("Its last lines")));
        expect_that!(at("Its last lines"), lt(at("p3.jpg")));
        expect_that!(at("p3.jpg"), lt(at("Not yet transcribed")));
        expect_that!(at("Not yet transcribed"), lt(usize::MAX));
    }

    #[gtest]
    fn a_photograph_needs_no_transcription_but_a_scan_does() {
        let master = "0 @S1@ SOUR\n1 TITL Ship\n1 OBJE @M1@\n1 _KIND image\n\
                      0 @S2@ SOUR\n1 TITL Letter\n1 OBJE @M2@\n1 _KIND image\n\
                      0 @M1@ OBJE\n1 FILE ../records/ships/ship.jpg\n2 FORM image/jpeg\n3 MEDI PHOTO\n2 TITL The ship\n\
                      0 @M2@ OBJE\n1 FILE ../records/letter/page.jpg\n2 FORM image/jpeg\n2 TITL The letter\n";
        let records = gedcom::parse(master).unwrap();
        let rows = [
            row("records/ships/ship.jpg", true),
            row("records/letter/page.jpg", true),
        ];
        let scans = collect(&records, &rows, &BTreeMap::new());
        expect_that!(
            json(&scans.record("@S1@")),
            not(contains_substring("notTranscribed"))
        );
        expect_that!(
            json(&scans.record("@S2@")),
            contains_substring("notTranscribed")
        );
    }

    #[gtest]
    fn reads_a_record_into_its_note_words_and_translation() {
        let reading = Reading {
            transcription:
                "# Letter\n\nTranscribed from the photograph.\n\nDear sister,\nall is well."
                    .to_owned(),
            translation: "# Translation\n\nThe *old* mill.\n\nNote: the ink is faded.".to_owned(),
        };
        let view = reading_view(&reading).unwrap();
        expect_that!(
            view.note.as_deref(),
            some(eq("Transcribed from the photograph."))
        );
        expect_that!(
            view.transcription.as_deref(),
            some(eq("Dear sister,\nall is well."))
        );
        expect_that!(view.translation.len(), eq(2));
        expect_that!(
            view.translation[0].spans,
            elements_are![
                eq(&Span {
                    text: "The ".to_owned(),
                    italic: false
                }),
                eq(&Span {
                    text: "old".to_owned(),
                    italic: true
                }),
                eq(&Span {
                    text: " mill.".to_owned(),
                    italic: false
                })
            ]
        );
        expect_that!(view.translation[1].note, eq(true));
        expect_that!(reading_view(&Reading::default()), none());
    }
}
