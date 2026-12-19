// Home cat looks up once per visit when the pointer reaches the cat line.
const cue = document.querySelector('.catcue');
const cat = document.querySelector('.cat-home');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
if (cue && cat && !calm.matches) {
  let done = false;
  try { done = sessionStorage.getItem('cat-looked') === '1'; } catch (e) {}
  if (!done) cue.addEventListener('pointerenter', () => {
    cat.classList.add('look');
    try { sessionStorage.setItem('cat-looked', '1'); } catch (e) {}
  }, { once: true });
}
