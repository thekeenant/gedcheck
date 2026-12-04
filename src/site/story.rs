//! The `## Story` section of a research file, written for the website.
//!
//! Research files talk about Geni and other leads, so only this section is published. It is
//! plain paragraphs with `*emphasis*`, `[text](url)` links and source references written
//! `[@SR296@]`; a reference to a source that cannot prove anything stops the build.

use std::collections::BTreeMap;

use super::refs::{NotEvidence, Refs};
use super::view::story::{Block, Inline};

/// Person id (`@I...@`) to story text, from research files that name the person's Geni id on a
/// `Geni: <id>` line and have a `## Story` section.
///
/// A file headed `# Blurbs` holds short hand-written blurbs instead, one per `## @XREF@ Name`
/// section; a blurb is used only for a person with no story.
pub fn collect<'a>(files: impl Iterator<Item = (&'a str, &'a str)>) -> BTreeMap<String, String> {
    let mut out = BTreeMap::new();
    let mut blurbs = BTreeMap::new();
    for (_, text) in files {
        // Households' stories are keyed by family id, in the same `## @ID@ Name` form.
        if text.starts_with("# Blurbs") || text.starts_with("# Households") {
            blurbs.extend(blurb_sections(text));
            continue;
        }
        let Some(id) = text.lines().find_map(|l| {
            l.strip_prefix("Geni: ")
                .and_then(|rest| rest.split_whitespace().next())
        }) else {
            continue;
        };
        let mut story = String::new();
        let mut inside = false;
        for line in text.lines() {
            if line.starts_with("## ") {
                inside = line.trim() == "## Story";
                continue;
            }
            if inside {
                story.push_str(line);
                story.push('\n');
            }
        }
        if !story.trim().is_empty() {
            out.insert(format!("@I{id}@"), story.trim().to_owned());
        }
    }
    for (xref, blurb) in blurbs {
        out.entry(xref).or_insert(blurb);
    }
    out
}

/// `## @XREF@ Name` sections of the blurbs file, as person id to text.
pub fn blurb_sections(text: &str) -> Vec<(String, String)> {
    let mut out: Vec<(String, String)> = Vec::new();
    for line in text.lines() {
        if let Some(head) = line.strip_prefix("## ") {
            let xref = head.split_whitespace().next().unwrap_or_default();
            if xref.starts_with('@') && xref.ends_with('@') {
                out.push((xref.to_owned(), String::new()));
            }
            continue;
        }
        if line.starts_with("# ") {
            continue;
        }
        if let Some((_, body)) = out.last_mut() {
            body.push_str(line);
            body.push('\n');
        }
    }
    out.into_iter()
        .map(|(x, b)| (x, b.trim().to_owned()))
        .filter(|(_, b)| !b.is_empty())
        .collect()
}

/// The story as blocks, numbering its references in `refs`.
pub fn blocks(story: &str, refs: &mut Refs<'_>) -> Result<Vec<Block>, String> {
    let mut out = Vec::new();
    for para in story.split("\n\n").map(str::trim).filter(|p| !p.is_empty()) {
        // A paragraph of "- " lines is a list; runs of them, even with blank lines between, are one list.
        if para.starts_with("- ") {
            let mut items = Vec::new();
            for item in para.split("\n- ") {
                let item = item.trim_start_matches("- ").replace('\n', " ");
                items.push(inline(item.trim(), refs)?);
            }
            match out.last_mut() {
                Some(Block::List { items: open }) => open.extend(items),
                _ => out.push(Block::List { items }),
            }
            continue;
        }
        out.push(Block::Paragraph {
            inlines: inline(&para.replace('\n', " "), refs)?,
        });
    }
    Ok(out)
}

/// A person's open questions: each `### Question` as a heading, with what is known and
/// the records that may answer it as story blocks, cited like the story.
pub fn open_blocks(text: &str, refs: &mut Refs<'_>) -> Result<Vec<Block>, String> {
    let mut out = Vec::new();
    let mut part = String::new();
    for line in text.lines() {
        if let Some(q) = line.strip_prefix("### ") {
            out.extend(blocks(&part, refs)?);
            part.clear();
            out.push(Block::Heading {
                text: q.trim().to_owned(),
            });
        } else {
            part.push_str(line);
            part.push('\n');
        }
    }
    out.extend(blocks(&part, refs)?);
    Ok(out)
}

