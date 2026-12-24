use std::collections::BTreeMap;

use super::*;
use crate::{gedcom, tree};
use googletest::prelude::*;

const TREE: &str = "\
0 HEAD
0 @I1@ INDI
1 NAME Ola /Example/
1 BIRT
2 DATE 29 APR 1990
1 FAMC @F1@
0 @I2@ INDI
1 NAME Hans Olsen /Fjeld/
1 BIRT
2 DATE 9 MAR 1830
2 PLAC Valle
2 SOUR @SR1@
3 DATA
4 TEXT Age 25.
3 QUAY 2
1 DEAT
2 DATE 22 NOV 1898
2 SOUR @SR2@
1 EMIG
2 DATE 1855
1 FAMC @F2@
2 _CONF supported
3 _ROLE FATH
1 FAMS @F1@
0 @I3@ INDI
1 NAME Lars /Fjeild/
1 BIRT
2 DATE 1794
1 DEAT
2 DATE BEF 11 FEB 1810
1 BURI Y
1 FAMS @F2@
1 FAMS @F3@
0 @I4@ INDI
1 NAME Anna /Fjeld/
1 BIRT
2 DATE 2000
1 FAMC @F1@
0 @I5@ INDI
1 NAME Carl /Fjeild/
1 BIRT
2 DATE 2001
2 PLAC Valle
1 FAMC @F3@
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
1 CHIL @I4@
0 @F2@ FAM
1 HUSB @I3@
1 CHIL @I2@
0 @F3@ FAM
1 HUSB @I3@
1 CHIL @I5@
0 @SR1@ SOUR
1 TITL Emigration register, 1855
1 _KIND index
0 @SR2@ SOUR
1 TITL Find a Grave
1 _KIND compiled
0 TRLR
";

const HEADER: &str = include_str!("../../template/partials/header.html");

fn info() -> view::SiteInfo {
    view::SiteInfo {
        title: "Example Family History".to_owned(),
        url: "https://example.org/".to_owned(),
        header: HEADER.to_owned(),
        footer: "<footer></footer>\n".to_owned(),
    }
}

fn export_of(text: &str, stories: &BTreeMap<String, String>) -> Result<view::SiteData, String> {
    export_with(text, stories, None)
}

fn export_with(
    text: &str,
    stories: &BTreeMap<String, String>,
    searches: Option<&str>,
) -> Result<view::SiteData, String> {
    let records = gedcom::parse(text).map_err(|e| format!("{e:?}"))?;
    let open = BTreeMap::new();
    let tree = tree::build(&records);
    let scans = super::scans::Scans::default();
    let opts = Options {
        year: 2026,
        root: "@I1@",
        header: HEADER,
        stories,
        open: &open,
        region_pages: &[],
        home: None,
        scans: &scans,
        pages: &[],
        finds: None,
        searches,
        geo: &[],
        land: None,
        history: None,
        photos: &BTreeMap::new(),
    };
    export(&records, &tree, &opts, info())
}

/// The exported data as the JSON the Astro site reads.
fn json<T: serde::Serialize>(value: &T) -> String {
    serde_json::to_string(value).unwrap()
}

