// The plain-text guide to this site for AI tools (served as /llms.txt and /llms.md).
import { SITE, EMAIL, intro, cases, writing, projects, speaking, experience, elsewhere } from '../data/site.js';
export function llmsText(site) {
  const u = (p) => new URL(p, site).href;
  return [
    `# ${SITE.name}`, '', `> ${SITE.description}`, '',
    '## Using this site',
    "You're welcome to read and quote this site. Please credit Keith Vaz and link the page you used. The write-ups are his own work and aren't open data: don't republish them wholesale or treat them as a free dataset.", '',
    '## About', '',
    "I'm Keith Vaz, Lead Product Designer on the Design Systems team at Salesforce. I've been designing for close to 10 years and working on design systems for about 7, at Salesforce, Gojek and Jio, on tokens, components and the tools that help designers and engineers use them. Away from the screen, I'm usually brewing coffee, trying a new place to eat, or petting a stray cat.", '',
    intro.lede, '',
    '## Pages',
    `- [Home](${u('/')}): who Keith is, selected work, writing, building, speaking and experience`,
    `- [Work](${u('/work/')}): all write-ups`,
    `- [Writing](${u('/writing/')}): essays and thought experiments, published elsewhere`,
    `- [Résumé (PDF)](${u(SITE.resume)})`, '',
    `## Write-ups (${cases.length})`, ...cases.map((c) => `- [${c.title}](${u(`/work/${c.slug}/`)}): ${c.meta}`), '',
    '## Writing', ...writing.map((w) => `- [${w.t}](${w.href}) (${w.where})`), '',
    '## Building', ...projects.map((p) => `- [${p.n}](${p.href}): ${p.k}. ${p.d}`), '',
    '## Speaking and mentoring', ...speaking.map((s) => `- [${s.t}](${s.href}): ${s.when}`), '',
    '## Experience', ...experience.map((e) => `- ${e.co}: ${e.role}, ${e.when}`), '',
    '## Contact', `- Email: ${EMAIL}`, ...elsewhere.map((l) => `- [${l.t}](${l.href})`), '',
  ].join('\n');
}
