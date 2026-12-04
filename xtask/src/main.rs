//! Developer commands for this repository, run as `cargo xtask <command>`.
//!
//! - `site <family> <out> --year N` builds a family's website (export, Astro, finish, checks).
//! - `gen-types` writes the site's TypeScript types from the Rust view models.
//! - `main-ci` prints the latest finished CI run on main.
#![expect(clippy::print_stdout, reason = "a command-line tool reports on stdout")]

use std::path::PathBuf;
use std::process::{Command, ExitCode};

use anyhow::{Context, Result, bail};
use clap::{Parser, Subcommand};

mod site;

#[derive(Parser)]
#[command(about = "Developer commands for this repository")]
struct Cli {
    #[command(subcommand)]
    command: Cmd,
}

#[derive(Subcommand)]
enum Cmd {
    /// Build a family's website: export, the Astro build, finish, and the page checks.
    Site {
        /// The family repository: `family.toml`, `data/tree.ged`, `site/`, `research/`.
        family: PathBuf,
        /// Where the finished site goes.
        out: PathBuf,
        /// The current year, which decides who counts as living.
        #[arg(long)]
        year: i32,
    },
    /// Regenerate `web/src/types/generated/` from `src/site/view.rs` (ts-rs).
    GenTypes,
    /// Print main's latest finished CI run. Exit 0 green or none, 1 red, 2 query failed.
    MainCi,
}

fn main() -> ExitCode {
    let cli = Cli::parse();
    let result = match cli.command {
        Cmd::Site { family, out, year } => site::build(&family, &out, year).map(|()| 0),
        Cmd::GenTypes => gen_types().map(|()| 0),
        Cmd::MainCi => Ok(main_ci()),
    };
    match result {
        Ok(code) => ExitCode::from(code),
        Err(e) => {
            eprintln!("error: {e:#}");
            ExitCode::FAILURE
        }
    }
}

/// Runs a command and returns its trimmed stdout, or an error naming it.
fn output(cmd: &mut Command) -> Result<String> {
    let out = cmd.output().with_context(|| format!("running {cmd:?}"))?;
    if !out.status.success() {
        bail!(
            "{cmd:?} failed: {}",
            String::from_utf8_lossy(&out.stderr).trim()
        );
    }
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_owned())
}

fn repo_root() -> Result<PathBuf> {
    Ok(PathBuf::from(output(
        Command::new("git").args(["rev-parse", "--show-toplevel"]),
    )?))
}

fn gen_types() -> Result<()> {
    let repo = repo_root()?;
    let dir = repo.join("web/src/types/generated");
    if dir.exists() {
        std::fs::remove_dir_all(&dir).with_context(|| format!("clearing {}", dir.display()))?;
    }
    let status = Command::new("cargo")
        .current_dir(&repo)
        .args(["test", "-q", "-p", "gedcheck", "export_bindings"])
        .status()
        .context("running cargo test")?;
    if !status.success() {
        bail!("cargo test export_bindings failed");
    }
    println!("wrote {}", dir.display());
    Ok(())
}

/// Queued runs on main can be cancelled by the next push; this reads the newest run that
/// finished, so a red main does not go unseen.
/// Env: `MAIN_CI_REPO`, `MAIN_CI_WORKFLOW` (default ci.yml).
fn main_ci() -> u8 {
    match main_ci_report() {
        Ok(code) => code,
        Err(e) => {
            eprintln!("main CI: GitHub query failed: {e:#}");
            2
        }
    }
}

fn gh_api(path: &str, jq: &str) -> Result<String> {
    output(Command::new("gh").args(["api", path, "-q", jq]))
}

fn main_ci_report() -> Result<u8> {
    let repo = match std::env::var("MAIN_CI_REPO") {
        Ok(r) => r,
        Err(_) => output(Command::new("gh").args([
            "repo",
            "view",
            "--json",
            "nameWithOwner",
            "-q",
            ".nameWithOwner",
        ]))?,
    };
    let workflow = std::env::var("MAIN_CI_WORKFLOW").unwrap_or_else(|_| "ci.yml".to_owned());
    let run = gh_api(
        &format!(
            "repos/{repo}/actions/workflows/{workflow}/runs?branch=main&status=completed&per_page=50"
        ),
        r#"first(.workflow_runs[]
          | select(.event == "push" or .event == "workflow_dispatch")
          | select(.conclusion != "cancelled" and .conclusion != "skipped"))
          | [(.id|tostring), .conclusion, .head_sha[:8], .html_url,
             ((.display_title // .head_commit.message) | split("\n")[0])]
          | join("\t")"#,
    )?;
    if run.is_empty() {
        println!("main CI: no completed run among main's last 50");
        return Ok(0);
    }
    let fields: Vec<&str> = run.splitn(5, '\t').collect();
    let [id, conclusion, sha, url, title] = fields[..] else {
        bail!("unexpected run line: {run}");
    };
    if conclusion == "success" {
        println!("main CI: green at {sha} {title}\n{url}");
        return Ok(0);
    }
    let failed = gh_api(
        &format!("repos/{repo}/actions/runs/{id}/jobs?per_page=100"),
        r#".jobs[] | select(.conclusion == "failure" or .conclusion == "timed_out") | .name"#,
    )?;
    println!("main CI: RED ({conclusion}) at {sha} {title}");
    if !failed.is_empty() {
        println!(
            "failed jobs: {}",
            failed.lines().collect::<Vec<_>>().join(", ")
        );
    }
    println!("{url}");
    Ok(1)
}
