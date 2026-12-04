//! Ahnentafel numbers: the root person is 1, a person n's father 2n and mother 2n + 1.
//!
//! Where lines cross (pedigree collapse) one ancestor has several numbers. Only the lowest few
//! are kept, which also bounds the work on medieval lines that cross many times.

use std::cmp::Reverse;
use std::collections::{BTreeMap, BinaryHeap};

use crate::tree::Tree;

/// How many numbers to keep for one person.
const KEEP: usize = 3;

/// Each ancestor of `root` (and `root` itself) with its lowest Ahnentafel numbers, ascending.
/// Follows each person's first parent family.
pub fn numbers(tree: &Tree, root: &str) -> BTreeMap<String, Vec<u128>> {
    let mut out: BTreeMap<String, Vec<u128>> = BTreeMap::new();
    let mut queue = BinaryHeap::new();
    queue.push(Reverse((1_u128, root.to_owned())));
    while let Some(Reverse((n, xref))) = queue.pop() {
        let Some(person) = tree.people.get(&xref) else {
            continue;
        };
        let seen = out.entry(xref).or_default();
        if seen.len() >= KEEP {
            continue;
        }
        seen.push(n);
        let Some(family) = person
            .parent_families
            .first()
            .and_then(|f| tree.families.get(f))
        else {
            continue;
        };
        let Some(father_n) = n.checked_mul(2) else {
            continue;
        };
        if let Some(f) = &family.husband {
            queue.push(Reverse((father_n, f.clone())));
        }
        if let Some(m) = &family.wife {
            queue.push(Reverse((father_n + 1, m.clone())));
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{gedcom, tree};
    use googletest::prelude::*;

    #[gtest]
    fn numbers_parents_and_shared_ancestors() {
        // I1's parents I2 and I3 are cousins through I6, so I6 has two numbers.
        let text = "0 @I1@ INDI\n1 FAMC @F1@\n0 @I2@ INDI\n1 FAMC @F2@\n0 @I3@ INDI\n1 FAMC @F3@\n\
                    0 @I4@ INDI\n1 FAMC @F4@\n0 @I5@ INDI\n1 FAMC @F5@\n0 @I6@ INDI\n\
                    0 @F1@ FAM\n1 HUSB @I2@\n1 WIFE @I3@\n1 CHIL @I1@\n\
                    0 @F2@ FAM\n1 HUSB @I4@\n1 CHIL @I2@\n0 @F3@ FAM\n1 HUSB @I5@\n1 CHIL @I3@\n\
                    0 @F4@ FAM\n1 HUSB @I6@\n1 CHIL @I4@\n0 @F5@ FAM\n1 HUSB @I6@\n1 CHIL @I5@\n";
        let tree = tree::build(&gedcom::parse(text).unwrap());
        let got = numbers(&tree, "@I1@");
        expect_that!(got["@I1@"], elements_are![eq(&1)]);
        expect_that!(got["@I2@"], elements_are![eq(&2)]);
        expect_that!(got["@I3@"], elements_are![eq(&3)]);
        expect_that!(got["@I6@"], elements_are![eq(&8), eq(&12)]);
    }
}
