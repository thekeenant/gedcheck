//! A source's record as the Rust-built pages show it: images at full size, readings folded
//! beneath, and whole documents linked.

use std::fmt::Write as _;

use super::escape;
use crate::site::view::{Reading, Span};

/// The transcription and translation, folded away unless `open`.
pub fn reading(reading: &Reading, open: bool) -> String {
    let summary = if reading.translation.is_empty() {
        "Transcription"
    } else {
        "Transcription and translation"
    };
    let open = if open { " open" } else { "" };
    let mut out = format!("<details class=\"reading\"{open}><summary>{summary}</summary>\n");
    if let Some(note) = &reading.note {
        let _ = writeln!(out, "<p class=\"scan-credit\">{}</p>", escape(note));
    }
    if let Some(text) = &reading.transcription {
        let _ = writeln!(out, "<pre>{}</pre>", escape(text));
    }
    for p in &reading.translation {
        let class = if p.note {
            " class=\"reading-note\""
        } else {
            ""
        };
        let _ = writeln!(out, "<p{class}>{}</p>", spans(&p.spans));
    }
    out.push_str("</details>\n");
    out
}

fn spans(spans: &[Span]) -> String {
    spans.iter().fold(String::new(), |mut out, s| {
        if s.italic {
            let _ = write!(out, "<i>{}</i>", escape(&s.text));
        } else {
            out.push_str(&escape(&s.text));
        }
        out
    })
}
