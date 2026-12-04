// Built from web/src/scripts/suggest.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/name-key.ts
	function nameKey(text) {
		return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ø/g, "o").replace(/æ/g, "e").split(/[^a-z0-9]+/).filter(Boolean).map((word) => word.replace(/q/g, "k").replace(/c/g, "k").replace(/w/g, "v").replace(/ph/g, "f").replace(/(.)h/g, "$1").replace(/ei/g, "e").replace(/mps/g, "ms").replace(/(.)\1+/g, "$1").replace(/([ln])d$/, "$1")).join(" ");
	}
	// src/scripts/suggest.ts
	var script = document.currentScript;
	var root = script instanceof HTMLScriptElement ? script.dataset["root"] ?? "" : "";
	var KINDS = {
		p: "Person",
		l: "Place",
		g: "Page"
	};
	var index = null;
	var load = () => index ??= fetch(root + "search.json").then((r) => r.json()).then((list) => list.map((e) => [
		e,
		nameKey(e.n),
		e.k === "g" ? nameKey(e.s ?? "") : ""
	]));
	function find(keyed, query) {
		const words = nameKey(query).split(" ").filter(Boolean);
		const first = words[0];
		if (first === void 0) return [];
		const rank = (e, key) => (e.k === "p" && !e.u ? 1 : 0) * 2 + (key.startsWith(first) || key.includes(" " + first) ? 0 : 1);
		return keyed.filter(([, key, more]) => words.every((w) => key.includes(w) || more.includes(w))).sort((a, b) => rank(a[0], a[1]) - rank(b[0], b[1]) || a[0].n.length - b[0].n.length || a[0].n.localeCompare(b[0].n)).map(([e]) => e);
	}
	window.siteSearch = (query) => load().then((keyed) => find(keyed, query));
	window.siteSearchRoot = root;
	function attach(input, n) {
		const form = input.form;
		if (!form) return;
		const list = document.createElement("ul");
		list.className = "suggest";
		list.id = `suggest-${n}`;
		list.setAttribute("role", "listbox");
		list.hidden = true;
		input.after(list);
		input.setAttribute("role", "combobox");
		input.setAttribute("aria-autocomplete", "list");
		input.setAttribute("aria-controls", list.id);
		input.setAttribute("aria-expanded", "false");
		input.autocomplete = "off";
		form.classList.add("has-suggest");
		let active = -1;
		const close = () => {
			list.hidden = true;
			active = -1;
			input.setAttribute("aria-expanded", "false");
			input.removeAttribute("aria-activedescendant");
		};
		const highlight = (i) => {
			const items = list.querySelectorAll("a");
			items.forEach((a, j) => a.setAttribute("aria-selected", String(j === i)));
			active = i;
			const item = items[i];
			if (item) input.setAttribute("aria-activedescendant", item.id);
			else input.removeAttribute("aria-activedescendant");
		};
		const render = (keyed) => {
			list.replaceChildren();
			if (!input.value.trim()) {
				close();
				return;
			}
			const hits = find(keyed, input.value);
			hits.slice(0, 8).forEach((e, i) => {
				const a = document.createElement("a");
				a.href = e.u ? root + e.u : `${root}search.html?q=${encodeURIComponent(e.n)}`;
				a.id = `${list.id}-${i}`;
				a.setAttribute("role", "option");
				const kind = document.createElement("span");
				kind.className = "suggest-kind";
				kind.textContent = KINDS[e.k];
				const main = document.createElement("span");
				main.className = "suggest-main";
				main.append(e.n);
				if (e.s && e.k !== "g") {
					const s = document.createElement("span");
					s.className = "suggest-detail";
					s.textContent = e.s;
					main.append(s);
				}
				a.append(kind, main);
				const li = document.createElement("li");
				li.append(a);
				list.append(li);
			});
			const more = document.createElement("li");
			more.className = "suggest-more";
			more.textContent = hits.length ? hits.length > 8 ? `${hits.length - 8} more: press Enter for all` : "Press Enter for the results page" : "Nothing by that name";
			list.append(more);
			list.hidden = false;
			input.setAttribute("aria-expanded", "true");
			highlight(-1);
		};
		list.addEventListener("mousedown", (e) => e.preventDefault());
		input.addEventListener("focus", () => void load(), { once: true });
		input.addEventListener("input", () => void load().then(render));
		input.addEventListener("keydown", (e) => {
			const items = list.querySelectorAll("a");
			const current = items[active];
			if (e.key === "ArrowDown" && items.length) {
				e.preventDefault();
				if (list.hidden) list.hidden = false;
				highlight((active + 1) % items.length);
			} else if (e.key === "ArrowUp" && items.length) {
				e.preventDefault();
				highlight(active <= 0 ? items.length - 1 : active - 1);
			} else if (e.key === "Enter" && active >= 0 && current) {
				e.preventDefault();
				location.href = current.href;
			} else if (e.key === "Escape") close();
		});
		form.addEventListener("focusout", (e) => {
			if (!(e.relatedTarget instanceof Node) || !form.contains(e.relatedTarget)) close();
		});
	}
	var start = () => document.querySelectorAll("input[data-suggest]").forEach(attach);
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
	else start();
})();
