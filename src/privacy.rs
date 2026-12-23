//! The public copy of the tree for the website.
//!
//! Living people are left out, meaning anyone born in the last 100 years without a
//! death record: their names at most, with no dates or places.

use std::collections::BTreeSet;

use crate::checks::{MAX_FATHER_AGE, MAX_MOTHER_AGE, MIN_PARENT_AGE};
use crate::gedcom::Node;
use crate::places;
use crate::tree::{Person, Tree};

const LIVING_WINDOW: i32 = 100;

/// What the public copy keeps, by record type. Everything else is dropped: notes, sources,
/// media, Geni ids, change dates, schools, contact details, submitter records. An allowlist,
/// so a new kind of field in a future export stays private until someone adds it here.
const KEEP_RECORDS: &[&str] = &["HEAD", "INDI", "FAM", "TRLR"];
const KEEP_HEAD: &[&str] = &["GEDC", "CHAR"];
const KEEP_GEDC: &[&str] = &["VERS", "FORM"];
const KEEP_DEAD: &[&str] = &[
    "NAME", "SEX", "BIRT", "CHR", "BAPM", "DEAT", "BURI", "EMIG", "IMMI", "OCCU", "FAMC", "FAMS",
];
const KEEP_LIVING: &[&str] = &["NAME", "SEX", "FAMC", "FAMS"];
const KEEP_NAME: &[&str] = &["GIVN", "SURN"];
const KEEP_FAM: &[&str] = &["HUSB", "WIFE", "CHIL", "MARR"];
const KEEP_FAM_LIVING: &[&str] = &["HUSB", "WIFE", "CHIL"];
/// The youngest age at marriage assumed when a marriage date is all there is.
const MARRIAGE_AGE: i32 = 15;

/// The latest year `person` could have been born, from their own record or, without one, from
/// the event or relative that limits it most: a parent is at least MIN_PARENT_AGE at a child's
/// birth, and a child is born before its mother is too old. The latest year, never the
/// likeliest: guessing too early would publish someone who may be alive.
fn latest_birth(person: &Person, tree: &Tree) -> Option<i32> {
    if let Some(born) = person.born() {
        return Some(born.high);
    }
    let married_by = |p: &Person| {
        p.spouse_families
            .iter()
            .filter_map(|f| tree.families.get(f)?.married.map(|m| m.high - MARRIAGE_AGE))
            .min()
    };
    let from_parents = tree.parents_of(person).into_iter().flat_map(|p| {
        [
            p.father
                .and_then(Person::born)
                .map(|b| b.high + MAX_FATHER_AGE),
            p.mother
                .and_then(Person::born)
                .map(|b| b.high + MAX_MOTHER_AGE),
        ]
        .into_iter()
        .flatten()
    });
    // A child's birth, or failing that their wedding: the father of an 1851 bride was not born
    // in this century.
    let from_children = tree.children_of(person).filter_map(|c| {
        c.born()
            .map(|b| b.high)
            .or_else(|| married_by(c))
            .map(|b| b - MIN_PARENT_AGE)
    });
    from_parents
        .chain(from_children)
        .chain(person.seen_by)
        .chain(married_by(person))
        .min()
}

/// Living unless shown otherwise: a person with no dates and no dated relatives counts as living.
pub fn is_living(person: &Person, tree: &Tree, this_year: i32) -> bool {
    if person.has_death_record {
        return false;
    }
    latest_birth(person, tree).is_none_or(|born| born > this_year - LIVING_WINDOW)
}

fn keep(node: &Node, tags: &[&str]) -> Vec<Node> {
    node.children
        .iter()
        .filter(|c| tags.contains(&c.tag.as_str()))
        .cloned()
        .collect()
}

/// An event's date, and its place folded into one PLAC line. Geni splits places between PLAC
/// and an ADDR block; the tree viewer reads only PLAC. Street lines never pass, since
/// `places::describe` reads only CITY, STAE and CTRY.
fn event_children(event: &Node) -> Vec<Node> {
    let line = |tag: &str, value: String| Node {
        level: event.level + 1,
        xref: None,
        tag: tag.to_owned(),
        value,
        children: Vec::new(),
    };
    let mut out = Vec::new();
    let date = event.text("DATE");
    if !date.is_empty() {
        out.push(line("DATE", date.to_owned()));
    }
    let place = places::describe(event);
    if !place.is_empty() {
        out.push(line("PLAC", place));
    }
    out
}

