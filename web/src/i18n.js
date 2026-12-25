import { ui } from './lang/ui.js';
import nl from './lang/nl.txt';
import de from './lang/de.txt';

// English texts live with each map. Other languages are in lang/, one line per place or sight:
//   # id|Name|Tagline|left=Road name;right=Road name
//   sight-id|Name|Information
const read = (text) => {
  const places = new Map(), sights = new Map();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const [id, name, info, roads = ''] = line.replace(/^# /, '').split('|');
    if (line[0] === '#') places.set(id, { name, info, roads: Object.fromEntries(roads.split(';').filter(Boolean).map((r) => r.split('='))) });
    else sights.set(id, { name, info });
  }
  return { places, sights };
};
const texts = { nl: read(nl), de: read(de) };

export const languages = Object.keys(ui);
let lang = 'en';
export const language = () => lang;
export const t = (key, fill = {}) => (ui[lang][key] ?? ui.en[key]).replace(/\{(\w+)\}/g, (_, k) => fill[k]);
/** The first language of the phone that the game speaks. */
export const phoneLanguage = () => (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2).toLowerCase()).find((l) => ui[l]) ?? 'en';

const english = new Map();
/** Switches every name and fact in `locations`. Rebuild the map afterwards, because its signs carry names too. */
export function setLanguage(code, locations) {
  lang = ui[code] ? code : 'en';
  document.documentElement.lang = lang;
  for (const l of locations) {
    if (!english.has(l.id)) english.set(l.id, {
      name: l.name, info: l.tagline, sights: l.sights.map((s) => ({ name: s.name, info: s.fact })),
      // Many roads are named after the country or a sight, and follow its translation.
      roads: l.segments.map((s) => ({ name: s.name, sight: l.sights.findIndex((q) => q.name === s.name) })),
    });
    const en = english.get(l.id), place = texts[lang]?.places.get(l.id);
    l.name = place?.name ?? en.name; l.tagline = place?.info ?? en.info;
    l.sights.forEach((s, i) => { const own = texts[lang]?.sights.get(s.id) ?? en.sights[i]; s.name = own.name; s.fact = own.info; });
    l.segments.forEach((s, i) => { const { name, sight } = en.roads[i]; s.name = place?.roads[s.id] ?? (name === en.name ? l.name : sight >= 0 ? l.sights[sight].name : name); });
  }
}
