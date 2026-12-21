// Page navigation, the cursor and the type animations. Styles are in css/site.css.
//  - Cursor: a grainy red dot that follows the mouse with a short fading trail. It swells over anything clickable
//    and dips when pressed. Mouse and trackpad only; touch keeps the system behaviour.
//  - Type: elements marked data-split="words" or data-split="chars" are split into masked words (or letters) that
//    rise into place: the hero on load, headings as they scroll into view,
//    and a project's title each time its popup opens. Buttons marked data-roll roll their label on hover.
// With reduced motion the navigation still tracks the visible section and the text is simply there.
(() => {
'use strict';
const root = document.documentElement;
const motion = root.classList.contains('motion');   // set in the page head unless reduced motion is on
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';

/* ---------------- page navigation ---------------- */
const links = [...document.querySelectorAll('.site-nav a')];
const sections = links.map(link => document.getElementById(link.hash.slice(1)));
let current = links[0], starts = [];
function updateNavigation() {
  let index = 0;
  while (index + 1 < starts.length && scrollY >= starts[index + 1]) index++;
  if (current === links[index]) return;
  current.removeAttribute('aria-current');
  current = links[index];
  current.setAttribute('aria-current', 'location');
}
// Measure on layout changes only. The short, reduced-motion footer may never reach mid-screen.
function measureSections() {
  const end = root.scrollHeight - innerHeight - 1;
  starts = sections.map(section => Math.min(end, section.getBoundingClientRect().top + scrollY - innerHeight / 2));
  updateNavigation();
}
new ResizeObserver(measureSections).observe(document.querySelector('.page'));
addEventListener('resize', measureSections);
addEventListener('scroll', updateNavigation, {passive: true});

/* ---------------- type ---------------- */
function split(el) {
  if (el.classList.contains('split')) return 0;
  const chars = el.dataset.split === 'chars';
  if (chars) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim()); // read as a word, not letters
  let i = 0;
  const piece = text => {
    const s = document.createElement('span');
    s.textContent = text;
    s.style.setProperty('--i', i++);
    return s;
  };
  (function walk(node) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 1) { walk(child); continue; }
      if (child.nodeType !== 3) continue;
      const frag = document.createDocumentFragment();
      for (const part of child.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(part); continue; }
        const w = document.createElement('span');
        w.className = 'w';
        if (chars) {
          w.setAttribute('aria-hidden', 'true');
          for (const c of part) w.append(piece(c));
        } else w.append(piece(part));
        frag.append(w);
      }
      child.replaceWith(frag);
    }
  })(el);
  if (chars) el.style.setProperty('--step', '26ms');
  if (el.hasAttribute('data-split-blur')) el.classList.add('blur');
  el.classList.add('split');
  return i;
}
function reveal(el) {
  const count = el.querySelectorAll('.w>span').length;
  const step = parseFloat(getComputedStyle(el).getPropertyValue('--step')) || 28;
  const delay = parseFloat(getComputedStyle(el).getPropertyValue('--delay')) || 0;
  el.classList.remove('done');
  // two frames: the hidden state must be painted before the change, or the browser skips the transition
  requestAnimationFrame(() => requestAnimationFrame(() => {
    el.classList.add('in');
    setTimeout(() => el.classList.add('done'), delay + count * step + 1000);
  }));
}

if (motion) {
  document.querySelectorAll('[data-split]').forEach(split);
  root.classList.add('split-ready');

  const hero = document.querySelector('.hero .copy');
  if (hero) {
    hero.style.setProperty('--step', '42ms');
    hero.style.setProperty('--delay', '180ms');
    reveal(hero);
  }
  // The remaining split headings rise once, as they come into view.
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
  }, {threshold: .35});
  document.querySelectorAll('.split').forEach(el => { if (el !== hero) io.observe(el); });

  // Button labels roll on hover: the label slides up and the same word arrives from below.
  document.querySelectorAll('[data-roll]').forEach(btn => {
    const label = [...btn.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (!label) return;
    const text = label.textContent.trim();
    btn.setAttribute('aria-label', text);
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.dataset.text = text;
    inner.textContent = text;
    roll.append(inner);
    label.replaceWith(roll, ' ');
  });

  // A project's popup: its title rises letter by letter and its opening lines follow it in.
  document.addEventListener('project-open', ({detail}) => {
    if (!detail.animate) return;
    const title = detail.body.querySelector('h2');
    if (title) {
      title.dataset.split = 'chars';
      title.style.setProperty('--delay', '140ms');
      split(title);
      reveal(title);
    }
    const lines = detail.body.querySelectorAll(':scope > :is(header,article) > header > :not(h2), :scope > :is(header,article) > :is(.pj-meta,.pj-fig):first-of-type, :scope > header > :not(h2), :scope > .pj-meta, :scope > .pj-fig:first-of-type');
    [...new Set(lines)].forEach((el, k) => el.animate(
      [{opacity: 0, transform: 'translateY(18px)'}, {opacity: 1, transform: 'none'}],
      {duration: 800, delay: 260 + k * 70, easing: EASE_OUT, fill: 'backwards'}));
  });
}

