import { llmsText } from '../lib/llms.js';
export function GET({ site }) {
  return new Response(llmsText(site), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