/// Adds text to the runs, joined to a text run just before it.
fn push_text(runs: &mut Vec<Inline>, text: &str) {
    if text.is_empty() {
        return;
    }
    if let Some(Inline::Text { text: last }) = runs.last_mut() {
        last.push_str(text);
    } else {
        runs.push(Inline::Text {
            text: text.to_owned(),
        });
    }
}

/// One paragraph's runs: `*emphasis*`, `[label](url)` links and `[@SR1@]` references. An
/// emphasis left open runs to the end of the paragraph.
fn inline(text: &str, refs: &mut Refs<'_>) -> Result<Vec<Inline>, String> {
    let mut outer: Vec<Inline> = Vec::new();
    // The runs inside an open emphasis.
    let mut inner: Option<Vec<Inline>> = None;
    let mut rest = text;
    while let Some(i) = rest.find(['[', '*']) {
        let runs = inner.as_mut().unwrap_or(&mut outer);
        push_text(runs, &rest[..i]);
        rest = &rest[i..];
        if let Some(after) = rest.strip_prefix('*') {
            match inner.take() {
                Some(children) => outer.push(Inline::Emphasis { children }),
                None => inner = Some(Vec::new()),
            }
            rest = after;
        } else if let Some((source, after)) =
            rest.strip_prefix("[@").and_then(|r| r.split_once("@]"))
        {
            let source = format!("@{source}@");
            match refs.kind(&source) {
                Ok(()) => runs.push(Inline::Cite {
                    number: refs.cite_source(&source),
                }),
                Err(NotEvidence::Missing) => return Err(format!("{source} does not exist")),
                Err(NotEvidence::Kind(kind)) => {
                    return Err(format!(
                        "{source} is {kind}, which cannot be cited as proof"
                    ));
                }
            }
            rest = after;
        } else if let Some((label, after)) = rest[1..].split_once("](")
            && let Some((url, after)) = after.split_once(')')
        {
            runs.push(Inline::Link {
                label: label.to_owned(),
                href: url.to_owned(),
            });
            rest = after;
        } else {
            push_text(runs, "[");
            rest = &rest[1..];
        }
    }
    match inner {
        Some(mut children) => {
            push_text(&mut children, rest);
            outer.push(Inline::Emphasis { children });
        }
        None => push_text(&mut outer, rest),
    }
    Ok(outer)
}

/// Words that end in a full stop without ending a sentence.
const ABBREVIATIONS: &[&str] = &[
    "St", "Mr", "Mrs", "Dr", "Rev", "Capt", "Col", "Co", "Jr", "Sr", "No", "Twp", "Ave", "Prof",
    "Lt", "Sgt", "Gen", "Maj", "Pvt", "Bros", "vol", "p", "pp", "ca", "c", "Mt", "Ft", "U.S",
    "Brig", "Wis", "Minn", "Ill", "Vt", "Mass", "Conn", "Ia", "Dak", "Wm", "Thos", "Chas", "Geo",
    "Jas",
];

