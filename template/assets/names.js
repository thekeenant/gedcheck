// Built from web/src/scripts/names.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/name-key.ts
	function nameKey(text) {
		return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ø/g, "o").replace(/æ/g, "e").split(/[^a-z0-9]+/).filter(Boolean).map((word) => word.replace(/q/g, "k").replace(/c/g, "k").replace(/w/g, "v").replace(/ph/g, "f").replace(/(.)h/g, "$1").replace(/ei/g, "e").replace(/mps/g, "ms").replace(/(.)\1+/g, "$1").replace(/([ln])d$/, "$1")).join(" ");
	}
	// src/scripts/names.ts
	window.nameKey = nameKey;
})();
