//! Check a GEDCOM 7 file against the specification's structure, cardinality and payload rules.
//!
//! Extension structures (tags starting with "_") are allowed anywhere. Inside one, only further
//! extension tags are accepted: the specification gives a standard tag there no defined meaning,
//! and python-gedcom7 rejects it.

use std::collections::HashMap;

use super::grammar;
use super::spec::{Spec, short};
use crate::gedcom::{Node, is_pointer};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Problem {
    pub path: String,
    pub message: String,
}

struct Walk<'a> {
    spec: &'a Spec,
    /// Record id to the record's structure URI, for checking what a pointer points at.
    records: HashMap<&'a str, &'a str>,
    problems: Vec<Problem>,
}

fn label(node: &Node) -> String {
    match &node.xref {
        Some(x) => format!("{} {}", node.tag, x),
        None => node.tag.clone(),
    }
}

impl Walk<'_> {
    fn report(&mut self, path: &str, message: String) {
        self.problems.push(Problem {
            path: path.to_owned(),
            message,
        });
    }

    fn payload(&mut self, node: &Node, uri: &str, path: &str) {
        let kind = self.spec.payload(uri);
        let v = node.value.as_str();
        let base = "https://gedcom.io/terms/v7/";
        let ok = match kind {
            "" => v.is_empty(),
            "Y|<NULL>" => v.is_empty() || v == "Y",
            "http://www.w3.org/2001/XMLSchema#nonNegativeInteger" => {
                !v.is_empty() && v.chars().all(|c| c.is_ascii_digit())
            }
            "http://www.w3.org/2001/XMLSchema#Language" => {
                !v.is_empty() && v.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
            }
            "http://www.w3.org/ns/dcat#mediaType" => grammar::is_media_type(v),
            k if k == format!("{base}type-Enum") => self.spec.enum_allows(uri, v),
            k if k == format!("{base}type-List#Enum") => v
                .split(',')
                .all(|item| self.spec.enum_allows(uri, item.trim())),
            k if k == format!("{base}type-Date") => grammar::is_date_value(v),
            k if k == format!("{base}type-Date#period") => grammar::is_date_period(v),
            k if k == format!("{base}type-Date#exact") => grammar::is_date_exact(v),
            k if k == format!("{base}type-Time") => grammar::is_time(v),
            k if k == format!("{base}type-Age") => grammar::is_age(v),
            k if k == format!("{base}type-Name") => grammar::is_personal_name(v),
            k if k == format!("{base}type-FilePath") => !v.is_empty(),
            k if k == format!("{base}type-TagDef") => grammar::is_tag_def(v),
            k if k.starts_with("@<") => {
                let target = &k[2..k.len() - 2];
                v == "@VOID@" || self.records.get(v).is_some_and(|r| *r == target)
            }
            _ => true,
        };
        if !ok {
            let expected = if kind.is_empty() {
                "no value"
            } else {
                short(kind)
            };
            self.report(path, format!("value {v:?} is not a valid {expected}"));
        }
    }

    fn extension(&mut self, node: &Node, path: &str) {
        for child in &node.children {
            let child_path = format!("{path} > {}", child.tag);
            if grammar::is_ext_tag(&child.tag) {
                self.extension(child, &child_path);
            } else {
                self.report(
                    &child_path,
                    format!("standard tag {} inside extension {}", child.tag, node.tag),
                );
            }
        }
    }

    fn node(&mut self, node: &Node, uri: &str, path: &str) {
        if let Some(c) = node.value.chars().find(|c| grammar::is_banned(*c)) {
            self.report(path, format!("banned character U+{:04X}", u32::from(c)));
        }
        self.payload(node, uri, path);
        let mut counts: HashMap<String, usize> = HashMap::new();
        for child in &node.children {
            let child_path = format!("{path} > {}", child.tag);
            if grammar::is_ext_tag(&child.tag) {
                self.extension(child, &child_path);
                continue;
            }
            match self.spec.structure(uri, &child.tag) {
                Some(child_uri) => {
                    let child_uri = child_uri.to_owned();
                    *counts.entry(child_uri.clone()).or_default() += 1;
                    self.node(child, &child_uri, &child_path);
                }
                None => self.report(
                    &child_path,
                    format!("{} is not allowed under {}", child.tag, short(uri)),
                ),
            }
        }
        for (child_uri, card) in self.spec.substructures(uri) {
            let n = counts.get(child_uri).copied().unwrap_or(0);
            if n < card.min || card.max.is_some_and(|max| n > max) {
                let max = card.max.map_or("M".to_owned(), |m| m.to_string());
                self.report(
                    path,
                    format!(
                        "{} appears {n} times; allowed {{{}:{max}}}",
                        short(child_uri),
                        card.min
                    ),
                );
            }
        }
    }
}

