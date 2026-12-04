//! GEDCOM date phrases as a range of years.
//!
//! The checks need years, not days, and partial dates (ABT 1688, BEF 1746,
//! BET 1760 AND 1764) are common in this tree, so a range is the honest shape.

/// How far "about" stretches. Wide on purpose: a check should flag only the clearly impossible.
const ABOUT: i32 = 5;
/// How far an open bound (BEF, AFT) stretches.
const OPEN: i32 = 100;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct YearRange {
    pub low: i32,
    pub high: i32,
}

impl YearRange {
    pub fn mid(self) -> i32 {
        i32::midpoint(self.low, self.high)
    }
}

fn years(text: &str) -> Vec<i32> {
    text.split(|c: char| !c.is_ascii_digit())
        .filter(|w| (3..=4).contains(&w.len()))
        .filter_map(|w| w.parse().ok())
        .collect()
}

/// The years a GEDCOM date could mean, or None when it holds no year.
pub fn year_range(phrase: &str) -> Option<YearRange> {
    let text = phrase.trim().to_ascii_uppercase();
    if text.starts_with('(') {
        return None;
    }
    let found = years(&text);
    let &first = found.first()?;
    let range = |low, high| Some(YearRange { low, high });
    let starts = |prefixes: &[&str]| prefixes.iter().any(|p| text.starts_with(p));
    if starts(&["BET", "FROM"]) && found.len() >= 2 {
        let low = *found.iter().min()?;
        let high = *found.iter().max()?;
        return range(low, high);
    }
    if starts(&["ABT", "EST", "CAL", "C.", "CA"]) {
        return range(first - ABOUT, first + ABOUT);
    }
    if starts(&["BEF", "TO"]) {
        return range(first - OPEN, first);
    }
    if starts(&["AFT"]) {
        return range(first, first + OPEN);
    }
    range(first, first)
}

const MONTHS: &[(&str, &str)] = &[
    ("JAN", "January"),
    ("FEB", "February"),
    ("MAR", "March"),
    ("APR", "April"),
    ("MAY", "May"),
    ("JUN", "June"),
    ("JUL", "July"),
    ("AUG", "August"),
    ("SEP", "September"),
    ("OCT", "October"),
    ("NOV", "November"),
    ("DEC", "December"),
];

/// A GEDCOM date in words for a reader: "BEF 27 OCT 1810" becomes "before 27 October 1810".
/// A date that is not in GEDCOM form is returned as written.
pub fn display(date: &str) -> String {
    let words: Vec<String> = date
        .split_whitespace()
        .map(|w| match w {
            "ABT" | "EST" | "CAL" => "about".to_owned(),
            "BEF" => "before".to_owned(),
            "AFT" => "after".to_owned(),
            "BET" => "between".to_owned(),
            "AND" => "and".to_owned(),
            "FROM" => "from".to_owned(),
            "TO" => "to".to_owned(),
            "JULIAN" | "GREGORIAN" => String::new(),
            other => MONTHS
                .iter()
                .find(|(short, _)| *short == other)
                .map_or_else(|| other.to_owned(), |(_, long)| (*long).to_owned()),
        })
        .filter(|w| !w.is_empty())
        .collect();
    words.join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn reads_common_forms() {
        let cases = [
            ("9 MAR 1830", Some((1830, 1830))),
            ("ABT 1688", Some((1683, 1693))),
            ("BET 1760 AND 1764", Some((1760, 1764))),
            ("BEF 1746", Some((1646, 1746))),
            ("AFT 1801", Some((1801, 1901))),
            ("(unknown)", None),
            ("", None),
        ];
        for (phrase, want) in cases {
            let got = year_range(phrase).map(|r| (r.low, r.high));
            expect_that!(got, eq(want), "{phrase}");
        }
    }

    #[gtest]
    fn displays_dates_in_words() {
        expect_that!(display("9 MAR 1830"), eq("9 March 1830"));
        expect_that!(display("BEF 27 OCT 1810"), eq("before 27 October 1810"));
        expect_that!(display("ABT 1873"), eq("about 1873"));
        expect_that!(display("BET 1760 AND 1764"), eq("between 1760 and 1764"));
        expect_that!(display("JULIAN 14 NOV 1653"), eq("14 November 1653"));
    }
}
