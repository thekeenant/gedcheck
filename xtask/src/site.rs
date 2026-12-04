//! `cargo xtask site <family> <out> --year N`: a family's whole website in one command. It runs
//! the four steps of the build in order and stops at the first that fails:
//!
//! 1. `gedcheck export` writes the site's data as JSON from the family's tree and research;
//! 2. the Astro site in `web/` renders every page from it;
//! 3. `gedcheck finish` adds the hand-written pages, record images, map overlays, static files,
//!    word index, version stamps and sitemap;
//! 4. `gedcheck check-site` holds every finished page to the privacy, link and nav checks.

use std::path::{Path, PathBuf};
use std::process::Command;

use anyhow::{Context, Result, bail};

/// The toolkit's own folder: the parent of this crate.
fn toolkit() -> Result<PathBuf> {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .map(Path::to_path_buf)
        .context("the xtask crate has no parent folder")
}

/// Runs `cmd` with its output shown, and fails with `what` if it fails.
fn run(cmd: &mut Command, what: &str) -> Result<()> {
    let status = cmd.status().with_context(|| format!("starting {what}"))?;
    if !status.success() {
        bail!("{what} failed ({status})");
    }
    Ok(())
}

/// A path made absolute against the current folder, without requiring it to exist.
fn absolute(path: &Path) -> Result<PathBuf> {
    if path.is_absolute() {
        return Ok(path.to_path_buf());
    }
    Ok(std::env::current_dir()?.join(path))
}

pub fn build(family: &Path, out: &Path, year: i32) -> Result<()> {
    let tools = toolkit()?;
    let family = absolute(family)?;
    let out = absolute(out)?;
    if !family.join("family.toml").is_file() {
        bail!("{} has no family.toml", family.display());
    }
    let year = year.to_string();
    run(
        Command::new("cargo").current_dir(&tools).args([
            "build",
            "--release",
            "-q",
            "-p",
            "gedcheck",
        ]),
        "building gedcheck",
    )?;
    // Cargo's target folder: CARGO_TARGET_DIR when set (relative to the toolkit), else target/.
    let target = std::env::var_os("CARGO_TARGET_DIR")
        .map_or_else(|| tools.join("target"), |dir| tools.join(dir));
    let gedcheck = target.join("release/gedcheck");
    let data = target.join("site-data");
    run(
        Command::new(&gedcheck)
            .current_dir(&family)
            .arg("export")
            .arg("data/tree.ged")
            .arg(&data)
            .args(["--year", &year]),
        "gedcheck export",
    )?;
    let web = tools.join("web");
    if !web.join("node_modules").is_dir() {
        run(
            Command::new("npm")
                .current_dir(&web)
                .args(["ci", "--silent"]),
            "npm ci",
        )?;
    }
    run(
        Command::new("npm")
            .current_dir(&web)
            .args(["run", "-s", "build"])
            .env("GEDCHECK_DATA", data.join("site-data.json"))
            .env("GEDCHECK_OUT", &out),
        "the Astro build",
    )?;
    run(
        Command::new(&gedcheck)
            .current_dir(&family)
            .arg("finish")
            .arg("data/tree.ged")
            .arg(&out),
        "gedcheck finish",
    )?;
    run(
        Command::new(&gedcheck)
            .current_dir(&family)
            .arg("check-site")
            .arg("data/tree.ged")
            .arg(&out)
            .args(["--year", &year]),
        "gedcheck check-site",
    )?;
    println!("built {}", out.display());
    Ok(())
}