/// The sentences of a story that carry no citation of their own (every factual sentence
/// carries its own). Very short fragments are left alone.
pub fn uncited(story: &str) -> Vec<String> {
    let mut out = Vec::new();
    for para in story.split("\n\n") {
        let text = para.replace('\n', " ");
        let mut start = 0;
        let bytes: Vec<(usize, char)> = text.char_indices().collect();
        // A quotation of several sentences counts as one: no sentence ends inside quotes.
        let mut quoted = false;
        for (k, &(_, ch)) in bytes.iter().enumerate() {
            let was_quoted = quoted;
            match ch {
                '"' => quoted = !quoted,
                '“' => quoted = true,
                '”' => quoted = false,
                _ => {}
            }
            // A stop ends a sentence outside quotes; inside, only when the quote closes after it.
            let closes_after_stop =
                was_quoted && !quoted && k > 0 && matches!(bytes[k - 1].1, '.' | '!' | '?');
            let k = if closes_after_stop {
                k - 1
            } else if quoted || !matches!(ch, '.' | '!' | '?') {
                continue;
            } else {
                k
            };
            let i = bytes[k].0;
            // A sentence ends at the stop, after any closing quote or citation, before a space and
            // a capital.
            let mut j = k + 1;
            while j < bytes.len() && matches!(bytes[j].1, '"' | '”' | ')' | '\'') {
                j += 1;
            }
            if j + 1 >= bytes.len() || bytes[j].1 != ' ' {
                if j >= bytes.len() {
                    break;
                }
                continue;
            }
            let next = bytes[j + 1].1;
            if !(next.is_uppercase() || next == '"' || next == '“') {
                continue;
            }
            let word = text[start..i]
                .rsplit(|c: char| c.is_whitespace() || c == '(')
                .next()
                .unwrap_or("")
                .trim_start_matches(['"', '“', '\'']);
            if ABBREVIATIONS.contains(&word)
                || (word.chars().count() == 1 && word.chars().all(char::is_uppercase))
            {
                continue;
            }
            let end = bytes[j].0;
            push_if_uncited(&mut out, &text[start..end]);
            start = end + 1;
        }
        push_if_uncited(&mut out, &text[start..]);
    }
    out
}

