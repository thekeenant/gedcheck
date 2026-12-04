// "How are you related?" on person pages. Reads people/people.json, asks who the reader is
// (remembered in this browser only), finds the closest common ancestors through both parents,
// and says the relationship in words with a chart of the two lines down from them. Each step
// shows its link label, and the sentence names the weakest link on the way.
import type { LinkLabel, PersonEntry } from "../types/site-json.ts";

type People = ReadonlyMap<string, PersonEntry>;

/** How far above the start an ancestor is, the child it was reached through, and that link. */
interface Up {
  readonly d: number;
  readonly child?: string;
  readonly label?: LinkLabel;
}

/** One step of a line down from the common ancestor. */
interface Step {
  readonly id: string;
  readonly label?: LinkLabel;
}

interface Blood {
  readonly top: string;
  readonly spouse: string | null;
  readonly dA: number;
  readonly dB: number;
  readonly half: boolean;
  readonly lineA: readonly Step[];
  readonly lineB: readonly Step[];
}

const KEY = "family-history-me";
const STRENGTH: Record<LinkLabel, number> = { proven: 3, supported: 2, traditional: 1, open: 0 };

const script = document.currentScript;
const root = script instanceof HTMLScriptElement ? (script.dataset["root"] ?? "") : "";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .toLowerCase();
}

// Every ancestor of `id` by the fewest generations, with the child it was reached through
// and the label of that link.
function up(people: People, id: string): Map<string, Up> {
  const out = new Map<string, Up>([[id, { d: 0 }]]);
  const queue = [id];
  for (let c = queue.shift(); c !== undefined; c = queue.shift()) {
    const p = people.get(c);
    const here = out.get(c);
    if (!p || !here) continue;
    for (const link of [p.f, p.m]) {
      if (!link) continue;
      const [pid, label] = link;
      if (out.has(pid)) continue;
      out.set(pid, { d: here.d + 1, child: c, label });
      queue.push(pid);
    }
  }
  return out;
}

// The line from an ancestor down to `id`: [{id, label of the link to the person above}].
function line(ups: ReadonlyMap<string, Up>, ancestor: string): Step[] {
  const out: Step[] = [{ id: ancestor }];
  for (let step = ups.get(ancestor); step?.child !== undefined; step = ups.get(step.child)) {
    out.push(step.label === undefined ? { id: step.child } : { id: step.child, label: step.label });
  }
  return out;
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? "th");
}

function greats(n: number, word: string): string {
  if (n <= 0) return word;
  if (n === 1) return "great-" + word;
  return ordinal(n) + " great-" + word;
}

function sexed(p: PersonEntry | undefined, male: string, female: string, either: string): string {
  return p?.g === "M" ? male : p?.g === "F" ? female : either;
}

// What B is to A, from the generations each is below the common ancestor.
function words(b: PersonEntry | undefined, dA: number, dB: number, half: boolean): string {
  const h = half ? "half-" : "";
  if (dB === 0) {
    const base = sexed(b, "father", "mother", "parent");
    if (dA === 1) return base;
    return greats(dA - 2, "grand" + base);
  }
  if (dA === 0) {
    const base = sexed(b, "son", "daughter", "child");
    if (dB === 1) return base;
    return greats(dB - 2, "grand" + base);
  }
  if (dA === 1 && dB === 1) return h + sexed(b, "brother", "sister", "sibling");
  if (dA === 1) {
    const base = sexed(b, "nephew", "niece", "nephew or niece");
    if (dB === 2) return h + base;
    return h + greats(dB - 3, "grand" + base);
  }
  if (dB === 1) {
    const base = sexed(b, "uncle", "aunt", "uncle or aunt");
    if (dA === 2) return h + base;
    return h + greats(dA - 2, base);
  }
  const degree = Math.min(dA, dB) - 1;
  const removed = Math.abs(dA - dB);
  const times = removed === 0 ? "" : (["", " once removed", " twice removed"][removed] ?? " " + removed + " times removed");
  return h + ordinal(degree) + " cousin" + times;
}

