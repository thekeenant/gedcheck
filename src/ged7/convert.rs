//! Convert a Geni GEDCOM 5.5.1 export to GEDCOM 7, once, to start the master file.
//!
//! What changes:
//! - A new header: GEDCOM 7.0, the extension tags we use (SCHMA), this tool as the source.
//! - Shared NOTE records become SNOTE records; pointers to them become SNOTE pointers.
//! - Geni ids (`RFN geni:N`) become `EXID N` with the Geni profile URL as the TYPE.
//! - Embedded media become OBJE records, one per distinct file, linked by pointer.
//! - Geni's embedded sources become SOUR records, one per attached document, and each person
//!   gets one citation per document listing the fields Geni tagged it with (`_GENI_FIELD`).
//!   Geni's document-less "sources" (a field name and the date a match was accepted) carry no
//!   evidence and are dropped.
//! - Dates that are not valid GEDCOM 7 keep their text as a PHRASE under an empty DATE.
//! - Contact details written directly on a person (ADDR, PHON, EMAIL) move under a RESI.
//! - Names whose slashes do not mark one surname get "|" in place of the slashes and a NOTE with
//!   the name exactly as exported, so nothing is lost and the name can be fixed by hand.
//! - Enumeration values are upper-cased ("foster" becomes "FOSTER").
//! - Pointers to submitter records the export does not contain are dropped.
//! - Windows-1252 punctuation mis-encoded as C1 control characters (U+0096 for an en dash) is
//!   restored; other characters GEDCOM 7 bans are removed.

use std::collections::HashMap;

use super::grammar;
use crate::gedcom::{Node, is_pointer};

pub const GENI_PROFILE: &str = "https://www.geni.com/profile/index/";
/// Where the extension tags this tool writes are documented (docs/GEDCOM.md).
const EXT_BASE: &str = "https://github.com/thekeenant/gedcheck/blob/main/docs/GEDCOM.md#";
/// Extension tags this project writes, and the Geni ones it keeps.
pub const EXTENSIONS: &[&str] = &["_CONF", "_GENI_FIELD", "_MARNM", "_PRIM"];

pub struct Options<'a> {
    /// The conversion date, `DD MON YYYY`.
    pub date: &'a str,
    pub note: &'a str,
}

#[derive(Debug, Default, PartialEq, Eq)]
pub struct Summary {
    pub media: usize,
    pub sources: usize,
    pub citations: usize,
    pub dropped_matches: usize,
    pub date_phrases: usize,
    pub names_fixed: Vec<String>,
    pub text_fixed: usize,
}

fn line(tag: &str, value: &str, children: Vec<Node>) -> Node {
    Node {
        level: 0,
        xref: None,
        tag: tag.to_owned(),
        value: value.to_owned(),
        children,
    }
}

fn record(xref: String, tag: &str, value: &str, children: Vec<Node>) -> Node {
    Node {
        xref: Some(xref),
        ..line(tag, value, children)
    }
}

/// The character Windows-1252 puts at a byte 0x80-0x9F, or None where it defines none.
fn windows_1252(c: char) -> Option<char> {
    const TABLE: [Option<char>; 32] = [
        Some('€'),
        None,
        Some('‚'),
        Some('ƒ'),
        Some('„'),
        Some('…'),
        Some('†'),
        Some('‡'),
        Some('ˆ'),
        Some('‰'),
        Some('Š'),
        Some('‹'),
        Some('Œ'),
        None,
        Some('Ž'),
        None,
        None,
        Some('‘'),
        Some('’'),
        Some('“'),
        Some('”'),
        Some('•'),
        Some('–'),
        Some('—'),
        Some('˜'),
        Some('™'),
        Some('š'),
        Some('›'),
        Some('œ'),
        None,
        Some('ž'),
        Some('Ÿ'),
    ];
    let i = usize::try_from(u32::from(c)).ok()?.checked_sub(0x80)?;
    TABLE.get(i).copied().flatten()
}

fn clean_text(value: &str, fixed: &mut usize) -> String {
    if !value.chars().any(grammar::is_banned) {
        return value.to_owned();
    }
    *fixed += 1;
    value
        .chars()
        .filter_map(|c| {
            if grammar::is_banned(c) {
                windows_1252(c)
            } else {
                Some(c)
            }
        })
        .collect()
}

fn set_levels(node: &mut Node, level: usize, fixed: &mut usize) {
    node.level = level;
    node.value = clean_text(&node.value, fixed);
    for child in &mut node.children {
        set_levels(child, level + 1, fixed);
    }
}

