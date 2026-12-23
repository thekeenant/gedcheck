//! Consistency checks. Each finding is a lead to research, not a verdict.
//!
//! Thresholds: a parent younger than about 14, a
//! mother older than about 50. Date ranges are compared at their most
//! forgiving ends, so a finding means the dates conflict even read generously.

use std::collections::BTreeMap;
use std::fmt;

use unicode_normalization::UnicodeNormalization;

use crate::places;
use crate::tree::{Person, Tree};

pub const MIN_PARENT_AGE: i32 = 14;
pub const MAX_MOTHER_AGE: i32 = 50;
pub const MAX_FATHER_AGE: i32 = 80;
const MAX_LIFESPAN: i32 = 105;
/// A child can be born up to a year after the father's death.
const POSTHUMOUS_YEARS: i32 = 1;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Kind {
    DeathBeforeBirth,
    BurialBeforeDeath,
    Lifespan,
    ParentTooYoung,
    MotherTooOld,
    FatherTooOld,
    BornAfterMotherDied,
    BornAfterFatherDied,
    PossibleDuplicate,
    UncertainPlace,
    AmericanPlaceTooEarly,
    PlaceMapMismatch,
}

impl fmt::Display for Kind {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(match self {
            Kind::DeathBeforeBirth => "death before birth",
            Kind::BurialBeforeDeath => "burial before death",
            Kind::Lifespan => "lived over 105 years",
            Kind::ParentTooYoung => "parent under 14 at child's birth",
            Kind::MotherTooOld => "mother over 50 at child's birth",
            Kind::FatherTooOld => "father over 80 at child's birth",
            Kind::BornAfterMotherDied => "child born after mother died",
            Kind::BornAfterFatherDied => "child born over a year after father died",
            Kind::PossibleDuplicate => "possible duplicate person",
            Kind::UncertainPlace => "place is a guess (?, probably, unknown)",
            Kind::AmericanPlaceTooEarly => "place in the Americas before 1607",
            Kind::PlaceMapMismatch => "same place text, different or missing coordinates",
        })
    }
}

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Finding {
    pub kind: Kind,
    pub people: Vec<String>,
    pub detail: String,
}

fn person_checks(p: &Person, out: &mut Vec<Finding>) {
    let mut add = |kind, detail: String| {
        out.push(Finding {
            kind,
            people: vec![p.xref.clone()],
            detail,
        });
    };
    let life = format!("{}: b. {}, d. {}", p.name, p.birth_date(), p.death_date());
    if let (Some(born), Some(died)) = (p.born(), p.died()) {
        if died.high < born.low {
            add(Kind::DeathBeforeBirth, life.clone());
        }
        if died.low - born.high > MAX_LIFESPAN {
            add(Kind::Lifespan, life.clone());
        }
    }
    let buried = p.burial.as_ref().and_then(|e| e.years);
    if let (Some(buried), Some(died)) = (buried, p.died())
        && buried.high < died.low
    {
        let date = p.burial.as_ref().map_or("?", |e| e.date.as_str());
        add(Kind::BurialBeforeDeath, format!("{life}, bur. {date}"));
    }
}

fn parent_checks(child: &Person, parent: &Person, is_mother: bool, out: &mut Vec<Finding>) {
    let (Some(born), Some(parent_born)) = (child.born(), parent.born()) else {
        return;
    };
    let role = if is_mother { "mother" } else { "father" };
    let detail = format!(
        "{} (b. {}), {role} {} (b. {})",
        child.name,
        child.birth_date(),
        parent.name,
        parent.birth_date()
    );
    let mut add = |kind, detail: String| {
        out.push(Finding {
            kind,
            people: vec![child.xref.clone(), parent.xref.clone()],
            detail,
        });
    };
    let oldest = born.high - parent_born.low;
    let youngest = born.low - parent_born.high;
    if oldest < MIN_PARENT_AGE {
        add(Kind::ParentTooYoung, detail.clone());
    }
    if is_mother && youngest > MAX_MOTHER_AGE {
        add(Kind::MotherTooOld, detail.clone());
    }
    if !is_mother && youngest > MAX_FATHER_AGE {
        add(Kind::FatherTooOld, detail.clone());
    }
    if let Some(died) = parent.died() {
        let (grace, kind) = if is_mother {
            (0, Kind::BornAfterMotherDied)
        } else {
            (POSTHUMOUS_YEARS, Kind::BornAfterFatherDied)
        };
        if born.low > died.high + grace {
            add(kind, format!("{detail}; {role} d. {}", parent.death_date()));
        }
    }
}

