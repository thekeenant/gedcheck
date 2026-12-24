# Testing

| Kind | What it catches | Command |
| --- | --- | --- |
| Unit | parsing, date ranges, places, each check, the report, the privacy rule, `family.toml`, the exported site data | `cargo test` |
| Lint and format | style, unwraps, risky casts | `cargo fmt --check && cargo clippy --workspace --all-targets -- -D warnings` |
| Types and scripts | the Astro pages and browser scripts against the generated types; stale script bundles | `npm run check` in `web/` |
| Example site build | the whole pipeline: export, Astro, finish, check-site | `cargo xtask site example <out> --year 2026`, and the same for `demo` (CI runs both) |
| Site build on a family | a change that alters any page | `cargo xtask site <family> <out> --year N` before and after, `diff -r` the two |

Fixtures are small GEDCOM snippets inline in each module's tests, with invented people and
places: the toolkit names no real family. The privacy tests list every kind of detail that must
never reach a site (dates and places of living people, addresses, the submitter record, notes);
add a case whenever a new kind of detail is found in an export.

The site tests run `export` on a small tree and assert on the data the Astro site reads, so a
privacy rule is tested where the data is made, and `check-site` is tested on hand-made pages.

Two builds of the same inputs are byte-identical, so a `diff -r` of the before and after builds shows
only what a change did.
