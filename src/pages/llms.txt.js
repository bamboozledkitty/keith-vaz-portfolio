import { SITE, intro, cases, writing, projects, speaking, experience, elsewhere } from '../data/site.js';
export function GET({ site }) {
  const u = (p) => new URL(p, site).href;
  const lines = [
    `# ${SITE.name}`, '', `> ${SITE.description}`, '', intro.lede, '',
    '## Case studies', ...cases.map((c) => `- [${c.title}](${u(`/work/${c.slug}/`)}): ${c.meta}`), '',
    '## Writing', ...writing.map((w) => `- [${w.t}](${w.href})`), '',
    '## Building', ...projects.map((p) => `- [${p.n}](${p.href}): ${p.k}. ${p.d}`), '',
    '## Speaking and mentoring', ...speaking.map((s) => `- [${s.t}](${s.href}): ${s.when}`), '',
    '## Experience', ...experience.map((e) => `- ${e.co}: ${e.role}, ${e.when}`), '',
    '## Elsewhere', `- [Résumé (PDF)](${u(SITE.resume)})`, ...elsewhere.map((l) => `- [${l.t}](${l.href})`), '',
  ];
  return new Response(lines.join('\n'));
}
