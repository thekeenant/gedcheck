import assert from "node:assert/strict";
import { test } from "node:test";
import type { Linked } from "./evidence.ts";
import { ancestorsOf, descendantsOf, generationsFrom, inScope, narrow, scopeFromHash, scopeRoot, scopeToHash, type Scope } from "./lineage.ts";

// An invented family. Ada is the root; Hal is an ancestor twice over (pedigree collapse), through
// both of her grandmothers' lines.
//
//            Hal
//          /     \
//   Dov  Eda    Ivo  Gisla
//     \  /        \   /
//     Bram         Cora
//         \       /
//            Ada
const link = (id: string) => ({ id, label: "proven" as const });
const person = (id: string, father: string | null = null, mother: string | null = null): Linked => ({
  id,
  father: father === null ? null : link(father),
  mother: mother === null ? null : link(mother),
});
const people: Linked[] = [
  person("ada", "bram", "cora"),
  person("bram", "dov", "eda"),
  person("cora", "ivo", "gisla"),
  person("dov"),
  person("eda", "hal"),
  person("ivo", "hal"),
  person("gisla"),
  person("hal"),
];
const sorted = (s: ReadonlySet<string>): string[] => [...s].sort();

test("ancestors of a person: the person and everyone above them", () => {
  assert.deepEqual(sorted(ancestorsOf(people, "bram")), ["bram", "dov", "eda", "hal"]);
  assert.deepEqual(sorted(ancestorsOf(people, "gisla")), ["gisla"]);
  assert.deepEqual(sorted(ancestorsOf(people, "ada")), sorted(new Set(people.map((p) => p.id))));
});

test("descendants of a person: the person and every line down from them", () => {
  assert.deepEqual(sorted(descendantsOf(people, "dov")), ["ada", "bram", "dov"]);
  // Both lines from a person reached twice.
  assert.deepEqual(sorted(descendantsOf(people, "hal")), ["ada", "bram", "cora", "eda", "hal", "ivo"]);
  assert.deepEqual(sorted(descendantsOf(people, "ada")), ["ada"]);
});

test("someone not in the tree has no one", () => {
  assert.equal(ancestorsOf(people, "nobody").size, 0);
  assert.equal(descendantsOf(people, "nobody").size, 0);
});

test("a person's line is their ancestors and their descendants", () => {
  assert.deepEqual(sorted(inScope(people, { of: "cora", rel: "line" })), ["ada", "cora", "gisla", "hal", "ivo"]);
  assert.deepEqual(sorted(inScope(people, { of: "cora", rel: "anc" })), ["cora", "gisla", "hal", "ivo"]);
  assert.deepEqual(sorted(inScope(people, { of: "cora", rel: "desc" })), ["ada", "cora"]);
});

test("ancestors of a person are drawn from that person; the other choices keep the root", () => {
  assert.equal(scopeRoot("ada", { of: "bram", rel: "anc" }), "bram");
  assert.equal(scopeRoot("ada", { of: "bram", rel: "desc" }), "ada");
  assert.equal(scopeRoot("ada", { of: "bram", rel: "line" }), "ada");
  assert.equal(scopeRoot("ada", null), "ada");
});

test("the address keeps the choice", () => {
  for (const s of [{ of: "I12", rel: "desc" }, { of: "I-3_b", rel: "anc" }, { of: "x", rel: "line" }] satisfies Scope[]) {
    const h = new URLSearchParams(scopeToHash(s).join("&"));
    assert.deepEqual(scopeFromHash(h), s);
  }
  assert.deepEqual(scopeToHash(null), []);
  assert.equal(scopeFromHash(new URLSearchParams("")), null);
});

test("an address with a bad choice is read safely", () => {
  assert.deepEqual(scopeFromHash(new URLSearchParams("of=I12")), { of: "I12", rel: "desc" });
  assert.deepEqual(scopeFromHash(new URLSearchParams("of=I12&rel=sideways")), { of: "I12", rel: "desc" });
  assert.equal(scopeFromHash(new URLSearchParams("of=<script>")), null);
  assert.equal(scopeFromHash(new URLSearchParams("of=")), null);
});

test("generations count up from whoever the chart is drawn from, by the shortest way", () => {
  const g = generationsFrom(people, "bram");
  assert.deepEqual(Object.fromEntries([...g].sort()), { bram: 0, dov: 1, eda: 1, hal: 2 });
  assert.equal(generationsFrom(people, "ada").get("hal"), 3);
});

test("the evidence filter and the choice work together", () => {
  const everyone = new Set(people.map((p) => p.id));
  // The filter hides Ivo: of Cora's line, Hal still shows through Eda, but not from Cora.
  const noFinn = new Set([...everyone].filter((id) => id !== "ivo"));
  assert.deepEqual(sorted(narrow(people, "ada", noFinn, { of: "cora", rel: "anc" })), ["cora", "gisla"]);
  assert.deepEqual(sorted(narrow(people, "ada", noFinn, { of: "cora", rel: "line" })), ["ada", "cora", "gisla"]);
  assert.deepEqual(sorted(narrow(people, "ada", noFinn, { of: "hal", rel: "desc" })), ["ada", "bram", "eda", "hal"]);
  // No choice, or one the filter hides: the filter alone.
  assert.deepEqual(sorted(narrow(people, "ada", noFinn, null)), sorted(noFinn));
  assert.deepEqual(sorted(narrow(people, "ada", noFinn, { of: "ivo", rel: "desc" })), sorted(noFinn));
});