// The closest blood relationship, or null.
function blood(people: People, a: string, b: string): Blood | null {
  const ua = up(people, a);
  const ub = up(people, b);
  let best: { key: [number, number]; ids: string[]; dA: number; dB: number } | null = null;
  for (const [id, sa] of ua) {
    const sb = ub.get(id);
    if (!sb) continue;
    const key: [number, number] = [sa.d + sb.d, Math.max(sa.d, sb.d)];
    if (!best || key[0] < best.key[0] || (key[0] === best.key[0] && key[1] < best.key[1])) {
      best = { key, ids: [id], dA: sa.d, dB: sb.d };
    } else if (key[0] === best.key[0] && key[1] === best.key[1]) {
      best.ids.push(id);
    }
  }
  const top = best?.ids[0];
  if (!best || top === undefined) return null;
  const spouse = best.ids[1] ?? null;
  const lineA = line(ua, top);
  const lineB = line(ub, top);
  // Two common ancestors at the same distance are a couple. With one, the two lines are
  // half-relatives only when the other parents below them are both known and differ.
  let half = false;
  const belowA = lineA[1];
  const belowB = lineB[1];
  if (!spouse && best.dA > 0 && best.dB > 0 && belowA && belowB) {
    const other = (id: string): string | null => {
      const p = people.get(id);
      const link = p && p.f && p.f[0] === top ? p.m : p?.f;
      return link ? link[0] : null;
    };
    const oa = other(belowA.id);
    const ob = other(belowB.id);
    half = oa !== null && ob !== null && oa !== ob;
  }
  return { top, spouse, dA: best.dA, dB: best.dB, half, lineA, lineB };
}

function weakest(steps: readonly Step[]): LinkLabel {
  let w: LinkLabel = "proven";
  for (const s of steps) if (s.label && STRENGTH[s.label] < STRENGTH[w]) w = s.label;
  return w;
}

function card(people: People, id: string, label: LinkLabel | null | undefined, you: boolean): HTMLDivElement {
  const p = people.get(id);
  const c = p && p.pg ? el("a", "kin-card" + (you ? " kin-you" : "")) : el("span", "kin-card" + (you ? " kin-you" : ""));
  if (c instanceof HTMLAnchorElement) c.href = id + ".html";
  c.appendChild(el("span", "fname", p ? p.n : "Unknown"));
  const yrs = p ? (p.y ?? (p.lv ? "living" : "")) : "";
  if (yrs) c.appendChild(el("span", "fyears", yrs));
  const wrap = el("div", "kin-step");
  if (label) {
    const l = el("span", "label label-" + label, label);
    wrap.appendChild(el("div", "kin-link")).appendChild(l);
  }
  wrap.appendChild(c);
  return wrap;
}

function chart(people: People, r: Blood, me: string): HTMLDivElement {
  const out = el("div", "kin-chart");
  const top = el("div", "kin-top");
  top.appendChild(card(people, r.top, null, r.top === me));
  if (r.spouse) {
    top.appendChild(el("span", "kin-and", "and"));
    top.appendChild(card(people, r.spouse, null, false));
  }
  out.appendChild(top);
  const cols = el("div", "kin-cols");
  for (const [steps, isMe] of [
    [r.lineA, true],
    [r.lineB, false],
  ] as const) {
    if (steps.length < 2) continue;
    const col = el("div", "kin-col");
    col.appendChild(el("div", "kin-col-head", isMe ? "Your line" : "Their line"));
    for (const s of steps.slice(1)) col.appendChild(card(people, s.id, s.label, s.id === me));
    cols.appendChild(col);
  }
  out.appendChild(cols);
  return out;
}