fn media_type(form: &str, file: &str) -> String {
    let ext = if form.is_empty() {
        file.split('?')
            .next()
            .and_then(|path| path.rsplit('.').next())
            .unwrap_or("")
    } else {
        form
    };
    match ext.to_ascii_lowercase().as_str() {
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "tif" | "tiff" => "image/tiff",
        "bmp" => "image/bmp",
        "pdf" => "application/pdf",
        "txt" => "text/plain",
        "htm" | "html" => "text/html",
        t if t.contains('/') => return t.to_owned(),
        _ => "application/octet-stream",
    }
    .to_owned()
}

fn file_name(file: &str) -> &str {
    let path = file.split('?').next().unwrap_or(file);
    path.rsplit('/').next().unwrap_or(path)
}

#[derive(Default)]
struct Converter {
    media: Vec<Node>,
    media_ids: HashMap<String, String>,
    sources: Vec<Node>,
    source_ids: HashMap<String, String>,
    summary: Summary,
}

/// One citation being built: the source it points at and the Geni fields it supports.
struct Citation {
    source: String,
    fields: Vec<String>,
}

impl Converter {
    /// The OBJE record for an embedded media structure, created on first sight.
    fn media_id(&mut self, obje: &Node) -> String {
        let file = obje.text("FILE");
        let title = obje.text("TITL");
        let key = format!("{}|{title}", file.split('?').next().unwrap_or(file));
        if let Some(id) = self.media_ids.get(&key) {
            return id.clone();
        }
        let id = format!("@M{}@", self.media.len() + 1);
        let form = obje
            .first("FILE")
            .map(|f| f.text("FORM"))
            .filter(|f| !f.is_empty())
            .unwrap_or_else(|| obje.text("FORM"));
        let mut file_children = vec![line("FORM", &media_type(form, file), Vec::new())];
        if !title.is_empty() {
            file_children.push(line("TITL", title, Vec::new()));
        }
        let mut children = vec![line("FILE", file, file_children)];
        if let Some(note) = obje.first("NOTE") {
            children.push(line("NOTE", &note.value, Vec::new()));
        }
        self.media.push(record(id.clone(), "OBJE", "", children));
        self.media_ids.insert(key, id.clone());
        id
    }

    fn media_link(&mut self, obje: &Node) -> Node {
        let id = self.media_id(obje);
        let children = obje
            .first("_PRIM")
            .map(|p| vec![line("_PRIM", &p.value, Vec::new())])
            .unwrap_or_default();
        line("OBJE", &id, children)
    }

    /// The SOUR record for a document, keyed by its title or file.
    fn source_id(&mut self, title: &str, media: Option<String>) -> String {
        let key = format!("{title}|{}", media.as_deref().unwrap_or(""));
        if let Some(id) = self.source_ids.get(&key) {
            return id.clone();
        }
        let id = format!("@SR{}@", self.sources.len() + 1);
        let mut children = vec![line("TITL", title, Vec::new())];
        if let Some(m) = media {
            children.push(line("OBJE", &m, Vec::new()));
        }
        self.sources.push(record(id.clone(), "SOUR", "", children));
        self.source_ids.insert(key, id.clone());
        id
    }

    fn date(&mut self, node: &Node) -> Node {
        if grammar::is_date_value(&node.value) {
            return Node {
                children: self.children(&node.tag, &node.children),
                ..node.clone()
            };
        }
        self.summary.date_phrases += 1;
        let mut children = self.children(&node.tag, &node.children);
        children.push(line("PHRASE", &node.value, Vec::new()));
        line("DATE", "", children)
    }

    fn name(&mut self, node: &Node) -> Node {
        let mut children = self.children(&node.tag, &node.children);
        if grammar::is_personal_name(&node.value) {
            return Node {
                children,
                ..node.clone()
            };
        }
        self.summary.names_fixed.push(node.value.clone());
        children.push(line(
            "NOTE",
            &format!("Name as exported from Geni: {}", node.value),
            Vec::new(),
        ));
        line("NAME", &node.value.replace('/', "|"), children)
    }

    /// A contact line, with any EMAIL, PHON, FAX or WWW that Geni nested inside an ADDR lifted out
    /// beside it, where GEDCOM 7 allows them.
    fn contact(&mut self, node: &Node) -> Vec<Node> {
        let lifted = ["EMAIL", "PHON", "FAX", "WWW"];
        let (inner, rest): (Vec<Node>, Vec<Node>) = node
            .children
            .iter()
            .cloned()
            .partition(|c| lifted.contains(&c.tag.as_str()));
        let mut out = vec![Node {
            children: self.children(&node.tag, &rest),
            ..node.clone()
        }];
        out.extend(inner);
        out
    }