#[gtest]
fn exports_pages_for_the_dead_only_with_labels_numbers_and_flags() {
    let mut stories = BTreeMap::new();
    stories.insert(
        "@I2@".to_owned(),
        "He left Valle in 1855 [@SR1@].".to_owned(),
    );
    let data = export_of(TREE, &stories).unwrap();
    let ids = |v: Vec<&str>| v.into_iter().map(str::to_owned).collect::<Vec<_>>();
    expect_that!(
        data.people.iter().map(|p| p.id.clone()).collect::<Vec<_>>(),
        eq(&ids(vec!["I2", "I3"]))
    );
    // The root and their living sister get name-only pages.
    expect_that!(
        data.living.iter().map(|p| p.id.clone()).collect::<Vec<_>>(),
        eq(&ids(vec!["I1", "I4"]))
    );
    // Nothing the site is built from dates a living person or links one outside the family.
    let all = json(&data);
    for hidden in ["I5.html", "2001", "April 1990", "APR", "29 Apr"] {
        expect_that!(all, not(contains_substring(hidden)), "{hidden}");
    }
    let hans = json(&data.people[0]);
    for expected in [
        "\"value\":\"9 March 1830, Valle\"",
        "\"ancestorNumbers\":\"2\"",
        // The story's reference and the birth citation are one entry.
        "{\"kind\":\"cite\",\"number\":1}",
        "\"what\":\"Born\",\"date\":\"9 March 1830\",\"place\":\"Valle\",\"cites\":{\"kind\":\"refs\",\"numbers\":[1]}",
        // The compiled source does not count: the death is flagged.
        "\"what\":\"Died\",\"date\":\"22 November 1898\",\"place\":\"\",\"cites\":{\"kind\":\"needed\"}",
        "\"file\":\"I3.html\",\"name\":\"Lars Fjeild\",\"years\":\"1794–bef. 1810\",\"picture\":null},\"label\":\"supported\"",
        // The person the site is compiled for shows with only a birth year.
        "{\"kind\":\"family\",\"file\":\"I1.html\",\"name\":\"Ola Example\",\"detail\":\"living\"}",
        "{\"kind\":\"family\",\"file\":\"I4.html\",\"name\":\"Anna Fjeld\",\"detail\":\"living\"}",
        "\"title\":\"Emigration register, 1855\",\"sourcePage\":\"source-SR1.html\"",
        "\"recordText\":\"Age 25.\"",
    ] {
        expect_that!(
            hans,
            contains_substring(expected),
            "{expected}\n---\n{hans}"
        );
    }
    expect_that!(data.people[0].references.len(), eq(1));
    expect_that!(hans, not(contains_substring("Find a Grave")));
    let lars = json(&data.people[1]);
    for expected in [
        "{\"kind\":\"undated\",\"what\":\"Buried\"",
        "\"date\":\"before 11 February 1810\"",
        "\"ancestorNumbers\":\"4\"",
        "\"file\":\"I2.html\",\"name\":\"Hans Olsen Fjeld\",\"years\":\"1830–1898\",\"unlinked\":false},\"label\":\"supported\"",
        // A living person outside the immediate family: named, never linked or dated.
        "{\"kind\":\"living\",\"name\":\"Carl Fjeild\",\"detail\":\"living\"}",
    ] {
        expect_that!(
            lars,
            contains_substring(expected),
            "{expected}\n---\n{lars}"
        );
    }
    let source = json(&data.sources);
    expect_that!(
        source,
        all![
            contains_substring("\"title\":\"Emigration register, 1855\""),
            contains_substring("\"file\":\"I2.html\",\"name\":\"Hans Olsen Fjeld\""),
            contains_substring("Age 25.")
        ]
    );
    // The data the tree, fan and relationship finder read: living people by name and links.
    let people = json(&data.people_data);
    expect_that!(
        people,
        all![
            contains_substring(
                "{\"id\":\"I4\",\"n\":\"Anna Fjeld\",\"lv\":1,\"pg\":1,\"f\":[\"I2\",\"open\"]}"
            ),
            contains_substring(
                "{\"id\":\"I1\",\"n\":\"Ola Example\",\"lv\":1,\"pg\":1,\"f\":[\"I2\",\"open\"]}"
            ),
            contains_substring("\"f\":[\"I3\",\"supported\"]")
        ]
    );
    let search = json(&data.search);
    expect_that!(
        search,
        all![
            contains_substring(
                "{\"k\":\"p\",\"n\":\"Ola Example\",\"s\":\"living\",\"u\":\"people/I1.html\"}"
            ),
            contains_substring(
                "{\"k\":\"p\",\"n\":\"Anna Fjeld\",\"s\":\"living\",\"u\":\"people/I4.html\"}"
            )
        ]
    );
}

#[gtest]
fn refuses_a_story_citing_a_compiled_source() {
    let mut stories = BTreeMap::new();
    stories.insert("@I2@".to_owned(), "Buried at Pinecrest [@SR2@].".to_owned());
    expect_that!(
        export_of(TREE, &stories).err(),
        some(contains_substring("@I2@: @SR2@ is compiled"))
    );
}

#[gtest]
fn immediate_family_gets_a_name_and_links_only_page() {
    // The root, their parents and their brothers and sisters, while
    // living, get a page with name and parent/child links only. Other living people get none.
    let data = export_of(TREE, &BTreeMap::new()).unwrap();
    let anna = json(&data.living[1]);
    expect_that!(
        anna,
        all![
            contains_substring("\"name\":\"Anna Fjeld\""),
            contains_substring("\"file\":\"I2.html\""),
            contains_substring("\"file\":\"I1.html\""),
            not(contains_substring("2000"))
        ]
    );
    let root = json(&data.living[0]);
    expect_that!(
        root,
        all![
            contains_substring("\"detail\":\"living\""),
            not(contains_substring("April")),
            contains_substring("\"file\":\"I4.html\"")
        ]
    );
}