/// Keep the allowed children of a person or family, and the allowed grandchildren under them.
fn filter_record(rec: &Node, tags: &[&str]) -> Node {
    let children = keep(rec, tags)
        .into_iter()
        .map(|child| {
            let grandchildren = match child.tag.as_str() {
                "NAME" => keep(&child, KEEP_NAME),
                "GEDC" => keep(&child, KEEP_GEDC),
                "FAMC" | "FAMS" | "HUSB" | "WIFE" | "CHIL" | "SEX" | "CHAR" | "OCCU" => Vec::new(),
                _ => event_children(&child),
            };
            Node {
                children: grandchildren,
                ..child
            }
        })
        .collect();
    Node {
        children,
        ..rec.clone()
    }
}

/// What the site shows for a living person's name, everywhere: pages, charts, search.
pub const LIVING_NAME: &str = "Living";

/// The records with every living person's names replaced by "Living": the site names no one who
/// may be alive, the immediate family included, since names, a maiden name above all, are the
/// answers to security questions. Their family links stay, so the tree still joins up.
pub fn hide_living_names(records: &[Node], tree: &Tree, this_year: i32) -> Vec<Node> {
    let living_names = living_full_names(tree, this_year);
    let living_names: Vec<&str> = living_names.iter().map(String::as_str).collect();
    let redact = |node: &Node| redact_names(node, &living_names);
    records
        .iter()
        .map(redact)
        .map(|rec| {
            let living = rec.tag == "INDI"
                && rec
                    .xref
                    .as_deref()
                    .and_then(|x| tree.people.get(x))
                    .is_some_and(|p| is_living(p, tree, this_year));
            if !living {
                return rec.clone();
            }
            let mut named = false;
            let mut children = Vec::new();
            for c in &rec.children {
                match c.tag.as_str() {
                    // One name, with no parts that could spell the real one.
                    "NAME" if !named => {
                        named = true;
                        children.push(Node {
                            value: format!("{LIVING_NAME} //"),
                            children: Vec::new(),
                            ..c.clone()
                        });
                    }
                    "NAME" | "NICK" | "_MARNM" | "ALIA" | "NOTE" => {}
                    _ => children.push(c.clone()),
                }
            }
            Node {
                children,
                ..rec.clone()
            }
        })
        .collect()
}

/// Full names of the living, longest first, to take out of quoted text too ("Mrs. Milford
/// Forwood" in an obituary). A name someone who has died also had stays: the text may well be
/// about them. One-word names are too common to tell apart.
pub fn living_full_names(tree: &Tree, this_year: i32) -> Vec<String> {
    let dead: BTreeSet<&str> = tree
        .people
        .values()
        .filter(|p| !is_living(p, tree, this_year))
        .flat_map(Person::names)
        .collect();
    let mut names: Vec<String> = tree
        .people
        .values()
        .filter(|p| is_living(p, tree, this_year))
        .flat_map(Person::names)
        .filter(|n| n.split_whitespace().count() >= 2 && !dead.contains(n))
        .map(str::to_owned)
        .collect();
    names.sort_by_key(|n| std::cmp::Reverse(n.len()));
    names.dedup();
    names
}

/// Where the words of `phrase` appear in `text` in order, with any white space between them: a
/// transcription keeps the record's line breaks, which can fall inside a name. A wrapped line may
/// start with the `>` of a Markdown quotation. Spans are byte ranges.
fn phrase_spans(text: &str, phrase: &str) -> Vec<(usize, usize)> {
    let mut words = phrase.split_whitespace();
    let Some(first) = words.next() else {
        return Vec::new();
    };
    text.match_indices(first)
        .filter_map(|(start, _)| {
            let mut end = start + first.len();
            for word in words.clone() {
                let rest = &text[end..];
                let next = rest.trim_start_matches(|c: char| c.is_whitespace() || c == '>');
                if !rest.starts_with(char::is_whitespace) || !next.starts_with(word) {
                    return None;
                }
                end = text.len() - next.len() + word.len();
            }
            Some((start, end))
        })
        .collect()
}

