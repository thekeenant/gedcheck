// Built from web/src/scripts/family.ts by `npm run build:assets`. Do not edit.
(function() {
	// src/scripts/family.ts
	var script = document.currentScript;
	var root = script instanceof HTMLScriptElement ? script.dataset["root"] ?? "" : "";
	var GENERATIONS = 5;
	var MAX_GENERATIONS = 9;
	var STRENGTH = {
		proven: 3,
		supported: 2,
		traditional: 1,
		open: 0
	};
	function svg(tag, attrs = {}) {
		const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
		for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
		return node;
	}
	async function load() {
		const r = await fetch(root + "people/people.json");
		if (!r.ok) throw new Error(String(r.status));
		const list = await r.json();
		return new Map(list.map((p) => [p.id, p]));
	}
	function ancestors(people, id, gens) {
		const out = /* @__PURE__ */ new Map([[1, {
			id,
			label: "proven"
		}]]);
		for (let n = 1; n < 2 ** gens; n++) {
			const here = out.get(n);
			const p = here && people.get(here.id);
			if (!here || !p) continue;
			for (const [link, k] of [[p.f, 0], [p.m, 1]]) {
				if (!link) continue;
				const [pid, label] = link;
				const weakest = STRENGTH[label] < STRENGTH[here.label] ? label : here.label;
				out.set(2 * n + k, {
					id: pid,
					label: n === 1 ? label : weakest
				});
			}
		}
		return out;
	}
	function arc(cx, cy, r0, r1, a0, a1) {
		const pt = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
		const [x0, y0] = pt(r1, a0);
		const [x1, y1] = pt(r1, a1);
		const [x2, y2] = pt(r0, a1);
		const [x3, y3] = pt(r0, a0);
		const large = a0 - a1 > Math.PI ? 1 : 0;
		return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
	}
	var CENTRE = 60;
	var RINGS = [
		64,
		64,
		72,
		80,
		84
	];
	var MAX_FONT = [
		15,
		14,
		13,
		12,
		11,
		10
	];
	var MIN_FONT = 6;
	var DEEP_FONT = 2;
	var ringWidth = (rings, g) => rings[g - 1] ?? rings[rings.length - 1] ?? 0;
	var maxFont = (g) => MAX_FONT[g] ?? MAX_FONT[5];
	var minFont = (g) => g > 5 ? DEEP_FONT : MIN_FONT;
	function nameLines(name) {
		const words = name.split(" ");
		return words.length > 1 ? [words.slice(0, -1).join(" "), words[words.length - 1] ?? ""] : [name];
	}
	/** Given name and surname only. */
	function short(lines) {
		const [given, surname] = lines;
		return given !== void 0 && surname !== void 0 ? [given.split(" ")[0] ?? given, surname] : lines;
	}
	function drawLines(text, lines, size) {
		text.replaceChildren();
		text.style.fontSize = size + "px";
		lines.forEach((line, i) => {
			const dy = i === 0 ? `${-(lines.length - 1) * .55}em` : "1.1em";
			const span = svg("tspan", {
				x: text.getAttribute("x") ?? "",
				dy
			});
			span.textContent = line;
			text.append(span);
		});
	}
	function bestSize(text, lines, room, max, min = MIN_FONT) {
		for (let size = max; size > min; size -= size > 6 ? .5 : .25) {
			drawLines(text, lines, size);
			if (Math.max(...[...text.children].map((t) => t instanceof SVGTextContentElement ? t.getComputedTextLength() : 0)) <= room.along && lines.length * size * 1.1 <= room.across) return size;
		}
		return min;
	}
	function setOne(it, max, min) {
		const full = bestSize(it.text, it.lines, it.room, max, min);
		const size = bestSize(it.text, short(it.lines), it.room, max, min);
		if (full >= size && full > min) drawLines(it.text, it.lines, full);
		else if (size > min) drawLines(it.text, short(it.lines), size);
		else it.text.remove();
	}
	function setRing(items, max) {
		const size = Math.min(max, ...items.map((it) => bestSize(it.text, short(it.lines), it.room, max)));
		for (const it of items) {
			const full = bestSize(it.text, it.lines, it.room, size) >= size;
			drawLines(it.text, full ? it.lines : short(it.lines), size);
		}
	}
	function fanChart(people, id, mount, linkFor, gens) {
		const edge = (g) => {
			let r = CENTRE;
			for (let i = 1; i <= g; i++) r += ringWidth(RINGS, i);
			return r;
		};
		const radius = edge(gens);
		const width = 2 * radius + 4;
		const height = radius + 8;
		const cx = width / 2;
		const cy = radius + 2;
		const chart = svg("svg", {
			viewBox: `0 0 ${width} ${height}`,
			class: "fan",
			role: "img",
			"aria-label": `Fan chart of ${gens} generations of ancestors`
		});
		mount.replaceChildren(chart);
		const found = ancestors(people, id, gens);
		for (let g = 0; g <= gens; g++) {
			const count = 2 ** g;
			const ring = [];
			for (let k = 0; k < count; k++) {
				const n = count + k;
				const a0 = Math.PI - k * Math.PI / count;
				const a1 = Math.PI - (k + 1) * Math.PI / count;
				const r0 = g === 0 ? 0 : edge(g - 1);
				const r1 = edge(g);
				const who = found.get(n);
				const p = who && people.get(who.id);
				const shape = svg("path", {
					d: g === 0 ? arc(cx, cy, .01, CENTRE, Math.PI, 0) : arc(cx, cy, r0, r1, a0, a1),
					class: who && p ? "fan-" + who.label : "fan-empty"
				});
				if (!who || !p) {
					if (g === 0 || found.has(n >> 1)) chart.append(shape);
					continue;
				}
				const href = linkFor(who.id);
				const link = href === null ? svg("g") : svg("a", { href });
				const title = svg("title");
				title.textContent = p.n + (p.y ? " (" + p.y + ")" : "") + (g ? ", " + who.label : "");
				link.append(title, shape);
				chart.append(link);
				const mid = (a0 + a1) / 2;
				const rm = g === 0 ? CENTRE * .5 : (r0 + r1) / 2;
				const tx = cx + rm * Math.cos(mid);
				const ty = cy - rm * Math.sin(mid);
				const deg = mid * 180 / Math.PI;
				const turn = g === 0 ? 0 : mid > Math.PI / 2 ? 180 - deg : -deg;
				const text = svg("text", {
					x: tx,
					y: ty,
					class: g === 0 ? "fan-text fan-centre" : "fan-text",
					transform: `rotate(${turn} ${tx} ${ty})`
				});
				link.append(text);
				const room = g === 0 ? {
					along: CENTRE * 1.5,
					across: CENTRE * .8
				} : {
					along: r1 - r0 - 8,
					across: r0 * (a0 - a1) - 4
				};
				ring.push({
					text,
					lines: nameLines(p.n),
					room
				});
			}
			if (g <= 5) setRing(ring, maxFont(g));
			else for (const it of ring) setOne(it, maxFont(g), minFont(g));
		}
		return chart;
	}
	var DESC_GENERATIONS = 4;
	var MAX_DESC_GENERATIONS = 8;
	var DESC_RINGS = [
		70,
		70,
		76,
		80
	];
	function descendants(people, id, depth, path, gens) {
		const p = people.get(id);
		const node = {
			id,
			label: path,
			kids: []
		};
		if (!p || p.lv || depth === gens) return node;
		for (const fam of p.fams ?? []) for (const cid of fam.ch) {
			const c = people.get(cid);
			if (!c) continue;
			const link = c.f && c.f[0] === id ? c.f[1] : c.m && c.m[0] === id ? c.m[1] : "open";
			const label = depth === 0 ? link : STRENGTH[link] < STRENGTH[path] ? link : path;
			node.kids.push(descendants(people, cid, depth + 1, label, gens));
		}
		return node;
	}
	var weight = (n) => n.kids.length ? n.kids.reduce((a, k) => a + weight(k), 0) : 1;
	function descChart(people, id, mount, page, gens) {
		const edge = (g) => {
			let r = CENTRE;
			for (let i = 1; i <= g; i++) r += ringWidth(DESC_RINGS, i);
			return r;
		};
		const radius = edge(gens);
		const width = 2 * radius + 4;
		const height = radius + 8;
		const cx = width / 2;
		const cy = 4;
		const chart = svg("svg", {
			viewBox: `0 0 ${width} ${height}`,
			class: "fan",
			role: "img",
			"aria-label": "Sunburst chart of descendants; the list below gives the same people"
		});
		mount.replaceChildren(chart);
		const tree = descendants(people, id, 0, "proven", gens);
		const place = (node, g, t0, t1) => {
			const p = people.get(node.id);
			if (!p) return;
			const a1 = -Math.PI + Math.PI * t0;
			const a0 = -Math.PI + Math.PI * t1;
			const r0 = g === 0 ? 0 : edge(g - 1);
			const r1 = edge(g);
			const shape = svg("path", {
				d: g === 0 ? arc(cx, cy, .01, CENTRE, 0, -Math.PI) : arc(cx, cy, r0, r1, a0, a1),
				class: "fan-" + node.label
			});
			const href = page(node.id);
			const link = svg("a", href ? { href } : {});
			const title = svg("title");
			title.textContent = p.n + (p.y ? " (" + p.y + ")" : "") + (p.lv ? ", living" : "") + (g ? ", " + node.label : "");
			link.append(title, shape);
			chart.append(link);
			const mid = (a0 + a1) / 2;
			const rm = g === 0 ? CENTRE * .5 : (r0 + r1) / 2;
			const tx = cx + rm * Math.cos(mid);
			const ty = cy - rm * Math.sin(mid);
			const deg = mid * 180 / Math.PI;
			const turn = g === 0 ? 0 : Math.abs(mid) > Math.PI / 2 ? -deg - 180 : -deg;
			const room = g === 0 ? {
				along: CENTRE * 1.5,
				across: CENTRE * .8
			} : {
				along: r1 - r0 - 8,
				across: r0 * (a0 - a1) - 2
			};
			if (room.across >= minFont(g)) {
				const text = svg("text", {
					x: tx,
					y: ty,
					class: g === 0 ? "fan-text fan-centre" : "fan-text",
					transform: `rotate(${turn} ${tx} ${ty})`
				});
				link.append(text);
				setOne({
					text,
					lines: nameLines(p.n),
					room
				}, maxFont(g), minFont(g));
			}
			if (g === gens) return;
			const total = weight(node);
			let t = t0;
			for (const k of node.kids) {
				const share = (t1 - t0) * weight(k) / total;
				place(k, g + 1, t, t + share);
				t += share;
			}
		};
		place(tree, 0, 0, 1);
		const depth = (n) => n.kids.length ? 1 + Math.max(...n.kids.map(depth)) : 0;
		chart.setAttribute("viewBox", `0 0 ${width} ${edge(Math.min(depth(tree), gens)) + 8}`);
		return chart;
	}
	function zoomable(chart) {
		const [bx = 0, by = 0, bw = 0, bh = 0] = (chart.getAttribute("viewBox") ?? "0 0 0 0").split(" ").map(Number);
		let [x, y, w, h] = [
			bx,
			by,
			bw,
			bh
		];
		const apply = () => {
			chart.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
			const zoomed = w < bw - .5;
			chart.style.touchAction = zoomed ? "none" : "pan-x pan-y";
			chart.classList.toggle("fan-zoomed", zoomed);
		};
		const clamp = () => {
			w = Math.min(bw, Math.max(bw / 12, w));
			h = w * bh / bw;
			x = Math.min(bx + bw - w, Math.max(bx, x));
			y = Math.min(by + bh - h, Math.max(by, y));
		};
		const zoom = (factor, fx = .5, fy = .5) => {
			const nw = w / factor;
			x += (w - nw) * fx;
			y += (h - nw * (bh / bw)) * fy;
			w = nw;
			clamp();
			apply();
		};
		const frac = (e) => {
			const r = chart.getBoundingClientRect();
			return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
		};
		chart.addEventListener("wheel", (e) => {
			if (!e.ctrlKey && !e.metaKey) return;
			e.preventDefault();
			zoom(Math.exp(-e.deltaY * .01), ...frac(e));
		}, { passive: false });
		const down = /* @__PURE__ */ new Map();
		let moved = 0;
		let pinch = 0;
		const two = () => {
			const [a, b] = [...down.values()];
			return a && b ? [a, b] : null;
		};
		chart.addEventListener("pointerdown", (e) => {
			down.set(e.pointerId, [e.clientX, e.clientY]);
			if (down.size === 1) moved = 0;
			const pair = down.size === 2 ? two() : null;
			if (pair) pinch = Math.hypot(pair[0][0] - pair[1][0], pair[0][1] - pair[1][1]);
		});
		chart.addEventListener("pointermove", (e) => {
			const last = down.get(e.pointerId);
			if (!last) return;
			const r = chart.getBoundingClientRect();
			if (down.size === 2) {
				down.set(e.pointerId, [e.clientX, e.clientY]);
				const pair = two();
				if (!pair) return;
				const [a, b] = pair;
				const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
				if (pinch) zoom(d / pinch, ((a[0] + b[0]) / 2 - r.left) / r.width, ((a[1] + b[1]) / 2 - r.top) / r.height);
				pinch = d;
				moved += 10;
				return;
			}
			const dx = e.clientX - last[0];
			const dy = e.clientY - last[1];
			down.set(e.pointerId, [e.clientX, e.clientY]);
			if (w >= bw - .5) return;
			moved += Math.abs(dx) + Math.abs(dy);
			if (moved > 4 && !chart.hasPointerCapture(e.pointerId)) chart.setPointerCapture(e.pointerId);
			x -= dx * w / r.width;
			y -= dy * h / r.height;
			clamp();
			apply();
		});
		const up = (e) => {
			down.delete(e.pointerId);
			if (down.size < 2) pinch = 0;
		};
		chart.addEventListener("pointerup", up);
		chart.addEventListener("pointercancel", up);
		chart.addEventListener("click", (e) => {
			if (moved > 4) {
				e.preventDefault();
				e.stopPropagation();
			}
		}, true);
		apply();
		return {
			zoom,
			reset() {
				[x, y, w, h] = [
					bx,
					by,
					bw,
					bh
				];
				apply();
			}
		};
	}
	var remember = {
		get(key, fallback) {
			try {
				const v = parseInt(localStorage.getItem("fan-gens-" + key) ?? "", 10);
				return Number.isFinite(v) ? v : fallback;
			} catch {
				return fallback;
			}
		},
		set(key, v) {
			try {
				localStorage.setItem("fan-gens-" + key, String(v));
			} catch {}
		}
	};
	function button(label, title, onClick) {
		const b = document.createElement("button");
		b.type = "button";
		b.className = "fan-button";
		b.textContent = label;
		b.title = title;
		b.setAttribute("aria-label", title);
		b.addEventListener("click", onClick);
		return b;
	}
	function withTools(mount, key, start, min, max, draw) {
		let gens = Math.min(max, Math.max(min, remember.get(key, start)));
		const bar = document.createElement("div");
		bar.className = "fan-tools";
		const holder = document.createElement("div");
		holder.className = "fan-holder";
		mount.replaceChildren(bar, holder);
		const count = document.createElement("span");
		count.className = "fan-count";
		let view = null;
		const fewer = button("−", "Show one generation fewer", () => {
			gens -= 1;
			remember.set(key, gens);
			redraw();
		});
		const more = button("+", "Show one generation more", () => {
			gens += 1;
			remember.set(key, gens);
			redraw();
		});
		function redraw() {
			count.textContent = gens + (gens === 1 ? " generation" : " generations");
			fewer.disabled = gens <= min;
			more.disabled = gens >= max;
			view = zoomable(draw(holder, gens));
		}
		const group = (...nodes) => {
			const s = document.createElement("span");
			s.className = "fan-group";
			s.append(...nodes);
			return s;
		};
		bar.append(group(fewer, count, more), group(button("Zoom in", "Zoom in", () => view?.zoom(1.5)), button("Zoom out", "Zoom out", () => view?.zoom(1 / 1.5)), button("Reset", "Show the whole chart", () => view?.reset())));
		if ("requestFullscreen" in mount) bar.append(group(button("Full screen", "Show the chart full screen", () => {
			if (document.fullscreenElement) document.exitFullscreen();
			else mount.requestFullscreen().catch(() => {});
		})));
		redraw();
	}
	var fanMount = document.getElementById("fan");
	var descMount = document.getElementById("desc");
	if (fanMount || descMount) load().then((people) => {
		const page = (a) => people.get(a)?.pg ? root + "people/" + a + ".html" : null;
		const fanId = fanMount?.dataset["person"] ?? (fanMount?.hasAttribute("data-person-query") ? new URLSearchParams(location.search).get("person") ?? void 0 : void 0);
		if (fanMount && fanMount.hasAttribute("data-person-query") && (fanId === void 0 || !people.has(fanId))) fanMount.textContent = "No one with that id is on this site. Add ?person= with the id from the person's page address.";
		if (fanMount && fanId !== void 0 && people.has(fanId)) withTools(fanMount, "anc", GENERATIONS, 2, MAX_GENERATIONS, (holder, gens) => fanChart(people, fanId, holder, page, gens));
		const descId = descMount?.dataset["person"];
		if (descMount && descId !== void 0 && people.has(descId)) withTools(descMount, "desc", DESC_GENERATIONS, 1, MAX_DESC_GENERATIONS, (holder, gens) => descChart(people, descId, holder, page, gens));
	}).catch(() => {
		for (const m of [fanMount, descMount]) if (m) m.textContent = "The family data could not be loaded.";
	});
})();