#[gtest]
fn a_couple_gets_a_household_page_that_tells_each_event_once() {
    // One page per couple, the household's events in date order,
    // linked from each person's page; the family's own story above the facts.
    let text = TREE
        .replace(
            "0 @F2@ FAM\n1 HUSB @I3@\n",
            "0 @F2@ FAM\n1 HUSB @I3@\n1 WIFE @I6@\n1 MARR\n2 DATE 1823\n2 PLAC Valle\n2 SOUR @SR1@\n",
        )
        .replace(
            "0 @F3@ FAM",
            "0 @I6@ INDI\n1 NAME Marte /Pedersdatter/\n1 BIRT\n2 DATE 1798\n1 DEAT\n2 DATE 1860\n1 FAMS @F2@\n0 @F3@ FAM",
        );
    let mut stories = BTreeMap::new();
    stories.insert(
        "@F2@".to_owned(),
        "They farmed at Fjeld [@SR1@].\n\n### Valle\nThey married at Valle [@SR1@].".to_owned(),
    );
    let data = export_of(&text, &stories).unwrap();
    // No household page for a couple with a living partner, or for one parent alone.
    expect_that!(
        data.households
            .iter()
            .map(|h| h.file.clone())
            .collect::<Vec<_>>(),
        elements_are![eq("family-F2.html")]
    );
    let home = &data.households[0];
    expect_that!(home.title, eq("Lars Fjeild and Marte Pedersdatter"));
    let page = json(home);
    expect_that!(
        page,
        all![
            contains_substring("They farmed at Fjeld"),
            contains_substring("Married"),
            contains_substring("\"file\":\"I2.html\",\"name\":\"Hans Olsen Fjeld\""),
            contains_substring("Born"),
            contains_substring("\"Valle\""),
            contains_substring("They married at Valle")
        ]
    );
    let hans = data.people.iter().find(|p| p.id == "I2").unwrap();
    expect_that!(
        json(&hans.households),
        contains_substring(
            "\"word\":\"Grew up in\",\"file\":\"family-F2.html\",\"title\":\"Lars Fjeild and Marte Pedersdatter\""
        )
    );
}

#[gtest]
fn a_source_page_gives_our_reading_of_the_record() {
    let text = TREE.replace(
        "1 TITL Emigration register, 1855\n1 _KIND index\n",
        "1 TITL Emigration register, 1855\n1 _KIND index\n\
         1 _ANAL The register gives his age, so he was born about 1830.\n\
         1 _ANAL He probably sailed from Arendal.\n",
    );
    let data = export_of(&text, &BTreeMap::new()).unwrap();
    let source = data.sources.iter().find(|s| s.id == "SR1").unwrap();
    expect_that!(
        source.reading,
        elements_are![
            eq("The register gives his age, so he was born about 1830."),
            eq("He probably sailed from Arendal.")
        ]
    );
}

#[gtest]
fn a_source_cited_only_for_the_root_gets_a_page_once_they_have_died() {
    let died = TREE.replacen(
        "0 @I1@ INDI\n",
        "0 @I1@ INDI\n1 DEAT\n2 DATE 2020\n2 SOUR @SR9@\n",
        1,
    );
    let text = died.replace(
        "0 TRLR",
        "0 @SR9@ SOUR\n1 TITL Death certificate, 2020\n1 _KIND original\n0 TRLR",
    );
    let data = export_of(&text, &BTreeMap::new()).unwrap();
    expect_that!(
        data.sources
            .iter()
            .map(|s| s.id.as_str())
            .collect::<Vec<_>>(),
        contains(eq(&"SR9"))
    );
}

#[gtest]
fn a_person_not_linked_to_the_family_is_marked_wherever_named() {
    let text = TREE.replace(
        "0 @F1@ FAM",
        "0 @I9@ INDI\n1 NAME Nils /Stranger/\n1 BIRT\n2 DATE 1850\n1 DEAT\n2 DATE 1900\n2 SOUR @SR1@\n0 @F1@ FAM",
    );
    let data = export_of(&text, &BTreeMap::new()).unwrap();
    let person = |id: &str| data.people.iter().find(|p| p.id == id).unwrap();
    expect_that!(person("I9").unlinked, eq(true));
    expect_that!(person("I2").unlinked, eq(false));
    expect_that!(
        json(&data.sources),
        contains_substring("\"name\":\"Nils Stranger\",\"years\":\"1850–1900\",\"unlinked\":true")
    );
}