/// Where `name` appears in `text`: as written, or the way obituaries write a married couple,
/// with the spouse in brackets between given name and surname ("Kari (Lars) Example" for Kari
/// Example). Line breaks count as spaces. Spans are byte ranges, in order, not overlapping.
pub fn name_spans(text: &str, name: &str) -> Vec<(usize, usize)> {
    let mut spans = phrase_spans(text, name);
    let words: Vec<&str> = name.split_whitespace().collect();
    if let (Some(first), Some(last)) = (words.first(), words.last()) {
        let given = words[..words.len() - 1].join(" ");
        let starts_word = |i: usize| {
            text[..i]
                .chars()
                .next_back()
                .is_none_or(|c| !c.is_alphanumeric())
        };
        let ends_word = |i: usize| {
            text[i..]
                .chars()
                .next()
                .is_none_or(|c| !c.is_alphanumeric())
        };
        for lead in [given.as_str(), first] {
            for (i, end) in phrase_spans(text, lead) {
                let gap = text[end..].len() - text[end..].trim_start().len();
                let open = end + gap;
                if gap == 0 || !text[open..].starts_with('(') {
                    continue;
                }
                let Some(close) = text[open + 1..].find(')').map(|c| open + 1 + c) else {
                    continue;
                };
                let inside = &text[open + 1..close];
                if inside.len() > 40 || inside.contains('(') || !starts_word(i) {
                    continue;
                }
                let rest =
                    close + 1 + (text[close + 1..].len() - text[close + 1..].trim_start().len());
                if text[rest..].starts_with(last) && ends_word(rest + last.len()) {
                    spans.push((i, rest + last.len()));
                }
            }
        }
    }
    spans.sort_unstable();
    let mut kept: Vec<(usize, usize)> = Vec::new();
    for s in spans {
        if kept.last().is_none_or(|k| s.0 >= k.1) {
            kept.push(s);
        }
    }
    kept
}

/// `text` with every name in `names` replaced by LIVING_NAME, bracketed spouses included.
pub fn redact_text(text: &str, names: &[&str]) -> String {
    let mut out = text.to_owned();
    for name in names {
        let spans = name_spans(&out, name);
        for (start, end) in spans.into_iter().rev() {
            out.replace_range(start..end, LIVING_NAME);
        }
    }
    out
}

/// `node` with every name in `names` replaced by LIVING_NAME in its text and its children's.
fn redact_names(node: &Node, names: &[&str]) -> Node {
    Node {
        value: redact_text(&node.value, names),
        children: node
            .children
            .iter()
            .map(|c| redact_names(c, names))
            .collect(),
        ..node.clone()
    }
}

