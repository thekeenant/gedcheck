// The data files the browser scripts fetch, written one entry per line as the Rust build writes
// them, so a diff between builds stays readable.

/** A JSON array with each entry on its own line. */
export function jsonLines(entries: readonly unknown[]): string {
  return `[\n${entries.map((e) => JSON.stringify(e)).join(",\n")}\n]\n`;
}