    fn children(&mut self, parent: &str, children: &[Node]) -> Vec<Node> {
        let mut out = Vec::new();
        let mut residence: Vec<Node> = Vec::new();
        let mut citations: Vec<Citation> = Vec::new();
        for c in children {
            match c.tag.as_str() {
                "RFN" => match c.value.strip_prefix("geni:") {
                    Some(id) => out.push(line(
                        "EXID",
                        id,
                        vec![line("TYPE", GENI_PROFILE, Vec::new())],
                    )),
                    None => out.push(line("REFN", &c.value, Vec::new())),
                },
                "NOTE" if is_pointer(&c.value) => out.push(line("SNOTE", &c.value, Vec::new())),
                "OBJE" if c.value.is_empty() => out.push(self.media_link(c)),
                "SOUR" if c.value.is_empty() => {
                    let Some(obje) = c.first("OBJE") else {
                        self.summary.dropped_matches += 1;
                        continue;
                    };
                    let media = self.media_id(obje);
                    let title = match obje.text("TITL") {
                        "" => file_name(obje.text("FILE")).to_owned(),
                        t => t.to_owned(),
                    };
                    let source = self.source_id(&title, Some(media));
                    let fields = c
                        .first("DATA")
                        .map(|d| {
                            d.all("TEXT")
                                .map(|t| t.value.trim().to_owned())
                                .filter(|t| !t.is_empty())
                                .collect::<Vec<_>>()
                        })
                        .unwrap_or_default();
                    match citations.iter_mut().find(|cit| cit.source == source) {
                        Some(cit) => cit.fields.extend(fields),
                        None => citations.push(Citation { source, fields }),
                    }
                }
                "SOUR" if !is_pointer(&c.value) => {
                    let source = self.source_id(&c.value, None);
                    citations.push(Citation {
                        source,
                        fields: Vec::new(),
                    });
                }
                "DATE" => out.push(self.date(c)),
                "NAME" if parent == "INDI" => out.push(self.name(c)),
                "ADDR" | "PHON" | "EMAIL" | "FAX" | "WWW" if parent == "INDI" => {
                    residence.extend(self.contact(c));
                }
                "SEX" | "PEDI" | "ROLE" | "QUAY" | "MEDI" | "RESN" | "STAT" => out.push(Node {
                    value: c.value.to_ascii_uppercase(),
                    children: self.children(&c.tag, &c.children),
                    ..c.clone()
                }),
                _ => out.push(Node {
                    children: self.children(&c.tag, &c.children),
                    ..c.clone()
                }),
            }
        }
        if !residence.is_empty() {
            out.push(line("RESI", "", residence));
        }
        for mut cit in citations {
            cit.fields.dedup();
            self.summary.citations += 1;
            let fields = cit
                .fields
                .iter()
                .map(|f| line("_GENI_FIELD", f, Vec::new()))
                .collect();
            out.push(line("SOUR", &cit.source, fields));
        }
        out
    }
}

fn header(old: Option<&Node>, opts: &Options<'_>) -> Node {
    let schema = EXTENSIONS
        .iter()
        .map(|tag| {
            let name = tag
                .trim_start_matches('_')
                .to_ascii_lowercase()
                .replace('_', "-");
            line("TAG", &format!("{tag} {EXT_BASE}{name}"), Vec::new())
        })
        .collect();
    let mut children = vec![
        line("GEDC", "", vec![line("VERS", "7.0", Vec::new())]),
        line("SCHMA", "", schema),
        line(
            "SOUR",
            "GEDCHECK",
            vec![
                line("VERS", env!("CARGO_PKG_VERSION"), Vec::new()),
                line("NAME", "gedcheck", Vec::new()),
            ],
        ),
        line("DATE", opts.date, Vec::new()),
    ];
    if let Some(subm) = old.and_then(|h| h.first("SUBM")) {
        children.push(line("SUBM", &subm.value, Vec::new()));
    }
    children.push(line("NOTE", opts.note, Vec::new()));
    line("HEAD", "", children)
}

