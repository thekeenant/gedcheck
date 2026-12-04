//! `people/land.json` for the map's family land: the parcels with their source's title and
//! page, and the plat images to lay over them. A plat is shown only when its scan is publishable;
//! the see-through copy the map draws is written by `overlay` at `<image stem>-overlay.png`.

use std::collections::BTreeSet;

use super::Site;
use super::sources;
use super::view::{LandData, LandParcel, LandPlat};
use crate::land::{Land, Plat};

/// Where the site serves a plat's see-through copy, from the site root.
pub fn overlay_path(plat: &Plat) -> String {
    let stem = plat
        .image
        .rsplit_once('.')
        .map_or(plat.image.as_str(), |(s, _)| s);
    let ext = if plat.colour { "jpg" } else { "png" };
    format!("{stem}-overlay.{ext}")
}

/// The plats whose image the site may show.
pub fn shown<'a>(site_scans: &super::scans::Scans, land: &'a Land) -> Vec<&'a Plat> {
    land.plats
        .iter()
        .filter(|p| site_scans.of(&p.source).iter().any(|s| s.path == p.image))
        .collect()
}

/// The land panel's data. `pages` holds the site's pages, so a source is linked only when it has one.
pub(super) fn data(site: &Site<'_>, land: &Land, pages: &BTreeSet<String>) -> LandData {
    let title = |xref: &str| {
        site.sources
            .get(xref)
            .map(|s| s.text("TITL").to_owned())
            .unwrap_or_default()
    };
    let page = |xref: &str| {
        let file = sources::file(xref);
        pages.contains(&format!("people/{file}")).then_some(file)
    };
    LandData {
        parcels: land
            .parcels
            .iter()
            .map(|p| LandParcel {
                id: p.id.clone(),
                family: p.family.clone(),
                who: p.who.clone(),
                from: p.from,
                to: p.to,
                how: p.how.clone(),
                label: p.label.clone(),
                legal: p.legal.clone(),
                source: title(&p.source),
                page: page(&p.source),
                fill: p.fill.clone(),
                line: p.line.clone(),
            })
            .collect(),
        plats: shown(site.scans, land)
            .into_iter()
            .map(|p| LandPlat {
                url: format!("../{}", overlay_path(p)),
                year: p.year,
                to: p.to.unwrap_or(p.year),
                township: p.township.clone(),
                title: title(&p.source),
                page: page(&p.source),
                credit: site
                    .scans
                    .of(&p.source)
                    .iter()
                    .find(|s| s.path == p.image)
                    .map(|s| s.credit.clone())
                    .unwrap_or_default(),
                corners: p.corners,
            })
            .collect(),
        sites: land.sites.clone(),
        words: land.words.clone(),
    }
}

/// The plat as ink on a clear ground, so the map shows through: darkness becomes opacity, in
/// the site's brown. Boxes in `blank` (a screenshot's viewer buttons) are left clear.
/// The longest side of a colour map's copy: most phones draw no larger image.
pub const COLOUR_SIDE: u32 = 4096;

pub fn overlay(img: &image::DynamicImage, blank: &[[u32; 4]]) -> image::RgbaImage {
    let grey = img.to_luma8();
    let mut out = image::RgbaImage::new(grey.width(), grey.height());
    for (x, y, p) in grey.enumerate_pixels() {
        let hidden = blank
            .iter()
            .any(|[bx, by, bw, bh]| x >= *bx && x < bx + bw && y >= *by && y < by + bh);
        // Paper, its grain and the grey patches of some scans (160 and lighter) are fully clear;
        // ink is nearly opaque.
        let ink = if hidden {
            0
        } else {
            u8::try_from((u32::from(160u8.saturating_sub(p.0[0])) * 255 / 100).min(240))
                .unwrap_or(240)
        };
        out.put_pixel(x, y, image::Rgba([60, 30, 5, ink]));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use googletest::prelude::*;

    #[gtest]
    fn turns_paper_clear_and_ink_dark() {
        let mut img = image::GrayImage::from_pixel(4, 1, image::Luma([255]));
        img.put_pixel(1, 0, image::Luma([0]));
        img.put_pixel(2, 0, image::Luma([0]));
        let out = overlay(&image::DynamicImage::ImageLuma8(img), &[[2, 0, 1, 1]]);
        expect_that!(out.get_pixel(0, 0).0[3], eq(0));
        expect_that!(out.get_pixel(1, 0).0[3], eq(240));
        // Blanked.
        expect_that!(out.get_pixel(2, 0).0[3], eq(0));
    }
}
