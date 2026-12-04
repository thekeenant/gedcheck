// Built from web/src/scripts/places.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/name-key.ts
	function nameKey(text) {
		return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ø/g, "o").replace(/æ/g, "e").split(/[^a-z0-9]+/).filter(Boolean).map((word) => word.replace(/q/g, "k").replace(/c/g, "k").replace(/w/g, "v").replace(/ph/g, "f").replace(/(.)h/g, "$1").replace(/ei/g, "e").replace(/mps/g, "ms").replace(/(.)\1+/g, "$1").replace(/([ln])d$/, "$1")).join(" ");
	}
	// src/scripts/places.ts
	var input = document.querySelector("#place-filter");
	var count = document.getElementById("place-count");
	var places = [...document.querySelectorAll("details.place")];
	var named = places.map((d) => [d, nameKey(d.querySelector(".place-name")?.textContent ?? "")]);
	/** The enclosing place of a place in the list. */
	var outer = (d) => d.parentElement?.closest("details.place") ?? null;
	function openTo(el) {
		for (let d = el; d; d = outer(d)) if (d instanceof HTMLDetailsElement) d.open = true;
	}
	function fromHash() {
		const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
		if (target) {
			openTo(target);
			target.scrollIntoView();
		}
	}
	window.addEventListener("hashchange", fromHash);
	fromHash();
	if (input && count) input.addEventListener("input", () => {
		const words = nameKey(input.value).split(" ").filter(Boolean);
		if (!words.length) {
			for (const d of places) {
				d.hidden = false;
				d.open = false;
			}
			count.hidden = true;
			return;
		}
		const hits = named.filter(([, k]) => words.every((w) => k.includes(w))).map(([d]) => d);
		const keep = /* @__PURE__ */ new Set();
		for (const d of hits) {
			for (let a = d; a; a = outer(a)) keep.add(a);
			for (const c of d.querySelectorAll("details.place")) keep.add(c);
		}
		for (const d of places) {
			d.hidden = !keep.has(d);
			d.open = keep.has(d) && !hits.includes(d) ? true : hits.includes(d);
		}
		count.textContent = hits.length ? `${hits.length} place${hits.length === 1 ? "" : "s"}` : "No place by that name";
		count.hidden = false;
	});
})();
