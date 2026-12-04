// The chart's colours and type. Country colours are eight fixed slots (validated for colour
// blindness against the light and dark page backgrounds); slot 8 is "other or not placed".

const LIGHT = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#a2a9b1"];
const DARK = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#6b7178"];

const slots = (colours: readonly string[]): string =>
  colours.map((c, i) => `--ll-c${i}:${c};`).join("");

/** The rules every chart uses, reading the colours from custom properties. */
const RULES = `
.ll text{font-family:var(--serif,Georgia,serif);fill:var(--ll-text)}
.ll .bar{rx:inherit}
${LIGHT.map((_, i) => `.ll .c${i}{fill:var(--ll-c${i})}`).join("")}
.ll .grid{stroke:var(--ll-rule);stroke-width:.4;stroke-dasharray:2 3}
.ll .grid.major{stroke-dasharray:none;stroke-width:.5}
.ll .axis,.ll .era-years,.ll .muted,.ll .subtitle{fill:var(--ll-muted)}
.ll .era{fill:var(--ll-era);stroke:var(--ll-era-edge);stroke-width:.5}
.ll .era-title,.ll .line-label,.ll .title,.ll .event-title,.ll .callout-title{font-weight:600}
.ll .line-label.living{font-style:italic;font-weight:400}
.ll .bracket{fill:none;stroke:var(--ll-muted);stroke-width:.8}
.ll .leader{fill:none;stroke:var(--ll-muted);stroke-width:.4;stroke-dasharray:1.5 2}
.ll .link{fill:none;stroke:var(--ll-link);stroke-width:.9;opacity:.75}
.ll .link.supported{stroke-dasharray:4 1.5}
.ll .link.traditional{stroke-dasharray:2 2;opacity:.6}
.ll .link.open{stroke-dasharray:.8 2;opacity:.5}
.ll .link.again{stroke:var(--ll-again);stroke-dasharray:1 2.5;opacity:.9}
.ll .voyage{fill:none;stroke:var(--ll-voyage);stroke-width:1.1;stroke-dasharray:1.6 1.6}
.ll .voyage-dot{fill:var(--ll-bg);stroke:var(--ll-voyage);stroke-width:1}
.ll .arrow{fill:none;stroke:var(--ll-text);stroke-width:.8}
.ll .moment{fill:var(--ll-bg);stroke:var(--ll-text);stroke-width:.6}
.ll .moment.military,.ll .moment.family{fill:var(--ll-voyage)}
.ll .event-tick{stroke:var(--ll-voyage);stroke-width:.8}
.ll .callout-bg{fill:var(--ll-bg);opacity:.92}
.ll .ship-leader{stroke:var(--ll-voyage);stroke-dasharray:1 1.5}
.ll .frame{fill:none;stroke:var(--ll-rule);stroke-width:.6}
.ll .name{fill:var(--ll-text)}
.ll .detail,.ll .callout-note,.ll .era-note{fill:var(--ll-muted)}
.ll a:hover .bar{filter:brightness(.8)}
`;

const lightVars = `--ll-text:#202122;--ll-muted:#54595d;--ll-rule:#a2a9b1;--ll-bg:#ffffff;--ll-era:rgba(214,190,140,.22);--ll-era-edge:rgba(160,130,70,.35);--ll-link:#54595d;--ll-again:#6a4ce2;--ll-voyage:#b8452e;--ll-era-text:#7a5a1e;${slots(LIGHT)}`;
const darkVars = `--ll-text:#eaecf0;--ll-muted:#a2a9b1;--ll-rule:#54595d;--ll-bg:#101418;--ll-era:rgba(214,190,140,.13);--ll-era-edge:rgba(214,190,140,.3);--ll-link:#a2a9b1;--ll-again:#9887ef;--ll-voyage:#eb7a5e;--ll-era-text:#e0c58c;${slots(DARK)}`;

/** For the page: light, dark by preference, and the site's theme switch. Labels marked `keep`
 * grow as the chart zooms out so they stay at least 11 px on screen (`--ll-px` is screen pixels
 * per chart unit, set by the zoom script). */
export const CHART_CSS = `
.ll .keep{font-size:max(calc(var(--fs) * 1px), calc(11px / var(--ll-px, 1000)));paint-order:stroke;stroke:var(--ll-bg);stroke-width:calc(3px / var(--ll-px, 1));stroke-linejoin:round}
.ll .band-label{font-weight:600;font-style:italic;fill:var(--ll-era-text)}
.ll[data-zoomed] .band-label{display:none}
.ll:not([data-zoomed]) .near{display:none}
.ll .line-label.hidden{visibility:hidden}
.ll{${lightVars}}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .ll{${darkVars}}}
:root[data-theme="dark"] .ll{${darkVars}}
${RULES}`;

/** For a printed poster: light only. */
export const POSTER_CSS = `svg{${lightVars}}${RULES.replaceAll(".ll ", "").replace(".ll text", "text")}
svg{background:#fff}`;