/// The public copy: an allowlist of fields, with living people reduced to a name.
pub fn public_copy(records: &[Node], tree: &Tree, this_year: i32) -> Vec<Node> {
    let living: BTreeSet<&str> = tree
        .people
        .values()
        .filter(|p| is_living(p, tree, this_year))
        .map(|p| p.xref.as_str())
        .collect();
    let has_living_spouse =
        |rec: &Node| living.contains(rec.text("HUSB")) || living.contains(rec.text("WIFE"));
    records
        .iter()
        .filter(|rec| KEEP_RECORDS.contains(&rec.tag.as_str()))
        .map(|rec| {
            let xref = rec.xref.as_deref().unwrap_or("");
            let tags = match rec.tag.as_str() {
                "HEAD" => KEEP_HEAD,
                "INDI" if living.contains(xref) => KEEP_LIVING,
                "INDI" => KEEP_DEAD,
                // A marriage date or place would date a living person.
                "FAM" if has_living_spouse(rec) => KEEP_FAM_LIVING,
                "FAM" => KEEP_FAM,
                _ => &[],
            };
            filter_record(rec, tags)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{gedcom, tree};
    use googletest::prelude::*;

    const SAMPLE: &str = "\
0 HEAD
1 SUBM @U1@
1 CHAR UTF-8
0 @U1@ SUBM
1 NAME Owner
1 ADDR 1 Example Street
0 @I1@ INDI
1 NAME Hans Olsen /Fjeld/
1 BIRT
2 DATE 9 MAR 1830
2 PLAC Nordre Fjeld, Valle, Aust-Agder, Norway
1 ADDR 99 Private Road
1 SUBM @U1@
1 NOTE Mentions a living grandchild
1 OBJE
2 FILE https://media.example/photo.jpg
1 RFN geni:1
1 BURI
2 SOUR @S1@
2 ADDR
3 ADR1 12 Church Lane
3 CITY Westby
0 @I3@ INDI
1 NAME Living /Example/
1 BIRT
2 DATE 1990
2 PLAC St. Ansgar, Iowa
1 NOTE Private note
2 CONT second line
1 FAMC @F2@
0 @I5@ INDI
1 NAME Parent /Recent/
1 FAMS @F2@
0 @F2@ FAM
1 HUSB @I5@
1 CHIL @I3@
1 MARR
2 DATE 1985
0 TRLR
";

    fn public(text: &str) -> String {
        let records = gedcom::parse(text).unwrap();
        gedcom::serialize(&public_copy(&records, &tree::build(&records), 2026))
    }

    #[gtest]
    fn hides_living_people_and_every_address() {
        let out = public(SAMPLE);
        expect_that!(out, contains_substring("Living /Example/"));
        expect_that!(out, contains_substring("9 MAR 1830"));
        expect_that!(out, contains_substring("2 PLAC Westby"));
        for hidden in [
            "1990",
            "St. Ansgar",
            "Example Street",
            "Owner",
            "Private note",
            "1985",
            "Oak",
        ] {
            expect_that!(out, not(contains_substring(hidden)), "{hidden}");
        }
    }

    #[gtest]
    fn hide_living_names_renames_only_the_living() {
        let records = gedcom::parse(SAMPLE).unwrap();
        let tree = tree::build(&records);
        let renamed = tree::build(&hide_living_names(&records, &tree, 2026));
        let living: Vec<&String> = tree
            .people
            .values()
            .filter(|p| is_living(p, &tree, 2026))
            .map(|p| &p.xref)
            .collect();
        expect_that!(living.is_empty(), eq(false));
        for (xref, person) in &renamed.people {
            let want = if living.contains(&xref) {
                LIVING_NAME
            } else {
                tree.people[xref].name.as_str()
            };
            expect_that!(person.name.as_str(), eq(want), "{xref}");
        }
    }

    #[gtest]
    fn hide_living_names_takes_living_names_out_of_record_text() {
        let text = "0 @I1@ INDI\n1 NAME Per /Example/\n1 BIRT\n2 DATE 1990\n\
                    0 @I2@ INDI\n1 NAME Anna /Old/\n1 BIRT\n2 DATE 1850\n1 DEAT\n2 DATE 1920\n\
                    0 @S1@ SOUR\n1 NOTE Survived by Mrs. Per Example and Anna Old.\n";
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        let out = gedcom::serialize(&hide_living_names(&records, &tree, 2026));
        expect_that!(
            out,
            contains_substring("Survived by Mrs. Living and Anna Old.")
        );
        expect_that!(out, not(contains_substring("Per Example")));
    }

    #[gtest]
    fn hide_living_names_takes_out_a_married_name() {
        let text = "0 @I1@ INDI\n1 NAME Kari Ann /Example/\n2 _MARNM Sample\n1 BIRT\n2 DATE 1960\n\
                    0 @S1@ SOUR\n1 NOTE Survived by Kari Ann (Lars) Sample.\n";
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        let out = gedcom::serialize(&hide_living_names(&records, &tree, 2026));
        expect_that!(out, contains_substring("Survived by Living."));
    }

    #[gtest]
    fn redact_text_catches_a_bracketed_spouse() {
        let names = ["Kari Ann Example", "Per Sample"];
        expect_that!(
            redact_text(
                "Mrs. Per (Anna) Sample and Kari Ann (Lars) Example, Kari (Lars) Example",
                &names
            ),
            eq("Mrs. Living and Living, Living")
        );
        expect_that!(
            redact_text("Kari (Lars) Examples", &names),
            eq("Kari (Lars) Examples")
        );
    }

    #[gtest]
    fn redact_text_catches_a_name_broken_over_two_lines() {
        let names = ["Kari Ann Example"];
        for text in [
            "Mrs. Kari\nAnn Example, Westby",
            "Mrs. Kari Ann\n> Example, Westby",
            "Mrs. Kari Ann\n(Lars)\nExample, Westby",
        ] {
            expect_that!(redact_text(text, &names), eq("Mrs. Living, Westby"));
        }
        expect_that!(
            redact_text("Kari AnnExample", &names),
            eq("Kari AnnExample")
        );
    }

    #[gtest]
    fn parent_of_a_child_married_long_ago_is_not_living() {
        let text = "0 @P@ INDI\n1 NAME Lars /Old/\n1 FAMS @F1@\n\
                    0 @C@ INDI\n1 NAME Kari /Old/\n1 FAMC @F1@\n1 FAMS @F2@\n\
                    0 @F1@ FAM\n1 HUSB @P@\n1 CHIL @C@\n\
                    0 @F2@ FAM\n1 WIFE @C@\n1 MARR\n2 DATE 1851\n";
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        expect_that!(is_living(&tree.people["@P@"], &tree, 2026), eq(false));
    }

    #[gtest]
    fn undated_parent_of_recent_child_counts_as_living() {
        let records = gedcom::parse(SAMPLE).unwrap();
        let tree = tree::build(&records);
        expect_that!(is_living(&tree.people["@I5@"], &tree, 2026), eq(true));
    }

    #[gtest]
    fn undated_person_alone_counts_as_living_and_old_relative_does_not() {
        let text = "0 @A@ INDI\n1 NAME Nobody /Known/\n\
                    0 @P@ INDI\n1 NAME P /X/\n1 FAMS @F@\n\
                    0 @C@ INDI\n1 NAME C /X/\n1 BIRT\n2 DATE 1850\n1 FAMC @F@\n\
                    0 @F@ FAM\n1 HUSB @P@\n1 CHIL @C@\n";
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        expect_that!(is_living(&tree.people["@A@"], &tree, 2026), eq(true));
        expect_that!(is_living(&tree.people["@P@"], &tree, 2026), eq(false));
    }

    #[gtest]
    fn a_birth_date_that_could_be_recent_counts_as_living() {
        for (date, living) in [
            ("BEF 1950", true),
            ("BET 1920 AND 1940", true),
            ("ABT 1924", true),
            ("BEF 1900", false),
        ] {
            let text = format!("0 @A@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE {date}\n");
            let tree = tree::build(&gedcom::parse(&text).unwrap());
            expect_that!(
                is_living(&tree.people["@A@"], &tree, 2026),
                eq(living),
                "{date}"
            );
        }
    }

    #[gtest]
    fn an_undated_relative_who_could_be_alive_counts_as_living() {
        // A parent of a 1945 child may have been born in 1931, and a child of a mother born in
        // 1890 as late as 1940.
        let text = "0 @P@ INDI\n1 NAME P /X/\n1 FAMS @F@\n\
                    0 @M@ INDI\n1 NAME M /X/\n1 BIRT\n2 DATE 1890\n1 DEAT Y\n1 FAMS @G@\n\
                    0 @C@ INDI\n1 NAME C /X/\n1 BIRT\n2 DATE 1945\n1 FAMC @F@\n\
                    0 @D@ INDI\n1 NAME D /X/\n1 FAMC @G@\n\
                    0 @F@ FAM\n1 HUSB @P@\n1 CHIL @C@\n\
                    0 @G@ FAM\n1 WIFE @M@\n1 CHIL @D@\n";
        let tree = tree::build(&gedcom::parse(text).unwrap());
        expect_that!(is_living(&tree.people["@P@"], &tree, 2026), eq(true));
        expect_that!(is_living(&tree.people["@D@"], &tree, 2026), eq(true));
    }

    #[gtest]
    fn an_old_event_dates_a_person_with_no_birth() {
        let text = "0 @A@ INDI\n1 NAME A /X/\n1 RESI\n2 DATE 1930\n1 EMIG\n2 DATE 1882\n\
                    0 @B@ INDI\n1 NAME B /X/\n1 RESI\n2 DATE 1938\n";
        let tree = tree::build(&gedcom::parse(text).unwrap());
        expect_that!(is_living(&tree.people["@A@"], &tree, 2026), eq(false));
        expect_that!(is_living(&tree.people["@B@"], &tree, 2026), eq(true));
    }

    #[gtest]
    fn hide_living_names_takes_out_a_second_name() {
        let text = "0 @I1@ INDI\n1 NAME Kari Ann /Example/\n1 NAME Kari /Sample/\n2 TYPE MARRIED\n\
                    1 BIRT\n2 DATE 1960\n\
                    0 @S1@ SOUR\n1 NOTE Survived by a sister, Mrs. Kari Sample.\n";
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        let out = gedcom::serialize(&hide_living_names(&records, &tree, 2026));
        expect_that!(out, contains_substring("a sister, Mrs. Living."));
    }

    #[gtest]
    fn an_old_marriage_dates_an_undated_spouse() {
        let text = "0 @W@ INDI\n1 NAME Greta /T/\n1 FAMS @F@\n\
                    0 @F@ FAM\n1 WIFE @W@\n1 MARR\n2 DATE 1802\n\
                    0 @V@ INDI\n1 NAME Recent /T/\n1 FAMS @G@\n\
                    0 @G@ FAM\n1 WIFE @V@\n1 MARR\n2 DATE 1990\n";
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        expect_that!(is_living(&tree.people["@W@"], &tree, 2026), eq(false));
        expect_that!(is_living(&tree.people["@V@"], &tree, 2026), eq(true));
    }

    #[gtest]
    fn death_record_without_date_is_not_living() {
        let text = "0 @A@ INDI\n1 NAME Gone /X/\n1 BIRT\n2 DATE 1950\n1 DEAT Y\n";
        let records = gedcom::parse(text).unwrap();
        let tree = tree::build(&records);
        expect_that!(is_living(&tree.people["@A@"], &tree, 2026), eq(false));
    }
}
