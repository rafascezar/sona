import {escapeHTML as esc} from './core.js';

// Publication logos.
//
// To add one, give the publication's name as Sona shows it (the article's source), any other names it
// goes by, the web domains its articles come from, and its logos:
//   wordmark  the wide logo, used in the reader, on shelf headings and at the top of the publication sheet
//   icon      a square mark, used in Import's "Your sources" (optional; without it Sona draws a monogram)
// A logo is either SVG markup (paste the file's <svg>…</svg>; fills of currentColor follow the app's text
// colour, so one file works on the dark background) or an image URL / data: URL for PNGs, which read best
// as white or light versions. A publication without a logo keeps its name set as text.
export const PUBLICATIONS = [
  {name: 'Compact', aliases: ['Compact Magazine'], domains: ['compactmag.com'], site: 'https://www.compactmag.com/', wordmark: '', icon: ''},
];

const norm = s => String(s || '').trim().toLowerCase();
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

// Match by name or alias first, then by the article's web address.
export function findPublication(source, url = '', list = PUBLICATIONS) {
  const n = norm(source), h = host(url);
  return list.find(p => norm(p.name) === n || (p.aliases || []).some(a => norm(a) === n))
    || (h ? list.find(p => (p.domains || []).some(d => h === d || h.endsWith('.' + d))) : null)
    || null;
}

// Inline SVG without scripts, event handlers or a fixed size, so CSS sizes it.
function cleanSvg(svg) {
  return String(svg)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/<svg\b([^>]*)>/i, (m, attrs) => '<svg' + attrs.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '') + ' aria-hidden="true" focusable="false">');
}

function logo(src, label, cls) {
  if (!src) return '';
  if (/^\s*<svg[\s>]/i.test(src)) return `<span class="pub-logo ${cls}" role="img" aria-label="${esc(label)}">${cleanSvg(src)}</span>`;
  if (/^(https:\/\/|\/(?!\/)|data:image\/(png|jpeg|webp|svg\+xml)[;,])/i.test(src)) return `<img class="pub-logo ${cls}" src="${esc(src)}" alt="${esc(label)}" decoding="async">`;
  return '';
}

export const hasLogo = (source, url = '', list) => !!logo(findPublication(source, url, list)?.wordmark, '', '');

// The publication's wordmark, or its name as text when there's no logo.
export function wordmark(source, url = '', {cls = '', list} = {}) {
  const p = findPublication(source, url, list), name = String(source || p?.name || '').trim();
  if (!name) return '';
  return logo(p?.wordmark, name, ('pub-wordmark ' + cls).trim()) || `<span class="pub-name ${cls}">${esc(name)}</span>`;
}

// A square mark: the publication's icon, or a monogram of its first letter.
export function pubIcon(source, url = '', {list} = {}) {
  const p = findPublication(source, url, list), name = String(source || p?.name || '').trim();
  return logo(p?.icon, name, 'pub-icon') || `<span class="pub-monogram" aria-hidden="true">${esc(name.replace(/^the\s+/i, '').charAt(0).toUpperCase() || '·')}</span>`;
}

// Where "open the site" goes: the listed homepage, else the article's own site.
export function siteOf(source, url = '', list) {
  const p = findPublication(source, url, list);
  if (p?.site) return p.site;
  try { return new URL(url).origin + '/'; } catch { return ''; }
}