/// Convert 5.5.1 records to GEDCOM 7 records.
pub fn from_551(records: &[Node], opts: &Options<'_>) -> (Vec<Node>, Summary) {
    let mut conv = Converter::default();
    let mut body = Vec::new();
    for rec in records {
        match rec.tag.as_str() {
            "HEAD" | "TRLR" => {}
            "NOTE" => body.push(Node {
                tag: "SNOTE".to_owned(),
                children: conv.children(&rec.tag, &rec.children),
                ..rec.clone()
            }),
            _ => body.push(Node {
                children: conv.children(&rec.tag, &rec.children),
                ..rec.clone()
            }),
        }
    }
    let mut out = vec![header(records.iter().find(|r| r.tag == "HEAD"), opts)];
    out.extend(body);
    conv.summary.media = conv.media.len();
    conv.summary.sources = conv.sources.len();
    out.append(&mut conv.media);
    out.append(&mut conv.sources);
    out.push(line("TRLR", "", Vec::new()));
    let ids: std::collections::HashSet<String> =
        out.iter().filter_map(|r| r.xref.clone()).collect();
    for rec in &mut out {
        rec.children
            .retain(|c| c.tag != "SUBM" || ids.contains(&c.value));
    }
    for node in &mut out {
        set_levels(node, 0, &mut conv.summary.text_fixed);
    }
    (out, conv.summary)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ged7::validate::validate;
    use crate::gedcom;
    use googletest::prelude::*;

    const GENI: &str = "\
0 HEAD
1 SOUR Geni.com
1 SUBM @S1@
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Hans Olsen /Fjeld/
2 _MARNM Fjeld
1 SEX M
1 BIRT
2 DATE 9 MAR 1830
1 DEAT
2 DATE (unknown)
1 NOTE @N1@
1 OBJE
2 FILE https://media.geni.com/a/photo.jpg?hash=1
2 FORM jpg
2 TITL Hans and Greta
2 _PRIM Y
1 SOUR
2 DATA
3 DATE 5 JAN 2021
3 TEXT First Name
3 TEXT
2 OBJE
3 FILE https://media.geni.com/b/pu95354.png?hash=2
3 FORM png
3 TITL https://www.digitalarkivet.no/en/view/1/pu00000000000001
1 SOUR
2 DATA
3 DATE 5 JAN 2021
3 TEXT Date of Birth
2 OBJE
3 FILE https://media.geni.com/b/pu95354.png?hash=3
3 FORM png
3 TITL https://www.digitalarkivet.no/en/view/1/pu00000000000001
1 SOUR
2 DATA
3 DATE 7 MAR 2022
3 TEXT Place of Baptism
1 RFN geni:6000000000000000001
1 SUBM @S1@
1 SUBM @S999@
1 ADDR
2 CITY Elmwood
2 EMAIL someone@example.com
1 FAMC @F1@
2 PEDI foster
0 @I2@ INDI
1 NAME Mary Lavender/Lavendar
0 @F1@ FAM
1 CHIL @I1@
0 @N1@ NOTE @R123456789@ quoted source, 1366\u{96}1407
0 @S1@ SUBM
1 NAME Owner
1 ADDR
2 CITY Elmwood
0 TRLR
";

    fn convert(text: &str) -> (Vec<Node>, Summary) {
        let opts = Options {
            date: "2 FEB 2023",
            note: "Converted from a Geni export.",
        };
        from_551(&gedcom::parse(text).unwrap(), &opts)
    }

    #[gtest]
    fn converts_a_geni_person_to_valid_gedcom_7() {
        let (out, summary) = convert(GENI);
        let problems = validate(&out);
        expect_that!(problems, is_empty(), "{problems:#?}");
        expect_that!(
            summary,
            eq(&Summary {
                media: 2,
                sources: 1,
                citations: 1,
                dropped_matches: 1,
                date_phrases: 1,
                names_fixed: vec!["Mary Lavender/Lavendar".to_owned()],
                text_fixed: 1,
            })
        );
        let text = gedcom::serialize(&out);
        for expected in [
            "1 EXID 6000000000000000001\n2 TYPE https://www.geni.com/profile/index/",
            "1 SNOTE @N1@",
            "0 @N1@ SNOTE @@R123456789@ quoted source, 1366–1407",
            "1 OBJE @M1@\n2 _PRIM Y",
            "1 SOUR @SR1@\n2 _GENI_FIELD First Name\n2 _GENI_FIELD Date of Birth",
            "0 @SR1@ SOUR\n1 TITL https://www.digitalarkivet.no/en/view/1/pu00000000000001\n1 OBJE @M2@",
            "2 FORM image/png",
            "2 DATE\n3 PHRASE (unknown)",
            "2 TAG _CONF https://github.com/thekeenant/gedcheck/blob/main/docs/GEDCOM.md#conf",
            "1 RESI\n2 ADDR\n3 CITY Elmwood\n2 EMAIL someone@example.com",
            "1 NAME Owner\n1 ADDR\n2 CITY Elmwood",
            "2 PEDI FOSTER",
            "1 NAME Mary Lavender|Lavendar\n2 NOTE Name as exported from Geni: Mary Lavender/Lavendar",
        ] {
            expect_that!(text, contains_substring(expected), "{expected}");
        }
        expect_that!(text, not(contains_substring("Place of Baptism")));
        expect_that!(text, not(contains_substring("CHAR")));
        expect_that!(text, not(contains_substring("@S999@")));
    }
}
