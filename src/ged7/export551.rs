//! Write GEDCOM 5.5.1 from the GEDCOM 7 master, for tools that read only 5.5.1 (Topola, Geni).
//!
//! What changes, and what is lost:
//! - A 5.5.1 header (GEDC, FORM LINEAGE-LINKED, CHAR UTF-8) and a submitter record; SCHMA goes.
//! - SNOTE records and pointers become NOTE records and pointers.
//! - A Geni EXID becomes `RFN geni:N`, as Geni writes it; other EXIDs become `_EXID` with TYPE.
//! - Media types become 5.5.1 formats (`image/jpeg` becomes `jpg`).
//! - Enumerations 5.5.1 writes in lower case (PEDI, FAMC STAT, RESN, MEDI) are lowered;
//!   SEX X becomes U.
//! - A date phrase becomes `(text)` when the date is empty, or a note on the event otherwise.
//! - `NO` assertions become notes on their structure ("No MARR recorded").
//! - Structures 5.5.1 lacks (CREA, UID, TRAN, MIME, LANG) are dropped and counted.
//! - Extension tags (`_CONF`, `_KIND`, ...) are kept; 5.5.1 allows them anywhere.
//!
//! Every `@` in text is doubled, as 5.5.1 requires; `to_text` continues long lines with CONC.

use std::fmt::Write as _;

use crate::gedcom::{self, Node};

const GENI_PROFILE: &str = "https://www.geni.com/profile/index/";
const SUBMITTER: &str = "@SUBM0@";
/// GEDCOM 5.5.1 allows 255 characters per line; values are cut well inside that.
const MAX_VALUE: usize = 200;
const DROPPED: &[&str] = &["CREA", "UID", "TRAN", "MIME", "LANG"];

#[derive(Debug, Default, PartialEq, Eq)]
pub struct Summary {
    pub records: usize,
    pub dropped: Vec<(String, usize)>,
}

fn line(level: usize, tag: &str, value: &str, children: Vec<Node>) -> Node {
    Node {
        level,
        xref: None,
        tag: tag.to_owned(),
        value: value.to_owned(),
        children,
    }
}

fn header(source_version: &str) -> Node {
    line(
        0,
        "HEAD",
        "",
        vec![
            line(
                1,
                "SOUR",
                "gedcheck",
                vec![
                    line(2, "NAME", "gedcheck", Vec::new()),
                    line(2, "VERS", source_version, Vec::new()),
                ],
            ),
            line(1, "SUBM", SUBMITTER, Vec::new()),
            line(
                1,
                "GEDC",
                "",
                vec![
                    line(2, "VERS", "5.5.1", Vec::new()),
                    line(2, "FORM", "LINEAGE-LINKED", Vec::new()),
                ],
            ),
            line(1, "CHAR", "UTF-8", Vec::new()),
        ],
    )
}

fn submitter(name: &str) -> Node {
    Node {
        xref: Some(SUBMITTER.to_owned()),
        ..line(0, "SUBM", "", vec![line(1, "NAME", name, Vec::new())])
    }
}

fn media_format(mime: &str) -> String {
    let sub = mime.split(['/', ';']).nth(1).unwrap_or(mime).trim();
    match sub {
        "jpeg" => "jpg".to_owned(),
        "tiff" => "tif".to_owned(),
        "plain" => "txt".to_owned(),
        other => other.to_owned(),
    }
}

struct Export {
    dropped: Vec<(String, usize)>,
}

impl Export {
    fn drop(&mut self, tag: &str) {
        match self.dropped.iter_mut().find(|(t, _)| t == tag) {
            Some((_, n)) => *n += 1,
            None => self.dropped.push((tag.to_owned(), 1)),
        }
    }

