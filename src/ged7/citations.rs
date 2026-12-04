//! Move the citations converted from Geni onto the facts they support.
//!
//! After `convert7`, each person has one citation per Geni document, listing the Geni fields the
//! document was tagged with (`_GENI_FIELD`). Here each field is sorted:
//! - a field naming a fact ("Date of Birth", "Place of Burial", "First Name", "Occupation")
//!   moves the citation onto that fact: BIRT, DEAT, BURI, BAPM or CHR, NAME, OCCU, TITL, RESI;
//! - a page reference ("Page 126", "Pg. 184-5", "257-258") becomes the citation's PAGE;
//! - anything else Geni users typed becomes a NOTE on the citation.
//!
//! A citation for a fact the person does not have stays on the person: no fact is invented.
//! Facts GEDCOM 7 cannot cite directly (SEX) also stay on the person. No QUAY is set: a citation
//! without QUAY has not been checked yet. Each SOUR record gets `_KIND` from `sources::classify`.

use super::sources;
use crate::gedcom::Node;

#[derive(Debug, Default, PartialEq, Eq)]
pub struct Summary {
    /// Citations placed on a fact, by the fact's tag.
    pub on_facts: Vec<(String, usize)>,
    /// Citations left on the person (no matching fact, or not citable).
    pub on_person: usize,
    pub pages: usize,
    pub notes: usize,
    /// Sources by kind.
    pub kinds: Vec<(String, usize)>,
}

/// Where a Geni field's evidence belongs.
enum Field {
    Fact(&'static [&'static str]),
    Person,
    Page(String),
    Note(String),
}

fn sort_field(text: &str) -> Field {
    match text.trim_end_matches(':') {
        "First Name" | "Last Name" | "Birth Surname" | "Middle Name" | "Display Name"
        | "Also Known As" | "Suffix" | "Nickname" | "Sir" => Field::Fact(&["NAME"]),
        "Title" => Field::Fact(&["TITL", "NAME"]),
        "Date of Birth" | "Place of Birth" => Field::Fact(&["BIRT"]),
        "Date of Death" | "Place of Death" | "Cause of Death" => Field::Fact(&["DEAT"]),
        "Date of Burial" | "Place of Burial" | "Burial" => Field::Fact(&["BURI"]),
        "Date of Baptism" | "Place of Baptism" => Field::Fact(&["BAPM", "CHR"]),
        "Occupation" => Field::Fact(&["OCCU"]),
        "Last Residence" | "Current Location" => Field::Fact(&["RESI"]),
        "Gender" | "Living Status" | "Ethnicity" => Field::Person,
        other if is_page(other) => Field::Page(other.to_owned()),
        other => Field::Note(other.to_owned()),
    }
}

/// "Page 126", "Pages 123-126", "Pg. 184-5", "p. 19", or a bare "257-258".
fn is_page(text: &str) -> bool {
    let lower = text.to_lowercase();
    let rest = ["pages ", "page ", "pg. ", "pg ", "pp. ", "p. "]
        .iter()
        .find_map(|p| lower.strip_prefix(p))
        .unwrap_or(&lower);
    !rest.is_empty()
        && rest.chars().any(|c| c.is_ascii_digit())
        && rest
            .chars()
            .all(|c| c.is_ascii_digit() || matches!(c, '-' | '–' | ',' | ' '))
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

/// A citation of `source`, written at `level`, with its page and notes.
fn citation(level: usize, source: &str, pages: &[String], notes: &[String]) -> Node {
    let mut children = Vec::new();
    if !pages.is_empty() {
        children.push(line(level + 1, "PAGE", &pages.join("; "), Vec::new()));
    }
    if !notes.is_empty() {
        children.push(line(level + 1, "NOTE", &notes.join("\n"), Vec::new()));
    }
    line(level, "SOUR", source, children)
}

fn count(list: &mut Vec<(String, usize)>, key: &str) {
    match list.iter_mut().find(|(k, _)| k == key) {
        Some((_, n)) => *n += 1,
        None => list.push((key.to_owned(), 1)),
    }
}

fn place_on_person(person: &mut Node, summary: &mut Summary) {
    let (geni, kept): (Vec<Node>, Vec<Node>) = std::mem::take(&mut person.children)
        .into_iter()
        .partition(|c| c.tag == "SOUR" && c.first("_GENI_FIELD").is_some());
    person.children = kept;
    let mut on_person: Vec<Node> = Vec::new();
    for cit in geni {
        let mut facts: Vec<&'static [&'static str]> = Vec::new();
        let mut person_level = false;
        let (mut pages, mut notes) = (Vec::new(), Vec::new());
        for field in cit.all("_GENI_FIELD") {
            match sort_field(&field.value) {
                Field::Fact(tags) if !facts.contains(&tags) => facts.push(tags),
                Field::Fact(_) => {}
                Field::Person => person_level = true,
                Field::Page(p) => pages.push(p),
                Field::Note(n) => notes.push(n),
            }
        }
        summary.pages += usize::from(!pages.is_empty());
        summary.notes += usize::from(!notes.is_empty());
        for tags in &facts {
            let target = tags
                .iter()
                .find_map(|t| person.children.iter().position(|c| c.tag == *t));
            match target {
                Some(i) => {
                    let fact = &mut person.children[i];
                    count(&mut summary.on_facts, &fact.tag);
                    fact.children
                        .push(citation(fact.level + 1, &cit.value, &pages, &notes));
                }
                None => person_level = true,
            }
        }
        if (person_level || facts.is_empty()) && !on_person.iter().any(|c| c.value == cit.value) {
            on_person.push(citation(1, &cit.value, &pages, &notes));
        }
    }
    summary.on_person += on_person.len();
    person.children.extend(on_person);
}

