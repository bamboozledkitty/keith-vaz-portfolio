// All the site's words and links that aren't inside a write-up.
// Write-up text lives in src/content/work/<slug>.html.

export const EMAIL = 'hello@keithvaz.xyz';
export const SITE = {
  role: 'Lead Product Designer, Design Systems',
  name: 'Keith Vaz',
  description: 'I design the building blocks behind big products, the parts nobody notices but everyone relies on.',
  url: 'https://keithvaz.xyz',
  resume: '/resume.pdf',
};

export const intro = {
  role: 'Lead Product Designer, Design Systems at Salesforce', // grey line above the headline, his pick 20 Dec (board D17)
  title: 'A human in love with systems, innovating and automating.',
  lede: 'I’m Keith. I design the building blocks behind big products, the parts nobody notices but everyone relies on. I untangle messy, complex things with equal parts logic and creativity. Off the clock I’m dialling in pour-overs, learning to bake bread (results vary), befriending every cat that lets me, and losing whole evenings to open-world games and shiny new tech.',
};

// Order = order on Work and Home (Impact first, his pick 18 Dec)
export const cases = [
  { slug: 'design-systems-impact', title: 'Quantifying design systems impact', meta: 'Gojek, 7 months', cover: 'cover-impact', res: '99.9% faster updates' },
  { slug: 'color-tokens', title: 'Expanding color tokens at Gojek', meta: 'Gojek, 14 months', cover: 'cover-tokens', res: '75% faster new colors' },
  { slug: 'permission-patterns', title: 'Standardizing system permission patterns', meta: 'Gojek, 2 months', cover: 'cover-permissions' },
  { slug: 'unified-accounts', title: 'Unifying Gojek and Tokopedia user accounts', meta: 'Gojek', cover: 'cover-accounts', res: '22M+ accounts linked' },
  { slug: 'accessibility-menu', title: 'Accessibility menu for Gojek', meta: 'Gojek', cover: 'cover-a11y' },
  { slug: 'design-patterns', title: 'Introducing design patterns at Gojek', meta: 'Gojek, about 6 months', cover: 'cover-patterns' },
  { slug: 'color-grading-plugin', title: 'Accessible color grading with a Figma plugin', meta: 'Gojek', cover: 'cover-plugin' },
];
export const workLede = 'Write-ups from my design systems work';

export const writing = [
  { t: 'AI Broke Your Job Title ‘Moat.’ What Happens Now?', where: 'Salesforce', href: 'https://www.salesforce.com/blog/ai-redefine-job-title/' },
  { t: 'Rethinking AI: The Overdue Upgrade to Humanity', where: 'Medium', href: 'https://keithvaz.medium.com/rethinking-ai-the-overdue-upgrade-to-humanity-bc4e98782a99' },
  { t: 'Ride-hailing bidding models: a ticking time bomb', where: 'Medium', href: 'https://keithvaz.medium.com/the-hidden-costs-of-ride-hailing-bidding-models-a-ticking-time-bomb-29f32920daa0' },
  { t: 'What if time zones were countries', where: 'Medium', href: 'https://keithvaz.medium.com/what-if-time-zones-were-countries-a-thought-experiment-cdbfcca498c9' },
  { t: 'Fair(er) promotions with a transparent, logic-based System', where: 'Medium', href: 'https://keithvaz.medium.com/fair-er-promotions-with-a-transparent-logic-based-system-b1b0b1d4570b' },
  { t: 'Unfair LLM Pricing', where: 'LinkedIn', href: 'https://www.linkedin.com/posts/keeithvaz_ai-llm-pricing-activity-7165287698524557312-5_tY/' },
  { t: 'The ‘AI assistant dream’ we are still far from…', where: 'Medium', href: 'https://keithvaz.medium.com/the-ai-assistant-dream-we-are-still-far-from-ed94ba0d1e4e' },
  { t: 'Reimagining Governance: The Potential of a Kanban Board System', where: 'Medium', href: 'https://keithvaz.medium.com/reimagining-governance-the-potential-of-a-kanban-board-system-e64c6b622ffb' },
  { t: 'Do Founder-Led Nations & Organizations Outperform the Rest?', where: 'Medium', href: 'https://keithvaz.medium.com/the-founders-dilemma-why-visionary-leaders-are-vital-for-nations-and-corporations-fb381c883484' },
  { t: 'App Store Anarchy: A User’s Perspective', where: 'Medium', href: 'https://keithvaz.medium.com/if-you-cant-change-the-app-store-make-one-c01ccf50619c' },
  { t: 'Why People Avoid Taxes', where: 'Perplexity', href: 'https://www.perplexity.ai/page/Why-People-Avoid-rEW0J0jOSJWFewGwjpUY1g' },
];
export const writingLede = 'Eleven essays and thought experiments';