fn push_if_uncited(out: &mut Vec<String>, sentence: &str) {
    let s = sentence.trim();
    if s.chars().count() > 25 && !s.contains("[@") {
        out.push(s.to_owned());
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gedcom::{self, Node};
    use googletest::prelude::*;

    fn text(t: &str) -> Inline {
        Inline::Text { text: t.to_owned() }
    }
    use std::collections::BTreeMap;

    #[gtest]
    fn a_blurb_fills_in_where_there_is_no_story() {
        // A short hand-written blurb for everyone with a record.
        let story = "# #6 Hans\n\nGeni: 600\n\n## Story\nHe left.\n";
        let blurbs = "# Blurbs\n\nIntro.\n\n## @I600@ Hans\nShort.\n\n## @IR7@ Anna\nAnna, his sister [@SR1@].\n\nMore.\n";
        let stories = collect([("blurbs.md", blurbs), ("06.md", story)].into_iter());
        expect_that!(
            stories.get("@I600@").map(String::as_str),
            some(eq("He left."))
        );
        expect_that!(
            stories.get("@IR7@").map(String::as_str),
            some(eq("Anna, his sister [@SR1@].\n\nMore."))
        );
        expect_that!(stories.len(), eq(2));
    }

    #[gtest]
    fn takes_only_the_story_section() {
        let file = "# #6 Hans\n\nGeni: 600 · x\n\n## Records\nGeni says.\n\n## Story\nHe left.\n\nIn 1855.\n\n## Still to search\nx\n";
        let stories = collect([("06.md", file)].into_iter());
        expect_that!(
            stories.get("@I600@").map(String::as_str),
            some(eq("He left.\n\nIn 1855."))
        );
    }

    #[gtest]
    fn renders_references_and_refuses_compiled_ones() {
        let records = gedcom::parse(
            "0 @SR1@ SOUR\n1 TITL Register\n1 _KIND index\n0 @SR2@ SOUR\n1 TITL Tree\n1 _KIND compiled\n",
        )
        .unwrap();
        let sources: BTreeMap<&str, &Node> = records
            .iter()
            .map(|r| (r.xref.as_deref().unwrap(), r))
            .collect();
        let mut refs = Refs::new(&sources);
        let parsed = blocks(
            "He sailed in *1855* [@SR1@], see [the farm](https://x.no/a).",
            &mut refs,
        );
        expect_that!(
            parsed,
            ok(eq(&vec![Block::Paragraph {
                inlines: vec![
                    text("He sailed in "),
                    Inline::Emphasis {
                        children: vec![text("1855")],
                    },
                    text(" "),
                    Inline::Cite { number: 1 },
                    text(", see "),
                    Inline::Link {
                        label: "the farm".to_owned(),
                        href: "https://x.no/a".to_owned(),
                    },
                    text("."),
                ],
            }]))
        );
        expect_that!(
            blocks("A tree [@SR2@].", &mut refs),
            err(contains_substring("compiled"))
        );
        expect_that!(
            blocks("Gone [@SR9@].", &mut refs),
            err(contains_substring("does not exist"))
        );
    }

    #[test]
    fn finds_sentences_without_their_own_citation() {
        let story = "He was born at Valle in 1830 [@SR1@]. He came to St. Ansgar with Mrs. Lee in 1855. \
                     His son, T. A. Fjeld, farmed there [@SR2@].\n\nHe died in 1898, at home on the farm.";
        assert_eq!(
            uncited(story),
            vec![
                "He came to St. Ansgar with Mrs. Lee in 1855.".to_owned(),
                "He died in 1898, at home on the farm.".to_owned()
            ]
        );
    }

    #[test]
    fn abbreviations_and_quoted_initials_do_not_end_a_sentence() {
        let story = "He was a private in the 3rd Regiment under Brig. Gen. Example [@SR1@]. \
                     He left Hamburg on the Teutonia in March 1865, aged 32, as \"J. Example\" [@SR2@]. \
                     The town records show that the same Peter married \"Mrs. Ann Example\" [@SR3@].";
        assert_eq!(uncited(story), Vec::<String>::new());
    }

    #[test]
    fn a_quotation_of_several_sentences_is_one_sentence() {
        let story = "From camp he wrote home: \"Dear Sister, I am settled in at last. \
                     The weather is fair and the work is hard. Is the garden planted yet?\" [@SR1@] \
                     He wrote to “his sister Ann. The post is slow.” [@SR2@]";
        assert_eq!(uncited(story), Vec::<String>::new());
    }

    #[test]
    fn a_quotation_that_ends_a_sentence_still_ends_it() {
        let story = "His letter said: \"I am well, and the food is good.\" \
                     He came home to the farm in May 1922 [@SR2@].";
        assert_eq!(
            uncited(story),
            vec!["His letter said: \"I am well, and the food is good.\"".to_owned()]
        );
    }

    #[gtest]
    fn dash_lines_become_one_list() {
        let sources = BTreeMap::new();
        let mut refs = Refs::new(&sources);
        let parsed = blocks(
            "Records that would settle it:\n\n- One.\n\n- Two.\n- Three.\n\nAfter.",
            &mut refs,
        )
        .unwrap();
        expect_that!(
            parsed,
            eq(&vec![
                Block::Paragraph {
                    inlines: vec![text("Records that would settle it:")],
                },
                Block::List {
                    items: vec![vec![text("One.")], vec![text("Two.")], vec![text("Three.")]],
                },
                Block::Paragraph {
                    inlines: vec![text("After.")],
                },
            ])
        );
    }

    #[gtest]
    fn emphasis_holds_links_and_marks_and_an_open_one_runs_to_the_end() {
        let records =
            gedcom::parse("0 @SR1@ SOUR\n1 TITL Parish register\n1 _KIND original\n").unwrap();
        let sources: BTreeMap<&str, &Node> = records
            .iter()
            .map(|r| (r.xref.as_deref().unwrap(), r))
            .collect();
        let mut refs = Refs::new(&sources);
        let blocks = blocks(
            "She farmed *at [Fjeld](https://x.no/f) [@SR1@]* until 1890 *[or later",
            &mut refs,
        )
        .unwrap();
        expect_that!(
            blocks,
            elements_are![eq(&Block::Paragraph {
                inlines: vec![
                    text("She farmed "),
                    Inline::Emphasis {
                        children: vec![
                            text("at "),
                            Inline::Link {
                                label: "Fjeld".to_owned(),
                                href: "https://x.no/f".to_owned(),
                            },
                            text(" "),
                            Inline::Cite { number: 1 },
                        ],
                    },
                    text(" until 1890 "),
                    Inline::Emphasis {
                        children: vec![text("[or later")],
                    },
                ],
            })]
        );
    }

    #[gtest]
    fn open_questions_put_a_heading_before_each_question() {
        let sources = BTreeMap::new();
        let mut refs = Refs::new(&sources);
        let blocks = open_blocks("### Where was he born?\nNo record says.\n", &mut refs).unwrap();
        expect_that!(
            blocks,
            eq(&vec![
                Block::Heading {
                    text: "Where was he born?".to_owned(),
                },
                Block::Paragraph {
                    inlines: vec![text("No record says.")],
                },
            ])
        );
    }
}
