// Built from web/src/scripts/people-filter.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/name-key.ts
	function nameKey(text) {
		return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ø/g, "o").replace(/æ/g, "e").split(/[^a-z0-9]+/).filter(Boolean).map((word) => word.replace(/q/g, "k").replace(/c/g, "k").replace(/w/g, "v").replace(/ph/g, "f").replace(/(.)h/g, "$1").replace(/ei/g, "e").replace(/mps/g, "ms").replace(/(.)\1+/g, "$1").replace(/([ln])d$/, "$1")).join(" ");
	}
	// src/scripts/people-filter.ts
	var input = document.querySelector("#filter");
	var count = document.getElementById("filter-count");
	var letters = document.querySelector("main p.toc");
	var items = [...document.querySelectorAll("main ul li")].map((li) => [li, nameKey(li.textContent ?? "")]);
	var heads = [...document.querySelectorAll("main h2")];
	function run(box, counter) {
		const words = nameKey(box.value).split(" ").filter(Boolean);
		const shown = [];
		for (const [li, text] of items) {
			const hit = words.every((w) => text.includes(w));
			li.hidden = !hit;
			if (hit) shown.push(li);
		}
		for (const h of heads) {
			const list = h.nextElementSibling;
			const empty = list !== null && [...list.children].every((li) => li instanceof HTMLElement && li.hidden);
			h.hidden = empty;
			if (list instanceof HTMLElement) list.hidden = empty;
		}
		if (letters) letters.hidden = words.length > 0;
		counter.hidden = words.length === 0;
		counter.textContent = shown.length === 1 ? "1 person found" : `${shown.length} people found`;
		return shown;
	}
	if (input && count) {
		input.addEventListener("input", () => run(input, count));
		const q = new URLSearchParams(location.search).get("q");
		if (q) {
			input.value = q;
			const shown = run(input, count);
			const link = shown.length === 1 ? shown[0]?.querySelector("a") : null;
			if (link) location.replace(link.href);
		}
	}
})();
