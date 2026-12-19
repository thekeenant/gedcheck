// Built from web/src/scripts/embed.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/embed.ts
	var params = new URLSearchParams(location.search);
	var theme = params.get("theme");
	if (theme === "light" || theme === "dark") document.documentElement.dataset["theme"] = theme;
	var person = params.get("person") ?? "";
	document.addEventListener("DOMContentLoaded", () => {
		const from = document.getElementById("from");
		if (from instanceof HTMLAnchorElement && /^[A-Za-z0-9_-]{1,64}$/.test(person)) from.href = new URL(`../people/${person}.html`, location.href).href;
		if (window.parent === window) return;
		const post = () => {
			window.parent.postMessage({
				gedcheckEmbed: "fan",
				person,
				height: document.documentElement.scrollHeight
			}, "*");
		};
		new ResizeObserver(post).observe(document.body);
	});
})();