#[gtest]
fn lists_every_source_searched_with_what_it_showed() {
    let log = "# Sources searched\nIntro.\n\n## Fjeld\n\n### Emigration registers, 1850 to 1858\nwhere: Regional archive\nyears: 1850-1858\npeople: @I2@ @I1@\nresult: found @SR1@\n\nHans is listed in 1855.\n\n### Church books of Valle\nyears: 1783-1800\npeople: @I3@\nresult: nothing\n\nNo baptism of Lars appears.\n\n### Grave sites\npeople: @I2@\nresult: found @SR2@\n\nOne stone.\n";
    let data = export_with(TREE, &BTreeMap::new(), Some(log)).unwrap();
    let page = json(&data.searches);
    expect_that!(
        page,
        all![
            contains_substring("\"anchor\":\"fjeld\""),
            contains_substring("Emigration registers, 1850 to 1858"),
            contains_substring("Regional archive"),
            contains_substring("source-SR1.html"),
            contains_substring("I2.html"),
            contains_substring("No baptism of Lars appears."),
            contains_substring("Find a Grave"),
        ]
    );
    // The living get a name at most: never a link.
    expect_that!(page, not(contains_substring("I1.html")));
    // A compiled source has no page to link to.
    expect_that!(page, not(contains_substring("source-SR2.html")));
    let bad = log.replace("@I3@", "@I9@");
    expect_true!(export_with(TREE, &BTreeMap::new(), Some(&bad)).is_err());
    let bad = log.replace("found @SR1@", "found @SR9@");
    expect_true!(export_with(TREE, &BTreeMap::new(), Some(&bad)).is_err());
    let bad = log.replace("result: nothing", "result: maybe");
    expect_true!(export_with(TREE, &BTreeMap::new(), Some(&bad)).is_err());
}

#[gtest]
fn checks_a_built_site_for_links_nav_and_compiled_trees() {
    let records = gedcom::parse(TREE).unwrap();
    let tree = tree::build(&records);
    let top_files: Vec<String> = ["index.html", "about.html", "tree.html"]
        .map(str::to_owned)
        .to_vec();
    let checks = Checks {
        year: 2026,
        root: "@I1@",
        compiled_tree_credits: &[],
        header: HEADER,
        top_files: &top_files,
    };
    let page = |path: &str, main: &str| Page {
        path: path.to_owned(),
        html: with_shared_header(
            path,
            &format!(
                "<!doctype html>\n<body>\n<header class=\"site-header\"></header>\n<main>{main}</main>"
            ),
            HEADER,
        ),
    };
    // Every page the shared nav links to, so the nav's own links resolve.
    let pages: Vec<Page> = [
        "index.html",
        "about.html",
        "tree.html",
        "lifelines.html",
        "people/index.html",
        "people/places.html",
        "people/finds.html",
        "people/stories.html",
        "people/open.html",
    ]
    .into_iter()
    .map(|p| page(p, "<p>ok</p>"))
    .collect();
    expect_that!(
        check_built(&records, &tree, &checks, &pages),
        ok(anything())
    );
    let with = |main: &str| {
        let mut more: Vec<Page> = pages
            .iter()
            .map(|p| Page {
                path: p.path.clone(),
                html: p.html.clone(),
            })
            .collect();
        more.push(page("people/extra.html", main));
        check_built(&records, &tree, &checks, &more)
    };
    expect_that!(
        with("<a href=\"missing.html\">x</a>"),
        err(contains_substring("not built"))
    );
    expect_that!(
        with("<p>From Geni.</p>"),
        err(contains_substring("names Geni"))
    );
    // A page with its own old nav, not the shared one, fails.
    let mut bare: Vec<Page> = pages
        .iter()
        .map(|p| Page {
            path: p.path.clone(),
            html: p.html.clone(),
        })
        .collect();
    bare.push(Page {
        path: "people/bare.html".to_owned(),
        html: "<header class=\"site-header\"><nav aria-label=\"Site\"><a href=\"../index.html\">Home</a></nav></header>".to_owned(),
    });
    expect_that!(
        check_built(&records, &tree, &checks, &bare),
        err(anything())
    );
}

