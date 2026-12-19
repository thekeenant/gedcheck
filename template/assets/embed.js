// Built from web/src/scripts/embed.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/embed.ts
	var params = new URLSearchParams(location.search);
	var theme = params.get("theme");
	if (theme === "light" || theme === "dark") document.documentElement.dataset["theme"] = theme;
	var person = params.get("person") ?? "";
	document.addEventListener("click", (e) => {
		const link = e.target instanceof Element ? e.target.closest("a") : null;
		const href = link?.getAttribute("href") ?? link?.getAttribute("xlink:href");
		if (!href || href.startsWith("#") || e.defaultPrevented) return;
		e.preventDefault();
		window.open(new URL(href, location.href).href, "_blank", "noopener");
	});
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
