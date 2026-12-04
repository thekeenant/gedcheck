// Built from web/src/scripts/theme.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/theme.ts
	var KEY = "family-history-theme";
	var ORDER = [
		"auto",
		"light",
		"dark"
	];
	var LABEL = {
		auto: "Theme: auto",
		light: "Theme: light",
		dark: "Theme: dark"
	};
	var isMode = (v) => ORDER.some((m) => m === v);
	function read() {
		try {
			const v = localStorage.getItem(KEY);
			return isMode(v) ? v : "auto";
		} catch {
			return "auto";
		}
	}
	function apply(mode) {
		if (mode === "auto") document.documentElement.removeAttribute("data-theme");
		else document.documentElement.dataset["theme"] = mode;
	}
	apply(read());
	document.addEventListener("DOMContentLoaded", () => {
		const button = document.getElementById("theme");
		if (!button) return;
		const show = (mode) => {
			button.textContent = LABEL[mode];
			button.setAttribute("aria-label", LABEL[mode] + ". Change theme");
		};
		show(read());
		button.addEventListener("click", () => {
			const next = ORDER[(ORDER.indexOf(read()) + 1) % ORDER.length] ?? "auto";
			try {
				localStorage.setItem(KEY, next);
			} catch {}
			apply(next);
			show(next);
		});
	});
})();