/// A `_KIND` already set (by a person who read the document) is kept.
fn classify_source(source: &mut Node, summary: &mut Summary) {
    if let Some(kind) = source.first("_KIND") {
        count(&mut summary.kinds, &kind.value);
        return;
    }
    let kind = sources::classify(source.text("TITL"));
    count(&mut summary.kinds, &kind.to_string());
    source
        .children
        .push(line(1, "_KIND", &kind.to_string(), Vec::new()));
}

/// Declare `_KIND`, and drop `_GENI_FIELD` now that no citation uses it.
fn update_schema(head: &mut Node) {
    let Some(schema) = head.children.iter_mut().find(|c| c.tag == "SCHMA") else {
        return;
    };
    schema
        .children
        .retain(|t| !t.value.starts_with("_GENI_FIELD "));
    if !schema
        .children
        .iter()
        .any(|t| t.value.starts_with("_KIND "))
    {
        schema.children.push(line(
            2,
            "TAG",
            "_KIND https://github.com/thekeenant/gedcheck/blob/main/docs/GEDCOM.md#kind",
            Vec::new(),
        ));
    }
}

pub fn place(records: &mut [Node]) -> Summary {
    let mut summary = Summary::default();
    for rec in records.iter_mut() {
        match rec.tag.as_str() {
            "HEAD" => update_schema(rec),
            "INDI" => place_on_person(rec, &mut summary),
            "SOUR" => classify_source(rec, &mut summary),
            _ => {}
        }
    }
    summary
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ged7::validate::validate;
    use crate::gedcom;
    use googletest::prelude::*;

    const TREE: &str = "\
0 HEAD
1 GEDC
2 VERS 7.0
1 SCHMA
2 TAG _GENI_FIELD https://github.com/thekeenant/gedcheck/blob/main/docs/GEDCOM.md#geni-field
0 @I1@ INDI
1 NAME Hans /Fjeld/
1 SEX M
1 BIRT
2 DATE 9 MAR 1830
1 SOUR @SR1@
2 _GENI_FIELD First Name
2 _GENI_FIELD Date of Birth
2 _GENI_FIELD Gender
2 _GENI_FIELD Page 126
2 _GENI_FIELD Will proved 1653
1 SOUR @SR2@
2 _GENI_FIELD Date of Death
1 SOUR @SR1@
2 PAGE kept as is
0 @SR1@ SOUR
1 TITL https://www.digitalarkivet.no/en/view/1/pu00000000000001
0 @SR2@ SOUR
1 TITL https://www.findagrave.com/memorial/1000001
0 TRLR
";

    #[gtest]
    fn moves_citations_onto_facts_and_classifies_sources() {
        let mut records = gedcom::parse(TREE).unwrap();
        let summary = place(&mut records);
        let problems = validate(&records);
        expect_that!(problems, is_empty(), "{problems:#?}");
        let text = gedcom::serialize(&records);
        for expected in [
            "1 NAME Hans /Fjeld/\n2 SOUR @SR1@\n3 PAGE Page 126\n3 NOTE Will proved 1653",
            "1 BIRT\n2 DATE 9 MAR 1830\n2 SOUR @SR1@\n3 PAGE Page 126",
            // No DEAT to cite, and SEX cannot be cited: both stay on the person.
            "1 SOUR @SR1@\n2 PAGE Page 126\n2 NOTE Will proved 1653\n1 SOUR @SR2@\n0 @SR1@",
            "1 SOUR @SR1@\n2 PAGE kept as is",
            "1 _KIND index",
            "1 _KIND compiled",
            "2 TAG _KIND https://github.com/thekeenant/gedcheck/blob/main/docs/GEDCOM.md#kind",
        ] {
            expect_that!(
                text,
                contains_substring(expected),
                "{expected}\n---\n{text}"
            );
        }
        expect_that!(text, not(contains_substring("_GENI_FIELD")));
        expect_that!(
            summary,
            eq(&Summary {
                on_facts: vec![("NAME".to_owned(), 1), ("BIRT".to_owned(), 1)],
                on_person: 2,
                pages: 1,
                notes: 1,
                kinds: vec![("index".to_owned(), 1), ("compiled".to_owned(), 1)],
            })
        );
    }

    #[gtest]
    fn recognises_page_references() {
        for page in [
            "Page 126",
            "Pages 123-126",
            "Pg. 184-5",
            "p. 19",
            "257-258",
            "123",
        ] {
            expect_that!(is_page(page), eq(true), "{page}");
        }
        for not_page in ["Page", "William", "Will proved 1653", "65,616)"] {
            expect_that!(is_page(not_page), eq(false), "{not_page}");
        }
    }
}