function explain(people: People, me: string, target: string): HTMLDivElement {
  const them = people.get(target);
  const out = el("div", "kin-result");
  if (me === target) {
    out.appendChild(el("p", null, "This is you."));
    return out;
  }
  let r = blood(people, me, target);
  let via: string | null = null;
  if (!r) {
    // Not by blood: perhaps the spouse of a relative.
    for (const f of them?.fams ?? []) {
      if (!f.sp) continue;
      const s = blood(people, me, f.sp);
      if (s) {
        r = s;
        via = f.sp;
        break;
      }
    }
  }
  let mine: string | null = null;
  if (!r) {
    // Or a blood relative of your own spouse.
    for (const f of people.get(me)?.fams ?? []) {
      if (!f.sp) continue;
      const s = blood(people, f.sp, target);
      if (s) {
        r = s;
        mine = f.sp;
        break;
      }
    }
  }
  if (!r || !them) {
    out.appendChild(el("p", null, "No connection found in this tree yet, by blood or by marriage."));
    return out;
  }
  const spouseOf = via ? people.get(via) : undefined;
  const rel = via ? words(spouseOf, r.dA, r.dB, r.half) : words(them, r.dA, r.dB, r.half);
  const p = el("p", "kin-sentence");
  p.appendChild(el("b", null, them.n));
  const sp = mine ? people.get(mine) : undefined;
  if (mine) {
    p.appendChild(document.createTextNode(" is the " + rel + " of your " + sexed(sp, "husband", "wife", "spouse") + ", "));
    p.appendChild(el("b", null, sp?.n ?? ""));
    p.appendChild(document.createTextNode("."));
  } else if (via) {
    p.appendChild(document.createTextNode(" is the " + sexed(them, "husband", "wife", "spouse") + " of your " + rel + ", "));
    p.appendChild(el("b", null, spouseOf?.n ?? ""));
    p.appendChild(document.createTextNode("."));
  } else {
    p.appendChild(document.createTextNode(" is your " + rel + "."));
  }
  out.appendChild(p);
  const w = weakest(r.lineA.concat(r.lineB));
  const note = el("p", "hatnote");
  const topP = people.get(r.top);
  if (r.dA > 0 && r.dB > 0) {
    note.textContent =
      "Closest common ancestor" +
      (r.spouse ? "s: " : ": ") +
      (topP?.n ?? "") +
      (r.spouse ? " and " + (people.get(r.spouse)?.n ?? "") : "") +
      ", " +
      r.dA +
      (r.dA === 1 ? " generation" : " generations") +
      " above " +
      (mine ? (sp?.n ?? "") : "you") +
      ". ";
  }
  note.appendChild(document.createTextNode("Weakest link on the way: "));
  note.appendChild(el("span", "label label-" + w, w));
  note.appendChild(document.createTextNode("."));
  out.appendChild(note);
  out.appendChild(chart(people, r, mine ?? me));
  return out;
}

function picker(people: People, onPick: (id: string) => void): HTMLDivElement {
  const wrap = el("div", "kin-pick");
  const label = el("label", null, "Who are you? Type your name, or a relative's.");
  const input = el("input");
  input.type = "search";
  input.id = "kin-input";
  input.autocomplete = "off";
  input.placeholder = "Your name";
  label.htmlFor = "kin-input";
  const list = el("ul", "kin-options");
  const all = [...people.values()].map((p) => [fold(p.n), p] as const);
  input.addEventListener("input", () => {
    list.textContent = "";
    const q = fold(input.value.trim());
    if (q.length < 2) return;
    const typed = q.split(/\s+/);
    const hits = all.filter(([n]) => typed.every((w) => n.includes(w))).slice(0, 8);
    for (const [, p] of hits) {
      const li = el("li");
      const b = el("button", null, p.n);
      b.type = "button";
      b.appendChild(el("span", "fyears", " " + (p.y ?? (p.lv ? "living" : ""))));
      b.addEventListener("click", () => onPick(p.id));
      li.appendChild(b);
      list.appendChild(li);
    }
    if (!hits.length) list.appendChild(el("li", "kin-none", "No one by that name."));
  });
  wrap.append(label, input, list);
  return wrap;
}

function store(id: string | null): void {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    // Private windows refuse storage; the finder still works for this visit.
  }
}

function saved(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function render(box: HTMLElement, target: string, people: People, me: string | null): void {
  box.textContent = "";
  const you = me ? people.get(me) : undefined;
  if (!me || !you) {
    box.appendChild(
      picker(people, (id) => {
        store(id);
        render(box, target, people, id);
      }),
    );
    return;
  }
  const head = el("p", "kin-me");
  head.appendChild(document.createTextNode("You: "));
  head.appendChild(el("b", null, you.n));
  const change = el("button", "kin-change", "Change");
  change.type = "button";
  change.addEventListener("click", () => {
    store(null);
    render(box, target, people, null);
    document.getElementById("kin-input")?.focus();
  });
  head.appendChild(document.createTextNode(" "));
  head.appendChild(change);
  box.appendChild(head);
  box.appendChild(explain(people, me, target));
}

const box = document.getElementById("kin");
if (box) {
  const target = box.dataset["person"] ?? "";
  fetch(root + "people/people.json")
    .then((r) => (r.ok ? (r.json() as Promise<PersonEntry[]>) : Promise.reject(new Error(String(r.status)))))
    .then((list) => render(box, target, new Map(list.map((p) => [p.id, p])), saved()))
    .catch(() => {
      box.textContent = "The relationship finder could not load.";
    });
}
