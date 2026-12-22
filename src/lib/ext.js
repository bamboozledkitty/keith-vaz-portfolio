// A title for a link that leaves the site: its last word and a small arrow never wrap apart.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ARROW = '<svg class="ext" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.5l5-5M3.5 2.5h4v4"/></svg>';
export function extTitle(t) {
  const s = esc(t).trim(), i = s.lastIndexOf(' ');
  return i < 0 ? `<span class="nw">${s}${ARROW}</span>` : `${s.slice(0, i + 1)}<span class="nw">${s.slice(i + 1)}${ARROW}</span>`;
}