    /// The 5.5.1 form of `node` placed at `level` under `parent`.
    fn node(&mut self, node: &Node, parent: &str, level: usize) -> Vec<Node> {
        let tag = node.tag.as_str();
        if DROPPED.contains(&tag) {
            self.drop(tag);
            return Vec::new();
        }
        let mut value = node.value.clone();
        let mut out_tag = tag.to_owned();
        let mut extra = Vec::new();
        match (parent, tag) {
            (_, "SNOTE") => "NOTE".clone_into(&mut out_tag),
            (_, "NO") => {
                return vec![line(
                    level,
                    "NOTE",
                    &format!("No {value} recorded"),
                    Vec::new(),
                )];
            }
            (_, "EXID") => {
                let kind = node.text("TYPE");
                return vec![if kind == GENI_PROFILE {
                    line(level, "RFN", &format!("geni:{value}"), Vec::new())
                } else {
                    line(level, "_EXID", &value, self.children(node, "_EXID", level))
                }];
            }
            ("FILE", "FORM") => value = media_format(&value),
            ("FAMC", "PEDI" | "STAT") | (_, "RESN" | "MEDI") => value = value.to_lowercase(),
            ("INDI", "SEX") if value == "X" => "U".clone_into(&mut value),
            (_, "DATE") => {
                let phrase = node.text("PHRASE");
                if !phrase.is_empty() {
                    if value.is_empty() {
                        value = format!("({phrase})");
                    } else {
                        extra.push(line(
                            level,
                            "NOTE",
                            &format!("Date as recorded: {phrase}"),
                            Vec::new(),
                        ));
                    }
                }
            }
            (_, "PHRASE") => return Vec::new(),
            _ => {}
        }
        // 5.5.1 doubles every "@" in text; a pointer keeps its own.
        if !gedcom::holds_pointer(node) {
            value = value.replace('@', "@@");
        }
        let mut out = line(level, &out_tag, &value, self.children(node, tag, level));
        out.xref.clone_from(&node.xref);
        let mut nodes = vec![out];
        nodes.extend(extra);
        nodes
    }

    fn children(&mut self, node: &Node, tag: &str, level: usize) -> Vec<Node> {
        let mut out = Vec::new();
        let mut notes = Vec::new();
        for child in &node.children {
            for converted in self.node(child, tag, level + 1) {
                // A date's note belongs to the event, after the event's own lines.
                if child.tag == "DATE" && converted.tag == "NOTE" {
                    notes.push(converted);
                } else {
                    out.push(converted);
                }
            }
        }
        out.extend(notes);
        out
    }
}

/// Convert the master's records. Records 5.5.1 lacks are dropped.
pub fn to_551(
    records: &[Node],
    source_version: &str,
    submitter_name: &str,
) -> (Vec<Node>, Summary) {
    let mut export = Export {
        dropped: Vec::new(),
    };
    let mut out = vec![header(source_version), submitter(submitter_name)];
    for rec in records {
        match rec.tag.as_str() {
            "HEAD" | "TRLR" => {}
            "INDI" | "FAM" | "OBJE" | "SOUR" | "REPO" | "SUBM" | "SNOTE" => {
                out.extend(export.node(rec, "", 0));
            }
            other => export.drop(other),
        }
    }
    out.push(line(0, "TRLR", "", Vec::new()));
    let summary = Summary {
        records: out.len(),
        dropped: export.dropped,
    };
    (out, summary)
}

/// Split a value at `MAX_VALUE` characters, never next to a space: some readers trim CONC lines.
fn split_value(value: &str) -> Vec<&str> {
    let mut parts = Vec::new();
    let mut rest = value;
    while rest.chars().count() > MAX_VALUE {
        let mut cut = rest
            .char_indices()
            .nth(MAX_VALUE)
            .map_or(rest.len(), |(i, _)| i);
        while cut > 1 && (rest[..cut].ends_with(' ') || rest[cut..].starts_with(' ')) {
            cut = rest[..cut].char_indices().last().map_or(0, |(i, _)| i);
        }
        if cut <= 1 {
            break;
        }
        parts.push(&rest[..cut]);
        rest = &rest[cut..];
    }
    parts.push(rest);
    parts
}