/* ---------------- cursor ---------------- */
const fine = matchMedia('(hover: hover) and (pointer: fine)');
if (fine.matches) {
  const still = !motion;
  // Grain mask for the cursor. CSS supplies the current signature red.
  const grain = (() => {
    const n = 96, c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const r = Math.hypot(x + .5 - n / 2, y + .5 - n / 2) / (n * .41);
      let a = 0;
      if (r < 1) {
        a = Math.min(1, (1 - r) * 7) * (.5 + Math.random() * .5);
        if (Math.random() < .09) a *= .25;            // pinholes
      } else if (r < 1.2 && Math.random() < .12) a = .55 * Math.random();  // loose grains
      d[4 * (y * n + x) + 3] = a * 255;
    }
    g.putImageData(img, 0, 0);
    return `url(${c.toDataURL()})`;
  })();

  const box = document.createElement('div');
  box.className = 'cursor';
  box.setAttribute('aria-hidden', 'true');
  box.style.setProperty('--grain', grain);
  const sizes = still ? [18] : [18, 14, 12, 10.5, 9, 7.5, 6.5, 5.5, 4.5];
  const dots = sizes.map((s, k) => {
    const i = document.createElement('i');
    i.style.setProperty('--s', s + 'px');
    i.style.setProperty('--o', k ? (.5 * (1 - k / sizes.length)).toFixed(3) : 1);
    box.append(i);
    return {el: i, x: -100, y: -100};
  });
  document.body.append(box);
  root.classList.add('has-cursor');

  let mx = -100, my = -100, hover = false, down = false, scale = 1, alpha = 1, raf = 0, last = 0, seen = false;
  const clickable = 'a[href],button,[role="switch"],[role="link"],.slot.openable,.tile,.pcd-hit,.cv-list a';
  const isClickable = t => !!(t && t.closest && (t.closest(clickable) || (t.closest('#scene') && t.closest('#scene').style.cursor === 'pointer')));

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const kHead = still ? 1 : 1 - Math.exp(-dt * 38), kTrail = 1 - Math.exp(-dt * 24);
    let moving = false;
    dots.forEach((p, k) => {
      const tx = k ? dots[k - 1].x : mx, ty = k ? dots[k - 1].y : my, kk = k ? kTrail : kHead;
      p.x += (tx - p.x) * kk; p.y += (ty - p.y) * kk;
      if (Math.abs(tx - p.x) > .08 || Math.abs(ty - p.y) > .08) moving = true; else { p.x = tx; p.y = ty; }
    });
    const wantScale = down ? .7 : hover ? 2.3 : 1, wantAlpha = hover && !down ? .5 : 1;
    const kScale = still ? 1 : 1 - Math.exp(-dt * 16);
    scale += (wantScale - scale) * kScale; alpha += (wantAlpha - alpha) * kScale;
    if (Math.abs(wantScale - scale) > .002 || Math.abs(wantAlpha - alpha) > .002) moving = true; else { scale = wantScale; alpha = wantAlpha; }
    dots.forEach((p, k) => {
      const s = k ? 1 : scale;
      p.el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) scale(${s.toFixed(3)})`;
    });
    dots[0].el.style.opacity = box.classList.contains('on') ? alpha.toFixed(3) : '';
    if (moving) raf = requestAnimationFrame(frame); else last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; dots.forEach(p => { p.x = mx; p.y = my; }); }
    hover = isClickable(e.target);
    box.classList.add('on');
    kick();
  }, {passive: true});
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = true; kick(); } }, {passive: true});
  addEventListener('pointerup', () => { down = false; kick(); }, {passive: true});
  document.addEventListener('mouseout', e => { if (!e.relatedTarget) box.classList.remove('on'); });
  addEventListener('blur', () => box.classList.remove('on'));
  // Touch only, after all (a tablet with a mouse unplugged): give the system its cursor back.
  fine.addEventListener?.('change', () => { if (!fine.matches) { box.remove(); root.classList.remove('has-cursor'); } });
}
})();