pub fn validate(records: &[Node]) -> Vec<Problem> {
    let spec = Spec::load();
    let mut records_by_id = HashMap::new();
    for rec in records {
        if let (Some(x), Some(uri)) = (&rec.xref, spec.structure("", &rec.tag)) {
            records_by_id.insert(x.as_str(), uri);
        }
    }
    let mut walk = Walk {
        spec: &spec,
        records: records_by_id,
        problems: Vec::new(),
    };
    let version = records
        .first()
        .filter(|h| h.tag == "HEAD")
        .and_then(|h| h.first("GEDC"))
        .map(|g| g.text("VERS"));
    if !version.is_some_and(|v| v.starts_with("7.")) {
        walk.report(
            "HEAD",
            "the file must start with a GEDCOM 7.x header".to_owned(),
        );
    }
    if records.last().is_none_or(|t| t.tag != "TRLR") {
        walk.report("TRLR", "the file must end with TRLR".to_owned());
    }
    let mut uses: HashMap<&str, usize> = HashMap::new();
    for x in records.iter().filter_map(|r| r.xref.as_deref()) {
        *uses.entry(x).or_default() += 1;
    }
    let mut reported = std::collections::HashSet::new();
    for rec in records {
        let path = label(rec);
        if let Some(x) = rec.xref.as_deref()
            && uses[x] > 1
            && reported.insert(x)
        {
            walk.report(&path, format!("{x} is used by {} records", uses[x]));
        }
        if let Some(x) = &rec.xref
            && (x == "@VOID@" || !is_pointer(x))
        {
            walk.report(&path, format!("{x} is not a valid record id"));
        }
        match spec.structure("", &rec.tag) {
            Some(uri) => walk.node(rec, uri, &path),
            None if grammar::is_ext_tag(&rec.tag) => walk.extension(rec, &path),
            None => walk.report(&path, format!("{} is not a record type", rec.tag)),
        }
    }
    let families: HashMap<&str, &Node> = records
        .iter()
        .filter(|r| r.tag == "FAM")
        .filter_map(|r| Some((r.xref.as_deref()?, r)))
        .collect();
    for rec in records.iter().filter(|r| r.tag == "INDI") {
        for famc in rec.all("FAMC") {
            let path = format!("{} > FAMC", label(rec));
            link_labels(&mut walk, famc, &path);
            if let Some(fam) = families.get(famc.value.as_str()) {
                every_parent_labelled(&mut walk, famc, fam, &path);
            }
        }
    }
    walk.problems
}

/// A parent link's confidence (`_CONF` under FAMC, the repo's own extension): one known label
/// per parent, so every page reads the same answer. A `_CONF` with no `_ROLE` covers both.
fn link_labels(walk: &mut Walk<'_>, famc: &Node, path: &str) {
    let mut seen: HashMap<&str, &str> = HashMap::new();
    for conf in famc.all("_CONF") {
        let value = conf.value.as_str();
        if !matches!(value, "proven" | "supported" | "traditional" | "open") {
            walk.report(
                path,
                format!("_CONF {value:?} is not proven, supported, traditional or open"),
            );
        }
        let roles: Vec<&str> = conf.all("_ROLE").map(|r| r.value.as_str()).collect();
        let roles = if roles.is_empty() {
            vec!["FATH", "MOTH"]
        } else {
            roles
        };
        for role in roles {
            if !matches!(role, "FATH" | "MOTH") {
                walk.report(path, format!("_ROLE {role:?} is not FATH or MOTH"));
            } else if let Some(before) = seen.insert(role, value) {
                walk.report(
                    path,
                    format!("the {role} link is labelled twice ({before}, {value})"),
                );
            }
        }
    }
}