#[gtest]
fn refuses_a_link_to_a_page_that_is_not_built() {
    let page = |path: &str, html: &str| Page {
        path: path.to_owned(),
        html: html.to_owned(),
    };
    let top = vec!["about.html".to_owned()];
    let good = [
        page(
            "people/a.html",
            r#"<a href="b.html">b</a> <a href="../about.html#x">about</a> <a href="https://example.com/c.html">c</a>"#,
        ),
        page("people/b.html", ""),
    ];
    expect_that!(super::check_links(&good, &top), ok(anything()));
    let bad = [page("people/a.html", r#"<a href="source-SR1.html">s</a>"#)];
    expect_that!(
        super::check_links(&bad, &top),
        err(contains_substring("source-SR1.html"))
    );
    // A missing link written out as text (#3).
    for broken in ["null", "undefined"] {
        let bad = [page(
            "people/a.html",
            &format!(r#"<a href="{broken}">s</a>"#),
        )];
        expect_that!(
            super::check_links(&bad, &top),
            err(contains_substring(broken))
        );
    }
}

#[gtest]
fn finds_workflow_text_but_not_lodge_numbers() {
    // No page says how the research was done.
    for bad in [
        "Read by the browser agent.",
        "Checked by Claude Code.",
        "Finding 21 read it.",
        "Parents named (#73 c7303073206).",
        "Supported (checked, #13).",
        "Comment c7314677800.",
        "Read by the researcher.",
        "Same as @SR534@.",
        "Named [SR510].",
        "Beliggende i … [another farm; to be read]",
        "The image is still to be read.",
        "The record's permanent URL is still to be given.",
        "Not yet read.",
        "The court book is still to be checked.",
        "The child is to be identified.",
        "Online family trees make her Ann Example.",
        "Online trees give a death in 1723.",
    ] {
        expect_that!(super::workflow_text(bad), some(anything()), "{bad}");
    }
    for good in [
        "Web: Netherlands, GenealogieOnline Trees Index.",
        "Member of Example Lodge #12 AF &amp; AM.",
        "Cedarholm Cemetery #2.",
        "Written from (#12 North Elm Street).",
        "Ola Nordmann, 1912.",
        "Two findings of the court.",
        "Isn&#39;t it.",
        "Another book on the colony, to be ready in a few weeks.",
        "The old stone bridge can still be seen.",
        "Not yet ready for general release.",
    ] {
        expect_that!(super::workflow_text(good), none(), "{good}");
    }
}

#[gtest]
fn allows_geni_only_in_the_listed_credits() {
    let page = |html: &str| Page {
        path: "people/a.html".to_owned(),
        html: html.to_owned(),
    };
    let credits = [
        "posted to geni 2024".to_owned(),
        "https://www.geni.com/photo/view?".to_owned(),
    ];
    let fine = page(
        "<a href=\"https://www.geni.com/photo/view?photo_id=1\">x</a> card by R. K., posted to Geni 2024.",
    );
    expect_that!(
        super::check(&[fine], &BTreeSet::new(), &BTreeSet::new(), &credits),
        ok(anything())
    );
    let bad = page("<a href=\"https://www.geni.com/people/x\">x</a>");
    expect_that!(
        super::check(&[bad], &BTreeSet::new(), &BTreeSet::new(), &credits),
        err(contains_substring("names Geni"))
    );
    let unlisted = page("posted to Geni 2024.");
    expect_that!(
        super::check(&[unlisted], &BTreeSet::new(), &BTreeSet::new(), &[]),
        err(contains_substring("names Geni"))
    );
}

#[gtest]
fn marks_the_current_section_in_the_nav() {
    // The nav shows which section the reader is in.
    let nav = "<nav aria-label=\"Site\">\n<a href=\"../index.html\">Home</a>\n<a href=\"../people/index.html\">People</a>\n<a href=\"../people/places.html\">Places</a>\n<a href=\"../people/finds.html\">Finds</a>\n</nav><a href=\"../people/index.html\">People</a>";
    let cur = |path: &str| super::mark_current(path, nav);
    expect_that!(
        cur("people/I1.html"),
        contains_substring(
            "<a href=\"../people/index.html\" aria-current=\"page\">People</a>\n<a href=\"../people/places.html\">Places"
        )
    );
    expect_that!(
        cur("people/finds.html"),
        all![
            contains_substring("<a href=\"../people/finds.html\" aria-current=\"page\">Finds</a>"),
            not(contains_substring("index.html\" aria-current"))
        ]
    );
    expect_that!(
        cur("people/places.html"),
        contains_substring("places.html\" aria-current=\"page\">Places")
    );
    // Only the nav is touched, and a page outside every section marks nothing.
    expect_that!(cur("people/I1.html").matches("aria-current").count(), eq(1));
    expect_that!(cur("lines/x.html"), not(contains_substring("aria-current")));
    // Stories and Questions are sections too, household pages under Stories.
    let header = include_str!("../../template/partials/header.html").replace("{root}", "../");
    let mark = |path: &str| super::mark_current(path, &header);
    expect_that!(
        mark("people/stories.html"),
        contains_substring("stories.html\" aria-current=\"page\">Stories")
    );
    expect_that!(
        mark("people/family-F1.html"),
        contains_substring("stories.html\" aria-current=\"page\">Stories")
    );
    expect_that!(
        mark("people/open.html"),
        contains_substring("open.html\" aria-current=\"page\">Questions")
    );
    expect_that!(
        mark("people/open.html").matches("aria-current").count(),
        eq(1)
    );
    // A hand-written page with an old nav gets the shared one, marked for itself.
    let old = "<body>\n<header class=\"site-header\"><nav aria-label=\"Site\"><a href=\"index.html\">Home</a></nav></header>\n<main>x</main>";
    let raw = include_str!("../../template/partials/header.html");
    let fixed = super::with_shared_header("about.html", old, raw);
    expect_that!(
        fixed,
        all![
            contains_substring("people/open.html\">Questions"),
            contains_substring("about.html\" aria-current=\"page\">About"),
            contains_substring("<main>x</main>")
        ]
    );
    expect_that!(
        super::check_nav(
            &[Page {
                path: "about.html".to_owned(),
                html: fixed
            }],
            raw
        ),
        ok(anything())
    );
    expect_that!(
        super::check_nav(
            &[Page {
                path: "x.html".to_owned(),
                html: old.to_owned()
            }],
            raw
        ),
        err(anything())
    );
}

#[gtest]
fn never_stretches_an_image() {
    // An image keeps its own shape. A rule for images may cap the size, but a
    // fixed width or height only with `object-fit`, which crops instead of stretching.
    let css = include_str!("../../template/style.css");
    for rule in css.split('}') {
        let Some((selector, body)) = rule.split_once('{') else {
            continue;
        };
        if !selector.contains("img") && !selector.contains("entry-pic") {
            continue;
        }
        let fixed = body.split(';').any(|d| {
            let Some((prop, value)) = d.split_once(':') else {
                return false;
            };
            matches!(prop.trim(), "height" | "width") && value.trim() != "auto"
        });
        let fitted = body.contains("object-fit") || body.contains("aspect-ratio");
        expect_that!(
            (selector.trim(), fixed && !fitted),
            eq((selector.trim(), false))
        );
    }
}

#[gtest]
fn one_confidence_naming_both_parents_labels_each() {
    // A mother link marked proven under a _CONF that named FATH first showed
    // as open.
    let records = crate::gedcom::parse(
        "0 @I1@ INDI\n1 FAMC @F1@\n2 _CONF proven\n3 _ROLE FATH\n3 _ROLE MOTH\n",
    )
    .unwrap();
    let famc = records[0].first("FAMC").unwrap();
    expect_that!(super::person::label(famc, "FATH"), eq("proven"));
    expect_that!(super::person::label(famc, "MOTH"), eq("proven"));
}

#[gtest]
fn lifelines_hold_the_root_and_ancestors_with_years_links_and_voyages() {
    let data = export_of(TREE, &BTreeMap::new()).unwrap();
    let l = &data.lifelines;
    expect_that!(l.root, eq("I1"));
    let ids: Vec<&str> = l.people.iter().map(|p| p.id.as_str()).collect();
    // Anna is the root's sister, not an ancestor.
    expect_that!(
        ids,
        unordered_elements_are![eq(&"I1"), eq(&"I2"), eq(&"I3")]
    );
    let root = l.people.iter().find(|p| p.id == "I1").unwrap();
    // The root shows the birth year the site already gives, and nothing more.
    expect_that!(root.living, eq(true));
    expect_that!(root.born.as_ref().map(|b| b.low), some(eq(1990)));
    expect_that!(root.born.as_ref().and_then(|b| b.place.clone()), none());
    expect_that!(root.moments.len(), eq(0));
    let hans = l.people.iter().find(|p| p.id == "I2").unwrap();
    expect_that!(hans.generation, eq(1));
    expect_that!(hans.number, eq("2"));
    expect_that!(
        hans.father.as_ref().map(|f| (f.id.as_str(), f.label)),
        some(eq(("I3", view::Label::Supported)))
    );
    expect_that!(hans.died.as_ref().map(|d| d.low), some(eq(1898)));
    expect_that!(hans.moments.len(), eq(1));
    expect_that!(hans.moments[0].year, eq(1855));
    expect_that!(hans.moments[0].title, eq("Emigrated"));
    let lars = l.people.iter().find(|p| p.id == "I3").unwrap();
    expect_that!(lars.generation, eq(2));
}

#[gtest]
fn a_history_file_is_read_with_its_defaults_and_refuses_unknown_keys() {
    let h: view::lifelines::History = serde_json::from_str(
        r#"{"eras":[{"from":1861,"to":1865,"title":"Civil War","places":["United States"]}],
            "posters":[{"level":"people","widthCm":60}]}"#,
    )
    .unwrap();
    expect_that!(h.eras[0].image, none());
    expect_that!(h.eras[0].note, eq(""));
    expect_that!(h.posters[0].level, eq(view::lifelines::Detail::People));
    let bad = serde_json::from_str::<view::lifelines::History>(r#"{"era":[]}"#);
    expect_that!(bad.is_err(), eq(true));
}

#[gtest]
fn a_portrait_note_gives_a_box_per_person_in_a_group_and_refuses_unknown_keys() {
    let n: view::lifelines::PortraitNote =
        serde_json::from_str(r#"{"kind":"group","people":{"@I7@":[0.1,0.0,0.4,0.3]}}"#).unwrap();
    expect_that!(n.kind, eq(view::lifelines::PictureKind::Group));
    expect_that!(n.crop, none());
    expect_that!(n.people.get("@I7@"), some(eq(&[0.1, 0.0, 0.4, 0.3])));
    let bad =
        serde_json::from_str::<view::lifelines::PortraitNote>(r#"{"kind":"face","box":[0,0,1,1]}"#);
    expect_that!(bad.is_err(), eq(true));
}

#[gtest]
fn lifelines_carry_residences_and_what_a_land_record_says() {
    let tree = TREE.replace(
        "0 @I2@ INDI\n1 NAME Hans Olsen /Fjeld/\n",
        "0 @I2@ INDI\n1 NAME Hans Olsen /Fjeld/\n1 RESI\n2 DATE 1870\n2 PLAC Lesja\n1 PROP 160 acres\n2 DATE 1872\n2 PLAC Lesja\n",
    );
    let data = export_of(&tree, &BTreeMap::new()).unwrap();
    let hans = data.lifelines.people.iter().find(|p| p.id == "I2").unwrap();
    expect_that!(hans.homes.len(), eq(1));
    expect_that!(hans.homes[0].year, eq(1870));
    expect_that!(hans.homes[0].place.text, eq("Lesja"));
    let land = hans
        .moments
        .iter()
        .find(|m| m.kind == view::lifelines::MomentKind::Land)
        .unwrap();
    expect_that!(land.what.as_deref(), some(eq("160 acres")));
}

#[gtest]
fn each_ancestor_counts_the_fewest_links_outside_each_preset_on_any_path_to_the_root() {
    use view::Label::{Open, Proven, Supported, Traditional};
    // Root I1; father I2 by a proven link, mother I3 by tradition; I2's father I4 is open, and
    // I4 is also I3's father by a supported link (pedigree collapse): his cheapest path wins.
    let person = |id: &str, f: Option<(&str, view::Label)>, m: Option<(&str, view::Label)>| {
        let link = |p: Option<(&str, view::Label)>| {
            p.map(|(id, label)| view::lifelines::ParentLink {
                id: id.to_owned(),
                label,
            })
        };
        (id.to_owned(), link(f), link(m))
    };
    let people = [
        person("I1", Some(("I2", Proven)), Some(("I3", Traditional))),
        person("I2", Some(("I4", Open)), None),
        person("I3", Some(("I4", Supported)), None),
        person("I4", None, None),
        person("I5", None, None),
    ];
    let out = crate::site::lifelines::outside_counts("I1", &people);
    let of = |id: &str| out.get(id).copied();
    expect_that!(
        of("I1"),
        some(eq(view::lifelines::Outside {
            records: 0,
            supported: 0,
            tradition: 0
        }))
    );
    expect_that!(of("I2").map(|o| o.records), some(eq(0)));
    expect_that!(
        of("I3").map(|o| (o.records, o.supported, o.tradition)),
        some(eq((1, 1, 0)))
    );
    // Through I2: open (1 everywhere). Through I3: traditional then supported.
    expect_that!(
        of("I4").map(|o| (o.records, o.supported, o.tradition)),
        some(eq((1, 1, 0)))
    );
    // Not linked to the root at all.
    expect_that!(of("I5"), none());
}

#[gtest]
fn a_lifeline_takes_the_most_exact_of_a_death_and_a_burial() {
    let tree = TREE.replace(
        "0 @I2@ INDI\n1 NAME Hans Olsen /Fjeld/\n",
        "0 @I2@ INDI\n1 NAME Hans Olsen /Fjeld/\n1 DEAT\n2 DATE BEF 3 JUL 1896\n2 PLAC Lesja\n1 BURI\n2 DATE 16 MAR 1896\n",
    );
    let data = export_of(&tree, &BTreeMap::new()).unwrap();
    let hans = data.lifelines.people.iter().find(|p| p.id == "I2").unwrap();
    let died = hans.died.as_ref().unwrap();
    expect_that!((died.low, died.high), eq((1896, 1896)));
    // The burial gives no place; the death's is kept.
    expect_that!(
        died.place.as_ref().map(|p| p.text.as_str()),
        some(eq("Lesja"))
    );
}

#[gtest]
fn a_land_record_dated_before_a_year_sits_at_that_year() {
    let tree = TREE.replace(
        "0 @I2@ INDI\n1 NAME Hans Olsen /Fjeld/\n",
        "0 @I2@ INDI\n1 NAME Hans Olsen /Fjeld/\n1 PROP The farm\n2 DATE BEF 14 FEB 1886\n1 PROP A meadow\n2 DATE AFT 1860\n",
    );
    let data = export_of(&tree, &BTreeMap::new()).unwrap();
    let hans = data.lifelines.people.iter().find(|p| p.id == "I2").unwrap();
    let year_of = |what: &str| {
        hans.moments
            .iter()
            .find(|m| m.what.as_deref() == Some(what))
            .map(|m| (m.year, m.bound))
    };
    expect_that!(
        year_of("The farm"),
        some(eq((1886, Some(view::lifelines::Bound::Before))))
    );
    expect_that!(
        year_of("A meadow"),
        some(eq((1860, Some(view::lifelines::Bound::After))))
    );
}

#[gtest]
fn no_page_names_a_living_person_unless_someone_dead_shared_the_name() {
    let text = "0 @I1@ INDI\n1 NAME Ola /Example/\n1 BIRT\n2 DATE 1990\n\
                0 @I2@ INDI\n1 NAME Per /Example/\n1 BIRT\n2 DATE 1988\n\
                0 @I3@ INDI\n1 NAME Per /Example/\n1 BIRT\n2 DATE 1801\n1 DEAT\n2 DATE 1870\n";
    let records = gedcom::parse(text).unwrap();
    let tree = tree::build(&records);
    let living: BTreeSet<&str> = ["@I1@", "@I2@"].into();
    let page = |html: &str| Page {
        path: "people/I3.html".to_owned(),
        html: html.to_owned(),
    };
    expect_that!(
        check_living_names(&[page("<p>Ola Example</p>")], &tree, &living),
        err(contains_substring("names a living person: Ola Example"))
    );
    // Per Example (1801–1870) is the page's own subject, so his name is fine.
    expect_that!(
        check_living_names(&[page("<p>Per Example</p>")], &tree, &living),
        ok(anything())
    );
    let signed = "<footer class=\"site-footer\">By Ola Example.</footer>";
    expect_that!(
        check_living_names(&[page(signed)], &tree, &living),
        ok(anything())
    );
    expect_that!(
        check_living_names(
            &[page(&format!("{signed}<p>Ola Example</p>"))],
            &tree,
            &living
        ),
        err(anything())
    );
    expect_that!(
        check_living_names(&[page("<p>Living</p>")], &tree, &living),
        ok(anything())
    );
}
