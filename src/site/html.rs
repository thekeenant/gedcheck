//! HTML text and the page shell shared by every generated page.

use std::fmt::Write as _;

/// Escape text for HTML element content and attribute values.
pub fn escape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            other => out.push(other),
        }
    }
    out
}

/// Every link to an asset in `versions` (its path from the site root, such as
/// `assets/family.js`, and a short hash of its contents) gains `?v=<hash>`, replacing an older
/// one. The CDN keeps scripts and styles for days, so a changed file needs a new address.
pub fn stamp(html: &str, versions: &[(String, String)]) -> String {
    let mut out = html.to_owned();
    for (path, version) in versions {
        let mut next = String::with_capacity(out.len());
        let mut rest = out.as_str();
        while let Some(i) = rest.find(path.as_str()) {
            let end = i + path.len();
            next.push_str(&rest[..end]);
            rest = &rest[end..];
            // Only a link: the path ends at a quote or an old version.
            let old = rest.strip_prefix("?v=").map_or(0, |r| {
                3 + r.chars().take_while(char::is_ascii_hexdigit).count()
            });
            if rest[old..].starts_with('"') {
                let _ = write!(next, "?v={version}");
                rest = &rest[old..];
            }
        }
        next.push_str(rest);
        out = next;
    }
    out
}

/// A page's tags for search engines and link previews: its canonical address and Open Graph
/// title, description and address, taken from its own `<title>` and description. A page that
/// already has them, or has no `</head>`, comes back unchanged.
pub fn seo_tags(html: &str, url: &str, site_title: &str) -> String {
    if html.contains("rel=\"canonical\"") || !html.contains("</head>") {
        return html.to_owned();
    }
    let between = |a: &str, b: &str| {
        html.split_once(a)
            .and_then(|(_, rest)| rest.split_once(b))
            .map_or("", |(inner, _)| inner)
    };
    let title = between("<title>", "</title>");
    let title = title
        .strip_suffix(&format!(" · {site_title}"))
        .unwrap_or(title);
    let description = between("<meta name=\"description\" content=\"", "\"");
    let url = escape(url);
    let mut tags = format!(
        "  <link rel=\"canonical\" href=\"{url}\">\n  <meta property=\"og:type\" content=\"website\">\n  \
         <meta property=\"og:site_name\" content=\"{}\">\n  <meta property=\"og:url\" content=\"{url}\">\n",
        escape(site_title)
    );
    if !title.is_empty() {
        let _ = writeln!(tags, "  <meta property=\"og:title\" content=\"{title}\">");
    }
    if !description.is_empty() {
        let _ = writeln!(
            tags,
            "  <meta property=\"og:description\" content=\"{description}\">"
        );
    }
    html.replacen("</head>", &format!("{tags}</head>"), 1)
}

/// Marks a page `noindex, nofollow` so search engines drop it from results once crawled. A page
/// that already has a robots meta tag, or has no `</head>`, comes back unchanged.
pub fn noindex_tag(html: &str) -> String {
    if html.contains("name=\"robots\"") || !html.contains("</head>") {
        return html.to_owned();
    }
    html.replacen(
        "</head>",
        "  <meta name=\"robots\" content=\"noindex, nofollow\">\n</head>",
        1,
    )
}

#[cfg(test)]
mod tests {
    #[test]
    fn non_indexed_pages_get_noindex_once() {
        let page = "<head>\n  <title>Person</title>\n</head><body></body>";
        let out = super::noindex_tag(page);
        assert!(out.contains("<meta name=\"robots\" content=\"noindex, nofollow\">"));
        assert_eq!(super::noindex_tag(&out), out);
        let living = "<head>\n  <meta name=\"robots\" content=\"noindex\">\n</head>";
        assert_eq!(super::noindex_tag(living), living);
    }
    #[test]
    fn pages_get_a_canonical_link_and_preview_tags_once() {
        let page = "<head>\n  <title>Anna Tollefsrud (1898–1988) · Example Family History</title>\n  <meta name=\"description\" content=\"Anna &amp; co\">\n</head><body></body>";
        let out = super::seo_tags(
            page,
            "https://family.example/people/I1.html",
            "Example Family History",
        );
        assert!(
            out.contains("<link rel=\"canonical\" href=\"https://family.example/people/I1.html\">")
        );
        assert!(
            out.contains("<meta property=\"og:title\" content=\"Anna Tollefsrud (1898–1988)\">")
        );
        assert!(out.contains("<meta property=\"og:description\" content=\"Anna &amp; co\">"));
        assert_eq!(super::seo_tags(&out, "x", "Example Family History"), out);
    }

    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn escapes_markup() {
        expect_that!(
            escape("Lars <\"Strøm\"> & co"),
            eq("Lars &lt;&quot;Strøm&quot;&gt; &amp; co")
        );
    }
}

#[cfg(test)]
mod stamp_tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn stamps_asset_links_and_replaces_old_versions() {
        let v = [("assets/family.js".to_owned(), "abc123".to_owned())];
        expect_that!(
            stamp("<script src=\"../assets/family.js\"></script>", &v),
            eq("<script src=\"../assets/family.js?v=abc123\"></script>")
        );
        expect_that!(
            stamp("<script src=\"assets/family.js?v=0f0f\"></script>", &v),
            eq("<script src=\"assets/family.js?v=abc123\"></script>")
        );
        expect_that!(
            stamp("see assets/family.js here", &v),
            eq("see assets/family.js here")
        );
    }
}
