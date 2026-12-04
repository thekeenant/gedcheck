# Contributing

Thanks for helping. Bugs and ideas go in [GitHub issues](https://github.com/thekeenant/gedcheck/issues);
changes come as pull requests against `main`.

## Running the checks

CI runs these on every push and pull request; run them before you open one.

```sh
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
(cd web && npm ci && npm run check)
cargo xtask site example /tmp/example-site --year 2026
```

`npm run check` type-checks the Astro site and the browser scripts with TypeScript's strictest
settings, and fails if the bundles in `template/assets/` are out of date: after editing
`web/src/scripts/`, run `npm run build:assets` in `web/` and commit the result. After changing a
view model in `src/site/view*`, run `cargo xtask gen-types` and commit `web/src/types/generated/`.

A change to what the site shows should also be built on a family before and after, with the
two outputs compared with `diff -r` (builds are byte-identical, so the diff shows only your
change).

## Rules for the code

- **Invented data only.** Tests, fixtures, examples and comments use made-up people, places,
  addresses, record ids and quotations. Never copy text from a real family's records or
  research, and never name a real family.
- **Privacy first.** Anything that could put a living person's details on a page needs a test
  in `src/privacy.rs` or `src/site/tests.rs`, and must pass `check-site`.
- **No `unwrap`, `expect` or `panic!` outside tests**, and no `any` in TypeScript.
- **No em dashes** in code, comments, docs or commit messages; use a comma, colon or two
  sentences.

## Commit messages

Follow Google's guide to change descriptions:
<https://google.github.io/eng-practices/review/developer/cl-descriptions.html>

- First line: a short, imperative summary of what the change does ("Add land overlays to the
  map"), with no trailing period.
- Then a blank line and a body saying what changed and why, in plain sentences.
- Reference the issue: `Fixes #N` or `Refs #N`.
- A new dependency says why in the body.

## Licence

By contributing you agree that your contributions are licensed under the same terms as the
project: MIT or Apache-2.0, at your option.
