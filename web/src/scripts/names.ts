// names.js: publishes the search key as window.nameKey, for the scripts and inline page code
// that still read it from there (a family's hand-written search page, for one).
import { nameKey } from "./name-key.ts";

window.nameKey = nameKey;
