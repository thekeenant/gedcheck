//! GEDCOM 7 value grammar (spec `grammar.abnf`): dates, times, ages, names, tags.

const GREGORIAN_MONTHS: &[&str] = &[
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];
const FRENCH_MONTHS: &[&str] = &[
    "VEND", "BRUM", "FRIM", "NIVO", "PLUV", "VENT", "GERM", "FLOR", "PRAI", "MESS", "THER", "FRUC",
    "COMP",
];
const HEBREW_MONTHS: &[&str] = &[
    "TSH", "CSH", "KSL", "TVT", "SHV", "ADR", "ADS", "NSN", "IYR", "SVN", "TMZ", "AAV", "ELL",
];

/// Characters GEDCOM 7 bans anywhere in a file: C0 controls other than tab (line breaks are
/// structure, not text), DEL, C1 controls and noncharacters (`banned` in grammar.abnf).
pub fn is_banned(c: char) -> bool {
    matches!(c, '\u{00}'..='\u{08}' | '\u{0B}'..='\u{0C}' | '\u{0E}'..='\u{1F}')
        || matches!(c, '\u{7F}'..='\u{9F}' | '\u{FFFE}' | '\u{FFFF}')
}

fn is_integer(s: &str) -> bool {
    !s.is_empty() && s.chars().all(|c| c.is_ascii_digit())
}

pub fn is_ext_tag(s: &str) -> bool {
    s.len() > 1
        && s.starts_with('_')
        && s[1..]
            .chars()
            .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_')
}

/// `date = [calendar D] [[day D] month D] year [D epoch]`, with months and epochs per calendar.
fn is_date(tokens: &[&str]) -> bool {
    let (calendar, rest) = match tokens.first() {
        Some(&c @ ("GREGORIAN" | "JULIAN" | "FRENCH_R" | "HEBREW")) => (c, &tokens[1..]),
        Some(c) if is_ext_tag(c) => return tokens.len() > 1, // extension calendars: not checked
        _ => ("GREGORIAN", tokens),
    };
    let (rest, epoch) = match rest.split_last() {
        Some((last, init)) if *last == "BCE" || is_ext_tag(last) => (init, Some(*last)),
        _ => (rest, None),
    };
    if epoch == Some("BCE") && !matches!(calendar, "GREGORIAN" | "JULIAN") {
        return false;
    }
    let months = match calendar {
        "FRENCH_R" => FRENCH_MONTHS,
        "HEBREW" => HEBREW_MONTHS,
        _ => GREGORIAN_MONTHS,
    };
    let month_ok = |m: &str| months.contains(&m) || is_ext_tag(m);
    match rest {
        [year] => is_integer(year),
        [month, year] => month_ok(month) && is_integer(year),
        [day, month, year] => is_integer(day) && month_ok(month) && is_integer(year),
        _ => false,
    }
}