/// Folds case, accents and Norwegian letters so "Strøm" and "Strom" collide.
fn name_key(name: &str) -> String {
    let lower = name
        .to_lowercase()
        .replace('ø', "o")
        .replace('æ', "ae")
        .replace('å', "a");
    let plain: String = lower
        .nfkd()
        .filter(|c| c.is_alphanumeric() || c.is_whitespace())
        .collect();
    plain.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn duplicates(tree: &Tree, out: &mut Vec<Finding>) {
    let mut groups: BTreeMap<(String, i32), Vec<&Person>> = BTreeMap::new();
    for p in tree.people.values() {
        if let Some(born) = p.born() {
            groups
                .entry((name_key(&p.name), born.mid()))
                .or_default()
                .push(p);
        }
    }
    for ((_, year), group) in groups {
        if group.len() > 1 {
            out.push(Finding {
                kind: Kind::PossibleDuplicate,
                people: group.iter().map(|p| p.xref.clone()).collect(),
                detail: format!("{}, b. ~{year}", group[0].name),
            });
        }
    }
}

pub fn run(tree: &Tree) -> Vec<Finding> {
    let mut out = Vec::new();
    for person in tree.people.values() {
        person_checks(person, &mut out);
        places::checks(person, &mut out);
        for parents in tree.parents_of(person) {
            if let Some(father) = parents.father {
                parent_checks(person, father, false, &mut out);
            }
            if let Some(mother) = parents.mother {
                parent_checks(person, mother, true, &mut out);
            }
        }
    }
    duplicates(tree, &mut out);
    out.sort();
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{gedcom, tree};
    use googletest::prelude::*;

    fn kinds(text: &str) -> Vec<Kind> {
        let records = gedcom::parse(text).unwrap();
        run(&tree::build(&records))
            .into_iter()
            .map(|f| f.kind)
            .collect()
    }

    #[gtest]
    fn old_mother_flagged_only_when_impossible_even_read_generously() {
        let family = |mother_birth: &str| {
            format!(
                "0 @M@ INDI\n1 NAME Old /Mother/\n1 BIRT\n2 DATE {mother_birth}\n1 FAMS @F@\n\
                 0 @C@ INDI\n1 NAME Per /Fjeld/\n1 BIRT\n2 DATE 21 JUN 1858\n1 FAMC @F@\n\
                 0 @F@ FAM\n1 WIFE @M@\n1 CHIL @C@\n"
            )
        };
        expect_that!(kinds(&family("ABT 1803")), is_empty());
        expect_that!(
            kinds(&family("ABT 1793")),
            elements_are![eq(&Kind::MotherTooOld)]
        );
    }

    #[gtest]
    fn death_before_birth_young_father_and_posthumous_child() {
        let text = "0 @A@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1900\n1 DEAT\n2 DATE 1890\n1 FAMS @F@\n\
                    0 @B@ INDI\n1 NAME B /X/\n1 BIRT\n2 DATE 1905\n1 FAMC @F@\n\
                    0 @F@ FAM\n1 HUSB @A@\n1 CHIL @B@\n";
        expect_that!(
            kinds(text),
            unordered_elements_are![
                eq(&Kind::DeathBeforeBirth),
                eq(&Kind::ParentTooYoung),
                eq(&Kind::BornAfterFatherDied)
            ]
        );
    }

    #[gtest]
    fn duplicates_match_across_norwegian_spelling() {
        let text = "0 @A@ INDI\n1 NAME Lars /Strøm/\n1 BIRT\n2 DATE 1729\n\
                    0 @B@ INDI\n1 NAME Lars /Strom/\n1 BIRT\n2 DATE 1729\n";
        expect_that!(kinds(text), elements_are![eq(&Kind::PossibleDuplicate)]);
    }
}
