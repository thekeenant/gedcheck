//! GEDCOM 5.5.1 line structure, as Geni exports it. Meaning lives in `tree.rs`.

use std::fmt::Write as _;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Node {
    pub level: usize,
    pub xref: Option<String>,
    pub tag: String,
    pub value: String,
    pub children: Vec<Node>,
}

impl Node {
    pub fn first(&self, tag: &str) -> Option<&Node> {
        self.children.iter().find(|c| c.tag == tag)
    }

    pub fn all<'a>(&'a self, tag: &'a str) -> impl Iterator<Item = &'a Node> + 'a {
        self.children.iter().filter(move |c| c.tag == tag)
    }

    /// The value of the first child with this tag, or "" when there is none.
    pub fn text(&self, tag: &str) -> &str {
        self.first(tag).map_or("", |n| n.value.as_str())
    }
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum ParseError {
    #[error("line {line}: not a GEDCOM line: {text:?}")]
    BadLine { line: usize, text: String },
    #[error("line {line}: level {level} has no parent")]
    Orphan { line: usize, level: usize },
}

struct Line<'a> {
    level: usize,
    xref: Option<&'a str>,
    tag: &'a str,
    value: &'a str,
}

fn split_line(raw: &str) -> Option<Line<'_>> {
    let raw = raw.trim_start();
    let (level, rest) = raw.split_once(' ').unwrap_or((raw, ""));
    let level = level.parse().ok()?;
    // Only a record (level 0) carries an id. Deeper lines that start with "@" are text, such as
    // a note quoting another program's "@R123456789@" source id.
    let (xref, rest) = match rest.strip_prefix('@') {
        Some(after) if level == 0 => {
            let end = after.find("@ ")?;
            (Some(&rest[..end + 2]), &after[end + 2..])
        }
        _ => (None, rest),
    };
    let (tag, value) = rest.split_once(' ').unwrap_or((rest, ""));
    if tag.is_empty() {
        return None;
    }
    Some(Line {
        level,
        xref,
        tag,
        value: value.trim_end_matches('\r'),
    })
}

/// A text value written with a leading "@@" means a literal "@".
fn unescape(value: &str) -> &str {
    value
        .strip_prefix('@')
        .filter(|v| v.starts_with('@'))
        .unwrap_or(value)
}

/// A pointer is "@ID@" with an id of capitals, digits and underscores (or "@VOID@").
pub fn is_pointer(value: &str) -> bool {
    value.len() > 2
        && value.starts_with('@')
        && value.ends_with('@')
        && value[1..value.len() - 1]
            .chars()
            .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_')
}

/// Structures whose value is a pointer when it looks like one. A record's own value (a shared
/// note's text, say) and every other tag's value are text, even if they read "@NI1016@".
const POINTER_TAGS: &[&str] = &[
    "FAMC", "FAMS", "HUSB", "WIFE", "CHIL", "SUBM", "SOUR", "OBJE", "SNOTE", "REPO", "ASSO",
    "ALIA", "ANCI", "DESI",
];

/// Whether a structure's value is a pointer rather than text.
pub fn holds_pointer(node: &Node) -> bool {
    node.level > 0 && POINTER_TAGS.contains(&node.tag.as_str()) && is_pointer(&node.value)
}

/// Text that starts with "@" must be written "@@" so it is not read as a pointer.
fn escape<'a>(node: &Node, value: &'a str, first_line: bool) -> std::borrow::Cow<'a, str> {
    let pointer = first_line && holds_pointer(node);
    if value.starts_with('@') && !pointer {
        format!("@{value}").into()
    } else {
        value.into()
    }
}

/// Parse to level-0 records. CONT and CONC lines are folded into the parent's value.
pub fn parse(text: &str) -> Result<Vec<Node>, ParseError> {
    let mut roots: Vec<Node> = Vec::new();
    // Path of child indexes from the current root down to the last node added.
    let mut path: Vec<usize> = Vec::new();
    for (index, raw) in text.trim_start_matches('\u{feff}').lines().enumerate() {
        if raw.trim().is_empty() {
            continue;
        }
        let line_no = index + 1;
        let line = split_line(raw).ok_or_else(|| ParseError::BadLine {
            line: line_no,
            text: raw.to_owned(),
        })?;
        if line.level == 0 {
            roots.push(Node {
                level: 0,
                xref: line.xref.map(str::to_owned),
                tag: line.tag.to_owned(),
                value: unescape(line.value).to_owned(),
                children: Vec::new(),
            });
            path.clear();
            continue;
        }
        if line.level > path.len() + 1 || roots.is_empty() {
            return Err(ParseError::Orphan {
                line: line_no,
                level: line.level,
            });
        }
        path.truncate(line.level - 1);
        let Some(root) = roots.last_mut() else {
            return Err(ParseError::Orphan {
                line: line_no,
                level: line.level,
            });
        };
        let parent = path.iter().fold(root, |node, &i| &mut node.children[i]);
        match line.tag {
            "CONT" => {
                parent.value.push('\n');
                parent.value.push_str(unescape(line.value));
            }
            "CONC" => parent.value.push_str(line.value),
            _ => {
                parent.children.push(Node {
                    level: line.level,
                    xref: line.xref.map(str::to_owned),
                    tag: line.tag.to_owned(),
                    value: unescape(line.value).to_owned(),
                    children: Vec::new(),
                });
                path.push(parent.children.len() - 1);
            }
        }
    }
    Ok(roots)
}

