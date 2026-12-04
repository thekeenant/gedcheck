//! The record archive: copies of records in `records/`, checked against the master and
//! `records/index.csv`.
//!
//! The master links each source to its files with OBJE records (`FILE ../records/...`, the path
//! from `data/`); `index.csv` holds what GEDCOM has no place for, including a SHA-256 of each
//! copy. Paths here are from the repository root (`records/...`).

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;

use crate::ged7::sources::Kind;
use crate::gedcom::Node;

/// One row of `records/index.csv`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Row {
    pub file: String,
    pub source: String,
    pub sha256: String,
    /// Cleared for the website (`publishable` column is "true").
    pub publishable: bool,
    /// The credit line the website shows under the image (`credit` column).
    pub credit: String,
    /// Areas blacked out on the website's copy, in the original's pixels (`redact` column,
    /// "x,y,w,h" boxes separated by ";"): what a record says about living people.
    pub redact: Vec<Redaction>,
    /// The page the copy was taken from (`from_url` column): where a credit links back to.
    pub from_url: String,
}

/// A box to black out, in the original image's pixels.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Redaction {
    pub x: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
}

fn redactions(text: &str, line: usize) -> Result<Vec<Redaction>, IndexError> {
    text.split(';')
        .map(str::trim)
        .filter(|b| !b.is_empty())
        .map(|b| {
            let n: Vec<u32> = b
                .split(',')
                .map(|v| v.trim().parse::<u32>())
                .collect::<Result<_, _>>()
                .map_err(|_| IndexError::BadRedaction(line))?;
            match n[..] {
                [x, y, width, height] if width > 0 && height > 0 => Ok(Redaction {
                    x,
                    y,
                    width,
                    height,
                }),
                _ => Err(IndexError::BadRedaction(line)),
            }
        })
        .collect()
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum IndexError {
    #[error("index.csv has no {0} column")]
    MissingColumn(&'static str),
    #[error("index.csv line {0} has an unclosed quote")]
    UnclosedQuote(usize),
    #[error("index.csv line {0}: redact must be \"x,y,w,h\" boxes separated by \";\"")]
    BadRedaction(usize),
}

/// Splits one CSV line, honouring double quotes ("a, b" is one field; "" is a quote).
fn fields(line: &str, number: usize) -> Result<Vec<String>, IndexError> {
    let mut out = Vec::new();
    let mut field = String::new();
    let mut quoted = false;
    let mut chars = line.chars().peekable();
    while let Some(c) = chars.next() {
        match (c, quoted) {
            ('"', true) if chars.peek() == Some(&'"') => {
                chars.next();
                field.push('"');
            }
            ('"', _) => quoted = !quoted,
            (',', false) => out.push(std::mem::take(&mut field)),
            _ => field.push(c),
        }
    }
    if quoted {
        return Err(IndexError::UnclosedQuote(number));
    }
    out.push(field);
    Ok(out)
}

pub fn parse_index(text: &str) -> Result<Vec<Row>, IndexError> {
    let mut lines = text
        .lines()
        .enumerate()
        .filter(|(_, l)| !l.trim().is_empty());
    let header = match lines.next() {
        Some((n, line)) => fields(line, n + 1)?,
        None => Vec::new(),
    };
    let column = |name: &'static str| {
        header
            .iter()
            .position(|h| h == name)
            .ok_or(IndexError::MissingColumn(name))
    };
    let (file, source, sha256) = (column("file")?, column("source")?, column("sha256")?);
    let optional = |name: &str| header.iter().position(|h| h == name);
    let (publishable, credit, redact, from_url) = (
        optional("publishable"),
        optional("credit"),
        optional("redact"),
        optional("from_url"),
    );
    lines
        .map(|(n, line)| {
            let f = fields(line, n + 1)?;
            let get = |i: usize| f.get(i).cloned().unwrap_or_default();
            Ok(Row {
                file: get(file),
                source: get(source),
                sha256: get(sha256),
                publishable: publishable.is_some_and(|i| get(i) == "true"),
                credit: credit.map(get).unwrap_or_default(),
                redact: redactions(&redact.map(get).unwrap_or_default(), n + 1)?,
                from_url: from_url.map(get).unwrap_or_default(),
            })
        })
        .collect()
}

/// What the check found: problems fail it; `unkept` is the work still to do.
#[derive(Debug, Default, PartialEq, Eq)]
pub struct Report {
    pub problems: Vec<String>,
    /// Evidence sources a citation relies on (it has a QUAY) with no copy in `records/`.
    pub unkept: Vec<(String, String)>,
}

fn is_markdown(file: &str) -> bool {
    std::path::Path::new(file)
        .extension()
        .is_some_and(|e| e.eq_ignore_ascii_case("md"))
}

fn relies_on(node: &Node, out: &mut BTreeSet<String>) {
    for child in &node.children {
        if child.tag == "SOUR" && child.first("QUAY").is_some() {
            out.insert(child.value.clone());
        }
        relies_on(child, out);
    }
}

/// `files` maps each file under `records/` to its SHA-256.
pub fn check(records: &[Node], rows: &[Row], files: &BTreeMap<String, String>) -> Report {
    let mut report = Report::default();
    let objects: BTreeMap<&str, String> = records
        .iter()
        .filter(|r| r.tag == "OBJE")
        .filter_map(|r| {
            let file = r.text("FILE").strip_prefix("../")?;
            Some((r.xref.as_deref()?, file.to_owned()))
        })
        .filter(|(_, f)| f.starts_with("records/"))
        .collect();
    let sources: BTreeMap<&str, &Node> = records
        .iter()
        .filter(|r| r.tag == "SOUR")
        .filter_map(|r| Some((r.xref.as_deref()?, r)))
        .collect();
    let linked = |source: &Node| -> BTreeSet<&String> {
        source
            .all("OBJE")
            .filter_map(|o| objects.get(o.value.as_str()))
            .collect()
    };
    let by_file: BTreeMap<&str, &Row> = rows.iter().map(|r| (r.file.as_str(), r)).collect();

    for file in objects.values() {
        if !files.contains_key(file) {
            report
                .problems
                .push(format!("{file}: linked from the master but not on disk"));
        } else if !is_markdown(file) && !by_file.contains_key(file.as_str()) {
            // Transcriptions and translations are our own work; copies of records need a row.
            report.problems.push(format!("{file}: no row in index.csv"));
        }
    }
    for row in rows {
        match files.get(&row.file) {
            None => report
                .problems
                .push(format!("{}: in index.csv but not on disk", row.file)),
            Some(hash) if !hash.eq_ignore_ascii_case(&row.sha256) => report
                .problems
                .push(format!("{}: SHA-256 does not match index.csv", row.file)),
            Some(_) => {}
        }
        match sources.get(row.source.as_str()) {
            None => report.problems.push(format!(
                "{}: index.csv names {}, which is not a source in the master",
                row.file, row.source
            )),
            Some(source) if !linked(source).contains(&row.file) => report.problems.push(format!(
                "{}: {} has no OBJE linking it",
                row.file, row.source
            )),
            Some(_) => {}
        }
    }

    let mut relied = BTreeSet::new();
    for rec in records.iter().filter(|r| r.tag != "SOUR") {
        relies_on(rec, &mut relied);
    }
    for xref in relied {
        let Some(source) = sources.get(xref.as_str()) else {
            continue;
        };
        if Kind::parse(source.text("_KIND")).is_evidence() && linked(source).is_empty() {
            report.unkept.push((xref, source.text("TITL").to_owned()));
        }
    }
    report
}

pub fn markdown(report: &Report) -> String {
    let mut out = String::from("# Record archive\n\n");
    if report.problems.is_empty() {
        out.push_str("Every copy in records/ is on disk, indexed, hashed correctly and linked.\n");
    } else {
        out.push_str("## Problems\n\n");
        for p in &report.problems {
            let _ = writeln!(out, "- {p}");
        }
    }
    let _ = write!(
        out,
        "\n## Relied on, no copy kept ({})\n\nRecord sources a citation relies on (it has a \
         QUAY) with no file in records/ yet.\n\n",
        report.unkept.len()
    );
    for (xref, title) in &report.unkept {
        let _ = writeln!(out, "- `{xref}` {title}");
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gedcom;
    use googletest::prelude::*;

    const MASTER: &str = "0 @I1@ INDI\n1 DEAT\n2 SOUR @S1@\n3 QUAY 3\n2 SOUR @S2@\n3 QUAY 2\n\
                          2 SOUR @S3@\n3 QUAY 3\n\
                          0 @S1@ SOUR\n1 TITL Probate card\n1 _KIND original\n1 OBJE @M1@\n\
                          0 @S2@ SOUR\n1 TITL Burials\n1 _KIND image\n\
                          0 @S3@ SOUR\n1 TITL A compiled tree\n1 _KIND compiled\n\
                          0 @M1@ OBJE\n1 FILE ../records/card/front.jpg\n2 FORM image/jpeg\n";

    fn row(file: &str, source: &str, sha: &str) -> Row {
        Row {
            file: file.to_owned(),
            source: source.to_owned(),
            sha256: sha.to_owned(),
            publishable: false,
            credit: String::new(),
            redact: Vec::new(),
            from_url: String::new(),
        }
    }

    fn run(rows: &[Row], files: &[(&str, &str)]) -> Report {
        let records = gedcom::parse(MASTER).unwrap();
        let files = files
            .iter()
            .map(|(f, h)| ((*f).to_owned(), (*h).to_owned()))
            .collect();
        check(&records, rows, &files)
    }

    #[gtest]
    fn a_kept_copy_passes_and_relied_on_records_without_one_are_listed() {
        let report = run(
            &[row("records/card/front.jpg", "@S1@", "AB")],
            &[("records/card/front.jpg", "ab")],
        );
        expect_that!(report.problems, elements_are![]);
        expect_that!(
            report.unkept,
            elements_are![eq(&("@S2@".to_owned(), "Burials".to_owned()))]
        );
    }

    #[gtest]
    fn flags_missing_files_rows_hashes_and_links() {
        let missing = run(&[], &[]);
        expect_that!(
            missing.problems,
            elements_are![contains_substring("not on disk")]
        );
        let unindexed = run(&[], &[("records/card/front.jpg", "ab")]);
        expect_that!(
            unindexed.problems,
            elements_are![contains_substring("no row in index.csv")]
        );
        let wrong = run(
            &[
                row("records/card/front.jpg", "@S1@", "cd"),
                row("records/card/back.jpg", "@S2@", "ef"),
            ],
            &[
                ("records/card/front.jpg", "ab"),
                ("records/card/back.jpg", "ef"),
            ],
        );
        expect_that!(
            wrong.problems,
            elements_are![
                contains_substring("front.jpg: SHA-256 does not match"),
                contains_substring("back.jpg: @S2@ has no OBJE linking it"),
            ]
        );
    }

    #[gtest]
    fn reads_quoted_fields() {
        let rows = parse_index(
            "file,source,sha256,license\nrecords/a.jpg,@S1@,ab,\"free, with \"\"credit\"\"\"\n",
        )
        .unwrap();
        expect_that!(rows, elements_are![eq(&row("records/a.jpg", "@S1@", "ab"))]);
        let boxed = parse_index("file,source,sha256,redact\nr/a.jpg,@S1@,ab,\"1,2,3,4;5,6,7,8\"\n")
            .unwrap();
        expect_that!(boxed[0].redact.len(), eq(2));
        expect_that!(
            parse_index("file,source,sha256,redact\nr/a.jpg,@S1@,ab,1;2\n"),
            err(eq(&IndexError::BadRedaction(2)))
        );
        expect_that!(
            parse_index("file,sha256\n"),
            err(eq(&IndexError::MissingColumn("source")))
        );
    }
}