fn split_at_word<'a>(tokens: &'a [&'a str], word: &str) -> Option<(&'a [&'a str], &'a [&'a str])> {
    let i = tokens.iter().position(|t| *t == word)?;
    Some((&tokens[..i], &tokens[i + 1..]))
}

fn tokens(s: &str) -> Option<Vec<&str>> {
    let tokens: Vec<&str> = s.split(' ').collect();
    // Exactly one space between tokens, none at the ends.
    tokens.iter().all(|t| !t.is_empty()).then_some(tokens)
}

/// `DatePeriod = [ "TO" D date ] / "FROM" D date [ D "TO" D date ]`, possibly empty.
pub fn is_date_period(s: &str) -> bool {
    if s.is_empty() {
        return true;
    }
    let Some(t) = tokens(s) else { return false };
    match t.split_first() {
        Some((&"TO", rest)) => is_date(rest),
        Some((&"FROM", rest)) => match split_at_word(rest, "TO") {
            Some((from, to)) => is_date(from) && is_date(to),
            None => is_date(rest),
        },
        _ => false,
    }
}

/// `DateValue = [ date / DatePeriod / dateRange / dateApprox ]`, possibly empty.
pub fn is_date_value(s: &str) -> bool {
    if s.is_empty() || is_date_period(s) {
        return true;
    }
    let Some(t) = tokens(s) else { return false };
    match t.split_first() {
        Some((&"BET", rest)) => {
            split_at_word(rest, "AND").is_some_and(|(a, b)| is_date(a) && is_date(b))
        }
        Some((&("AFT" | "BEF" | "ABT" | "CAL" | "EST"), rest)) => is_date(rest),
        _ => is_date(&t),
    }
}

/// `DateExact = day D month D year`, Gregorian.
pub fn is_date_exact(s: &str) -> bool {
    match tokens(s).as_deref() {
        Some([day, month, year]) => {
            is_integer(day) && GREGORIAN_MONTHS.contains(month) && is_integer(year)
        }
        _ => false,
    }
}

/// `Time = hour ":" minute [":" second ["." fraction]] ["Z"]`.
pub fn is_time(s: &str) -> bool {
    let s = s.strip_suffix('Z').unwrap_or(s);
    let mut parts = s.split(':');
    let hour = parts
        .next()
        .and_then(|h| h.parse::<u8>().ok().filter(|h| *h < 24));
    let minute = parts
        .next()
        .filter(|m| m.len() == 2)
        .and_then(|m| m.parse::<u8>().ok());
    let second_ok = parts.next().is_none_or(|sec| {
        let (whole, fraction) = sec.split_once('.').unwrap_or((sec, "0"));
        whole.len() == 2 && whole.parse::<u8>().is_ok_and(|v| v < 60) && is_integer(fraction)
    });
    hour.is_some() && minute.is_some_and(|m| m < 60) && second_ok && parts.next().is_none()
}

/// `Age = [[ageBound D] ageDuration]`: for example `< 35y 2m`.
pub fn is_age(s: &str) -> bool {
    if s.is_empty() {
        return true;
    }
    let s = s
        .strip_prefix("< ")
        .or_else(|| s.strip_prefix("> "))
        .unwrap_or(s);
    let Some(parts) = tokens(s) else { return false };
    let mut last_unit = 0;
    parts.iter().all(|p| {
        let (num, unit) = p.split_at(p.len() - 1);
        let order = match unit {
            "y" => 1,
            "m" => 2,
            "w" => 3,
            "d" => 4,
            _ => 0,
        };
        let ok = order > last_unit && is_integer(num);
        last_unit = order;
        ok
    })
}

/// `PersonalName`: no tabs, and at most one surname between a single pair of slashes.
pub fn is_personal_name(s: &str) -> bool {
    !s.contains('\t') && matches!(s.matches('/').count(), 0 | 2)
}

/// `MediaType = type "/" subtype parameters`, loosely.
pub fn is_media_type(s: &str) -> bool {
    s.split_once('/')
        .is_some_and(|(t, sub)| !t.is_empty() && !sub.is_empty() && !s.contains(' '))
}

/// `TagDef = extTag D URI-reference`.
pub fn is_tag_def(s: &str) -> bool {
    s.split_once(' ')
        .is_some_and(|(tag, uri)| is_ext_tag(tag) && !uri.is_empty() && !uri.contains(' '))
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn date_values() {
        for ok in [
            "",
            "1830",
            "APR 1830",
            "9 MAR 1830",
            "ABT 1688",
            "BET 1390 AND 1400",
            "BEF 16 SEP 1746",
            "FROM 1647 TO 1686",
            "TO 1686",
            "JULIAN 1 JAN 1700",
            "44 BCE",
            "HEBREW 1 TSH 5780",
        ] {
            expect_that!(is_date_value(ok), eq(true), "{ok}");
        }
        for bad in [
            "abt 1688",
            "18 Apr 1830",
            "1830?",
            "BET 1390",
            "(unknown)",
            "ABT  1688",
            "HEBREW 1 JAN 5780",
            "FRENCH_R 1 VEND 2 BCE",
        ] {
            expect_that!(is_date_value(bad), eq(false), "{bad}");
        }
    }

    #[gtest]
    fn exact_dates_times_ages_names() {
        expect_that!(is_date_exact("2 FEB 2023"), eq(true));
        expect_that!(is_date_exact("NOV 2026"), eq(false));
        expect_that!(is_time("09:40:15"), eq(true));
        expect_that!(is_time("9:40"), eq(true));
        expect_that!(is_time("24:00"), eq(false));
        expect_that!(is_age("81y"), eq(true));
        expect_that!(is_age("> 35y 2m"), eq(true));
        expect_that!(is_age("2m 35y"), eq(false));
        expect_that!(is_personal_name("Hans Olsen /Fjeld/"), eq(true));
        expect_that!(is_personal_name("Ola Example"), eq(true));
        expect_that!(is_personal_name("A /B/ /C/"), eq(false));
        expect_that!(
            is_tag_def(
                "_CONF https://github.com/thekeenant/gedcheck/blob/main/docs/GEDCOM.md#conf"
            ),
            eq(true)
        );
    }
}
