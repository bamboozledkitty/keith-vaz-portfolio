import { llmsText } from '../lib/llms.js';
export function GET({ site }) {
  return new Response(llmsText(site), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
