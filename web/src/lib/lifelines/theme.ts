// The chart's colours and type. Country colours are eight fixed slots (validated for colour
// blindness against the light and dark page backgrounds); slot 8 is "other or not placed".

const LIGHT = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#a2a9b1"];
// Dark: muted, so a screen of bars is calm on a dark page.
const DARK = ["#4f80b8", "#bf6a43", "#3a917f", "#ad8a42", "#b3678b", "#46904f", "#8a82c2", "#666c73"];

const slots = (colours: readonly string[]): string =>
  colours.map((c, i) => `--ll-c${i}:${c};`).join("");

/** The rules every chart uses, reading the colours from custom properties. */
const RULES = `
.ll text{font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;fill:var(--ll-text)}
.ll .bar{rx:inherit}
${LIGHT.map((_, i) => `.ll .c${i}{fill:var(--ll-c${i})}`).join("")}
.ll .grid{stroke:var(--ll-rule);stroke-width:.4;stroke-dasharray:2 3}
.ll .grid.major{stroke-dasharray:none;stroke-width:.5}
.ll .axis,.ll .era-years,.ll .muted,.ll .subtitle{fill:var(--ll-muted)}
.ll .era{fill:var(--ll-era)}
.ll .era-edge{fill:none;stroke:var(--ll-era-edge);stroke-width:.6;vector-effect:non-scaling-stroke}
.ll .era.pulse{animation:ll-pulse 1.5s ease-out}
@keyframes ll-pulse{0%{fill:var(--ll-era-strong);opacity:.7}100%{fill:var(--ll-era-hl);opacity:1}}
.ll .link{vector-effect:non-scaling-stroke}
.ll.era-focus .person{opacity:.35}
.ll.era-focus .person.reached{opacity:1;filter:drop-shadow(0 0 2px var(--ll-voyage))}
.ll .era-title,.ll .line-label,.ll .title,.ll .event-title,.ll .callout-title{font-weight:600}
.ll .line-label.living{font-style:italic;font-weight:400}
.ll .bracket{fill:none;stroke:var(--ll-muted);stroke-width:.8}
.ll .leader{fill:none;stroke:var(--ll-muted);stroke-width:.4;stroke-dasharray:1.5 2}
.ll .link{fill:none;stroke:var(--ll-link);stroke-width:.9;opacity:.75}
.ll .link.supported{stroke-dasharray:4 1.5}
.ll .link.traditional{stroke-dasharray:2 2;opacity:.6}
.ll .link.open{stroke-dasharray:.8 2;opacity:.5}
.ll .link.again{stroke:var(--ll-again);stroke-dasharray:1 2.5;opacity:.9}
.ll .voyage-mark path{fill:var(--ll-bg);stroke:var(--ll-voyage);stroke-width:.9;stroke-linejoin:round}
.ll .era.hl,.ll .event-line.hl{fill:var(--ll-era-hl);stroke:var(--ll-voyage);stroke-width:1.2}
.ll .arrow{fill:none;stroke:var(--ll-text);stroke-width:.8}
.ll .moment{fill:var(--ll-bg);stroke:var(--ll-text);stroke-width:.6}
.ll .moment.military,.ll .moment.family{fill:var(--ll-voyage)}
.ll .moment.land rect{fill:#c9b37a;stroke:#5c4a1c}
.ll .moment .furrow{fill:none;stroke:#5c4a1c;stroke-width:.5}
.ll .event-line{stroke:var(--ll-voyage);stroke-width:1;stroke-opacity:.55;vector-effect:non-scaling-stroke}
.ll .event-line.hl{stroke-opacity:1;stroke-width:2}
.ll .callout-bg{fill:var(--ll-bg);opacity:.92}
.ll .ship-leader{stroke:var(--ll-voyage);stroke-dasharray:1 1.5}
.ll .frame{fill:none;stroke:var(--ll-rule);stroke-width:.6}
.ll .name{fill:var(--ll-text)}
.ll .detail,.ll .callout-note,.ll .era-note{fill:var(--ll-muted)}
.ll .name,.ll .line-label{font-weight:600}
.ll a:hover .bar{filter:brightness(.8)}
`;

const lightVars = `--ll-text:#202122;--ll-muted:#3f4347;--ll-rule:#a2a9b1;--ll-bg:#ffffff;--ll-era:rgba(214,190,140,.08);--ll-era-edge:rgba(160,130,70,.22);--ll-watermark:#cdcecf;--ll-era-hl:rgba(214,170,90,.38);--ll-era-strong:#c9a868;--ll-link:#54595d;--ll-again:#6a4ce2;--ll-voyage:#b8452e;--ll-era-text:#7a5a1e;${slots(LIGHT)}`;
const darkVars = `--ll-text:#f1f2f4;--ll-muted:#c8ccd1;--ll-rule:#54595d;--ll-bg:#101418;--ll-era:rgba(214,190,140,.04);--ll-era-edge:rgba(214,190,140,.14);--ll-watermark:#363a40;--ll-era-hl:rgba(214,190,140,.3);--ll-era-strong:#9c8150;--ll-link:#a2a9b1;--ll-again:#9887ef;--ll-voyage:#eb7a5e;--ll-era-text:#e0c58c;${slots(DARK)}`;

/** For the page: light, dark by preference, and the site's theme switch. The page's text is
 * HTML over the drawing (lifelines.astro), so the drawing itself carries no words. */
export const CHART_CSS = `
.ll,.ll-app{${lightVars}}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) :is(.ll,.ll-app){${darkVars}}}
:root[data-theme="dark"] :is(.ll,.ll-app){${darkVars}}
${RULES}`;

/** For a printed poster: light only. */
export const POSTER_CSS = `svg{${lightVars}}${RULES.replaceAll(".ll ", "").replace(".ll text", "text")}
svg{background:#fff}`;