/// Serialize as 5.5.1, long lines continued with CONC. Values were escaped by `to_551`.
pub fn to_text(records: &[Node]) -> String {
    let mut out = String::new();
    for text_line in gedcom::serialize_verbatim(records).lines() {
        // "LEVEL [@XREF@] TAG [VALUE]": everything before the value is kept whole.
        let mut fields = text_line.splitn(2, ' ');
        let level = fields.next().unwrap_or("");
        let rest = fields.next().unwrap_or("");
        let (xref, rest) = match rest.split_once(' ') {
            Some((x, r)) if x.starts_with('@') => (Some(x), r),
            _ => (None, rest),
        };
        let (tag, value) = rest.split_once(' ').unwrap_or((rest, ""));
        let parts = split_value(value);
        let head = match xref {
            Some(x) => format!("{level} {x} {tag}"),
            None => format!("{level} {tag}"),
        };
        if parts[0].is_empty() {
            let _ = writeln!(out, "{head}");
        } else {
            let _ = writeln!(out, "{head} {}", parts[0]);
        }
        let conc_level = match level.parse::<usize>() {
            Ok(l) if matches!(tag, "CONT" | "CONC") => l,
            Ok(l) => l + 1,
            Err(_) => 0,
        };
        for part in &parts[1..] {
            let _ = writeln!(out, "{conc_level} CONC {part}");
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    const MASTER: &str = "\
0 HEAD
1 GEDC
2 VERS 7.0
1 SCHMA
2 TAG _CONF https://github.com/thekeenant/gedcheck/blob/main/docs/GEDCOM.md#conf
0 @I1@ INDI
1 NAME Hans /Fjeld/
1 SEX X
1 BIRT
2 DATE
3 PHRASE spring of the hard winter
1 DEAT
2 DATE 22 NOV 1898
3 PHRASE Twenty-second of November
1 NO MARR
1 EXID 6000000000000000001
2 TYPE https://www.geni.com/profile/index/
1 FAMC @F1@
2 PEDI BIRTH
2 _CONF supported
3 _ROLE FATH
1 SNOTE @N1@
1 NOTE Write to a@b.org
1 NOTE @@N2@ is text
1 OBJE @M1@
0 @F1@ FAM
1 CHIL @I1@
0 @M1@ OBJE
1 FILE https://media.example/a.jpg
2 FORM image/jpeg
0 @N1@ SNOTE A shared note
0 TRLR
";

    #[gtest]
    fn converts_master_structures_to_551() {
        let (records, summary) = to_551(
            &gedcom::parse(MASTER).unwrap(),
            "0.1.0",
            "Example Family History",
        );
        let text = to_text(&records);
        for expected in [
            "0 HEAD\n1 SOUR gedcheck\n2 NAME gedcheck\n2 VERS 0.1.0\n1 SUBM @SUBM0@\n\
             1 GEDC\n2 VERS 5.5.1\n2 FORM LINEAGE-LINKED\n1 CHAR UTF-8\n0 @SUBM0@ SUBM\n",
            "1 SEX U\n",
            "1 BIRT\n2 DATE (spring of the hard winter)\n",
            "1 DEAT\n2 DATE 22 NOV 1898\n2 NOTE Date as recorded: Twenty-second of November\n",
            "1 NOTE No MARR recorded\n",
            "1 RFN geni:6000000000000000001\n",
            "1 FAMC @F1@\n2 PEDI birth\n2 _CONF supported\n3 _ROLE FATH\n",
            "1 NOTE @N1@\n",
            "1 NOTE Write to a@@b.org\n",
            "1 NOTE @@N2@@ is text\n",
            "2 FORM jpg\n",
            "0 @N1@ NOTE A shared note\n",
        ] {
            expect_that!(
                text,
                contains_substring(expected),
                "{expected}\n---\n{text}"
            );
        }
        expect_that!(text, not(contains_substring("SCHMA")));
        expect_that!(text, not(contains_substring("PHRASE")));
        expect_that!(text, ends_with("0 TRLR\n"));
        expect_that!(summary.dropped, is_empty());
    }

    #[gtest]
    fn continues_long_lines_with_conc_away_from_spaces() {
        let long = format!("{} {}", "a".repeat(MAX_VALUE - 1), "b".repeat(50));
        let rec = line(
            0,
            "NOTE",
            "",
            vec![line(1, "NOTE", &format!("first\n{long}"), Vec::new())],
        );
        let shared = Node {
            xref: Some("@N1@".to_owned()),
            ..line(0, "NOTE", &long, Vec::new())
        };
        let text = to_text(&[rec, shared]);
        let lines: Vec<&str> = text.lines().collect();
        expect_that!(lines.iter().all(|l| l.len() <= 255), eq(true), "{text}");
        expect_that!(lines[1], eq("1 NOTE first"));
        expect_that!(lines[2], starts_with("2 CONT aaa"));
        expect_that!(lines[3], starts_with("2 CONC "));
        let joined: String = lines[2][7..].to_owned() + &lines[3][7..];
        expect_that!(joined, eq(&long));
        expect_that!(lines[3].as_bytes()[7], not(eq(b' ')));
        expect_that!(lines[4], starts_with("0 @N1@ NOTE aaa"));
        expect_that!(lines[5], starts_with("1 CONC "));
        expect_that!(lines[4][12..].to_owned() + &lines[5][7..], eq(&long));
    }
}