/// Write nodes back as GEDCOM lines. Multi-line values become CONT lines.
pub fn serialize(roots: &[Node]) -> String {
    write_lines(roots, true)
}

/// Serialize with every value written exactly as stored, for callers that escape themselves
/// (GEDCOM 5.5.1 doubles every "@" in text, not only a leading one).
pub fn serialize_verbatim(roots: &[Node]) -> String {
    write_lines(roots, false)
}

fn write_lines(roots: &[Node], escaping: bool) -> String {
    fn emit(out: &mut String, node: &Node, escaping: bool) {
        let write_value = |out: &mut String, value: &str, first: bool| {
            if escaping {
                let _ = write!(out, " {}", escape(node, value, first));
            } else {
                let _ = write!(out, " {value}");
            }
        };
        let mut lines = node.value.split('\n');
        let first = lines.next().unwrap_or("");
        let _ = write!(out, "{}", node.level);
        if let Some(xref) = &node.xref {
            let _ = write!(out, " {xref}");
        }
        let _ = write!(out, " {}", node.tag);
        if !first.is_empty() {
            write_value(out, first, true);
        }
        out.push('\n');
        for line in lines {
            let _ = write!(out, "{} CONT", node.level + 1);
            if !line.is_empty() {
                write_value(out, line, false);
            }
            out.push('\n');
        }
        for child in &node.children {
            emit(out, child, escaping);
        }
    }
    let mut out = String::new();
    for root in roots {
        emit(&mut out, root, escaping);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    const SAMPLE: &str = "0 HEAD\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Lars /Strøm/\n1 NOTE first\n2 CONT second\n2 CONC  half\n1 BIRT\n2 DATE ABT 1729\n0 TRLR\n";

    #[gtest]
    fn folds_cont_and_conc() {
        let roots = parse(SAMPLE).unwrap();
        let person = &roots[1];
        expect_that!(person.xref.as_deref(), some(eq("@I1@")));
        expect_that!(person.text("NOTE"), eq("first\nsecond half"));
        expect_that!(person.first("BIRT").unwrap().text("DATE"), eq("ABT 1729"));
    }

    #[gtest]
    fn round_trips() {
        let once = serialize(&parse(SAMPLE).unwrap());
        expect_that!(serialize(&parse(&once).unwrap()), eq(&once));
    }

    #[gtest]
    fn rejects_garbage_and_orphans() {
        expect_that!(
            parse("0 HEAD\nnot gedcom\n"),
            err(matches_pattern!(ParseError::BadLine { line: eq(&2), .. }))
        );
        expect_that!(
            parse("2 DATE 1800\n"),
            err(matches_pattern!(ParseError::Orphan { line: eq(&1), .. }))
        );
    }

    #[gtest]
    fn only_records_have_ids_and_at_text_round_trips() {
        let text = "0 @N1@ NOTE Sources\n1 CONT @R123456789@  Massachusetts Vital Records\n1 CONT @@double\n0 @N2@ SNOTE @@NI1016@\n0 @I1@ INDI\n1 FAMC @F1@\n";
        let roots = parse(text).unwrap();
        expect_that!(roots[0].children, is_empty());
        expect_that!(roots[1].value, eq("@NI1016@"));
        expect_that!(
            roots[0].value,
            eq("Sources\n@R123456789@  Massachusetts Vital Records\n@double")
        );
        let out = serialize(&roots);
        expect_that!(
            out,
            contains_substring("1 CONT @@R123456789@  Massachusetts")
        );
        expect_that!(parse(&out).unwrap(), eq(&roots));
    }

    #[gtest]
    fn handles_crlf_and_bom() {
        let roots = parse("\u{feff}0 @F1@ FAM\r\n1 HUSB @I1@\r\n").unwrap();
        expect_that!(roots[0].text("HUSB"), eq("@I1@"));
    }
}