/// Once a link is labelled at all, every parent the family names is labelled: a father marked
/// proven beside a mother nobody assessed reads as if the mother were weighed and found open. "open" is written out when that is the verdict.
fn every_parent_labelled(walk: &mut Walk<'_>, famc: &Node, fam: &Node, path: &str) {
    let confs: Vec<&Node> = famc.all("_CONF").collect();
    if confs.is_empty() {
        return;
    }
    let covers = |role: &str| {
        confs.iter().any(|c| {
            let mut roles = c.all("_ROLE").peekable();
            roles.peek().is_none() || roles.any(|r| r.value == role)
        })
    };
    for (tag, role) in [("HUSB", "FATH"), ("WIFE", "MOTH")] {
        if fam.first(tag).is_some() && !covers(role) {
            walk.report(path, format!("the {role} link has no label"));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gedcom;
    use googletest::prelude::*;

    fn problems(text: &str) -> Vec<String> {
        validate(&gedcom::parse(text).unwrap())
            .into_iter()
            .map(|p| format!("{}: {}", p.path, p.message))
            .collect()
    }

    const HEAD: &str = "0 HEAD\n1 GEDC\n2 VERS 7.0\n";

    #[gtest]
    fn a_record_id_is_used_once() {
        let found = problems(&format!(
            "{HEAD}0 @S1@ SOUR\n1 TITL A\n0 @S1@ SOUR\n1 TITL A\n0 @S2@ SOUR\n0 TRLR\n"
        ));
        expect_that!(found, contains(eq("SOUR @S1@: @S1@ is used by 2 records")));
        expect_that!(found.iter().filter(|p| p.contains("@S2@")).count(), eq(0));
    }

    #[gtest]
    fn a_parent_link_has_one_known_label_per_parent() {
        let found = problems(&format!(
            "{HEAD}0 @F1@ FAM\n\
             0 @I1@ INDI\n1 FAMC @F1@\n2 _CONF proven\n3 _ROLE FATH\n3 _ROLE MOTH\n\
             0 @I2@ INDI\n1 FAMC @F1@\n2 _CONF proven\n3 _ROLE FATH\n2 _CONF maybe\n3 _ROLE FATH\n\
             0 @I3@ INDI\n1 FAMC @F1@\n2 _CONF supported\n3 _ROLE MOM\n0 TRLR\n"
        ));
        expect_that!(
            found.iter().filter(|p| p.starts_with("INDI @I1@")).count(),
            eq(0)
        );
        expect_that!(
            found,
            all![
                contains(eq(
                    "INDI @I2@ > FAMC: _CONF \"maybe\" is not proven, supported, traditional or open"
                )),
                contains(eq(
                    "INDI @I2@ > FAMC: the FATH link is labelled twice (proven, maybe)"
                )),
                contains(eq("INDI @I3@ > FAMC: _ROLE \"MOM\" is not FATH or MOTH"))
            ]
        );
    }

    #[gtest]
    fn every_parent_of_a_labelled_link_is_labelled() {
        let found = problems(&format!(
            "{HEAD}0 @F1@ FAM\n1 HUSB @I8@\n1 WIFE @I9@\n0 @I8@ INDI\n0 @I9@ INDI\n\
             0 @I1@ INDI\n1 FAMC @F1@\n2 _CONF proven\n3 _ROLE FATH\n\
             0 @I2@ INDI\n1 FAMC @F1@\n2 _CONF proven\n3 _ROLE FATH\n2 _CONF open\n3 _ROLE MOTH\n\
             0 @I3@ INDI\n1 FAMC @F1@\n0 TRLR\n"
        ));
        expect_that!(
            found,
            contains(eq("INDI @I1@ > FAMC: the MOTH link has no label"))
        );
        expect_that!(
            found
                .iter()
                .filter(|p| p.contains("@I2@") || p.contains("@I3@"))
                .count(),
            eq(0)
        );
    }

    #[gtest]
    fn accepts_a_small_valid_file() {
        let text = format!(
            "{HEAD}0 @I1@ INDI\n1 NAME Hans /Fjeld/\n1 SEX M\n1 BIRT\n2 DATE 9 MAR 1830\n\
             1 FAMC @F1@\n2 _CONF proven\n3 _ROLE FATH\n1 SOUR @S1@\n2 PAGE p. 19\n\
             0 @F1@ FAM\n1 CHIL @I1@\n0 @S1@ SOUR\n1 TITL Valle parish register\n0 TRLR\n"
        );
        expect_that!(problems(&text), is_empty());
    }

    #[gtest]
    fn reports_bad_structure_cardinality_payload_and_pointers() {
        let text = format!(
            "{HEAD}0 @I1@ INDI\n1 SEX Q\n1 BIRT\n2 DATE abt 1688\n1 FAMC @I1@\n1 RFN geni:1\n1 NOTE 1366\u{96}1407\n\
             1 FAMS @F9@\n2 _CONF proven\n3 ROLE FATH\n\
             0 @S1@ SOUR\n1 TITL a\n1 TITL b\n0 TRLR\n"
        );
        expect_that!(
            problems(&text),
            unordered_elements_are![
                contains_substring("SEX: value \"Q\""),
                contains_substring("DATE: value \"abt 1688\""),
                contains_substring("FAMC: value \"@I1@\""),
                contains_substring("RFN is not allowed under record-INDI"),
                contains_substring("SOUR @S1@: TITL appears 2 times"),
                contains_substring("NOTE: banned character U+0096"),
                contains_substring("FAMS: value \"@F9@\""),
                contains_substring("standard tag ROLE inside extension _CONF"),
            ]
        );
    }

    #[gtest]
    fn requires_a_gedcom_7_header() {
        expect_that!(
            problems("0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 TRLR\n"),
            elements_are![contains_substring("GEDCOM 7.x header")]
        );
    }
}