export const projects = [
  { n: 'Take the Wheel', k: 'Claude Code plugin', d: 'You set the goal and the agent takes the wheel. It makes the calls and reports back in plain language, for the whole session.', href: 'https://github.com/bamboozledkitty/take-the-wheel', home: true },
  { n: 'Queen Bee', k: 'Mac app', d: 'Build and run flows of Claude Code agents on a canvas.', href: 'https://github.com/bamboozledkitty/queen-bee', home: true },
  { n: 'FreeBy: Financial Freedom Calculator', k: 'iOS app', d: 'Works out your path to financial freedom from what you earn, spend and save.', href: 'https://apps.apple.com/in/app/freeby/id6746725315', home: true },
  { n: 'Agent Flows', k: 'Claude Code tool', d: 'Link Claude agents and logic cards into flows on a canvas, inside Claude Code.', href: 'https://github.com/bamboozledkitty/agent-flows' },
  { n: 'Process Guard', k: 'Menu bar app', d: 'A small macOS menu bar app that keeps an eye on CPU-heavy processes.', href: 'https://github.com/bamboozledkitty/process-guard' },
  { n: 'Poofy', k: 'SwiftUI utility', d: 'Makes random GPS points within a set radius and exports them as GPX files for location testing.', href: 'https://github.com/bamboozledkitty/poofy' },
  { n: 'Screen Size Tester', k: 'Figma plugin', d: 'Checks a design across common screen sizes, right in Figma.', href: 'https://www.figma.com/community/plugin/1237078592990041446/screen-size-tester' },
  { n: 'Asphalt, color grading based on USWDS', k: 'Figma plugin', d: 'Builds color grades in Figma based on the US Web Design System.', href: 'https://www.figma.com/community/plugin/1134704770739880058/asphalt-color-grading-based-on-uswds' },
];
export const githubAll = 'https://github.com/bamboozledkitty';

export const speaking = [
  { t: 'Mentoring on ADPList', when: '2022-2025', href: 'https://adplist.org/mentors/keith-vaz' },
  { t: 'Config Watch Party, Friends of Figma Bangalore', when: '2024', href: 'https://www.linkedin.com/feed/update/urn:li:activity:7216776217260146688/' },
  { t: 'ADPList Bangalore meetup talk', when: '2024', href: 'https://www.linkedin.com/posts/keeithvaz_had-a-great-evening-today-at-adplists-bangalore-share-7154495796992733184-9znS/' },
  { t: 'Config talk: designing a super app for Southeast Asia', when: '2022', href: 'https://www.youtube.com/watch?v=NRUVUdAUNQU' },
];

export const experience = [
  { co: 'Salesforce', role: 'Lead Product Designer, Design Systems', when: '2025 to now' },
  { co: 'Reliance Jio', role: 'Senior Design Engineer', when: '2024 to 2025' },
  { co: 'Gojek', role: 'Interaction Designer, then Senior Designer, Design Systems', when: '2020 to 2024' },
  { co: 'Ketto Crowdfunding', role: 'Interaction Designer', when: '2018 to 2020' },
];

export const stills = [
  { pic: 'still-hdfc', alt: 'Mobile banking login and overview screens', caption: 'HDFC Mobile Banking concept: Face ID login and account overview.' },
  { pic: 'still-map', alt: 'Map search screens in a dark theme', caption: 'Map search in a dark theme, with place suggestions.' },
  { pic: 'still-ketto', alt: 'Donation app home screen', caption: 'Ketto donor home: lives impacted, giving totals and people supported.' },
];

export const elsewhere = [
  { t: 'LinkedIn', href: 'https://www.linkedin.com/in/keeithvaz/' },
  { t: 'Figma Community', href: 'https://www.figma.com/@keithvaz' },
  { t: 'Instagram', href: 'https://www.instagram.com/keeithvz/' },
  { t: 'Threads', href: 'https://www.threads.com/@keeithvz' },
  { t: 'X', href: 'https://x.com/keeithlv' },
];
