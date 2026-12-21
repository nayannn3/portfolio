// Bookshelf (Fun Stuff), opened at #work/bookshelf. Styles: bookshelf.css.
// The shelf interaction is inspired by grokipedia.com: pick a spine to take the book out and turn its cover to you,
// pick it again to open it. Arrow keys move along the shelf; Esc puts the book back.
// To add a book, add a line to BOOKS. pages sets its thickness, height its height on the shelf (in px, roughly 180 to 250),
// and the colours are its cover: bg background, fg type, accent a rule on the cover.
(() => {
const BOOKS = [
  {title: 'Steal Like an Artist', author: 'Austin Kleon', year: 2012, pages: 160, height: 184,
    bg: '#f3efe6', fg: '#151515', accent: '#151515',
    about: 'Ten short rules for creative work, starting from the idea that nothing is completely original and every artist builds on what came before.'},
  {title: 'Animal Farm', author: 'George Orwell', year: 1945, pages: 112, height: 206,
    bg: '#b3362b', fg: '#f7ead7', accent: '#f2b84b',
    about: 'The animals of Manor Farm overthrow their farmer to build a society of equals, until the pigs in charge become just like the humans they replaced.'},
  {title: 'The Design of Everyday Things', author: 'Don Norman', year: 1988, pages: 368, height: 242,
    bg: '#2d5f8b', fg: '#f4f1ea', accent: '#f2c94c',
    about: 'Why doors, stoves and switches confuse people, and why that is the designer’s fault, not theirs. The book that put affordances, signifiers and mapping into everyday design language.'},
  {title: 'Freakonomics', author: 'Steven D. Levitt & Stephen J. Dubner', spineAuthor: 'Levitt & Dubner', year: 2005, pages: 320, height: 234,
    bg: '#7da343', fg: '#fbfaf3', accent: '#f08a3c',
    about: 'An economist and a journalist use data to answer odd questions, like what schoolteachers and sumo wrestlers have in common, and show how much incentives shape what people do.'},
  {title: 'The Power of Your Subconscious Mind', author: 'Joseph Murphy', year: 1963, pages: 312, height: 216,
    bg: '#4b2f6b', fg: '#f6ecd8', accent: '#d9b35c',
    about: 'A self-help classic arguing that what you repeatedly think and believe quietly shapes your health, your relationships and your success.'},
  {title: 'A Brief History of Time', author: 'Stephen Hawking', year: 1988, pages: 212, height: 230,
    bg: '#141b2b', fg: '#f1ead9', accent: '#d7b45a',
    about: 'The Big Bang, black holes and the nature of time, explained for readers with no maths. The only equation in the book is E = mc².'},
  {title: 'The Monk Who Sold His Ferrari', author: 'Robin Sharma', year: 1997, pages: 198, height: 210,
    bg: '#e07a2f', fg: '#fff7ea', accent: '#8f1f1a',
    about: 'A fable about a burned-out lawyer who gives up his career, travels to the Himalayas and comes back with lessons on living with purpose.'}
];

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const lastName = a => a.split(' ').pop();
// Thickness on the shelf and in 3D, from the page count.
const spineWidth = b => Math.round(34 + b.pages / 12);
const colours = b => `--bg:${b.bg};--fg:${b.fg};--accent:${b.accent}`;

registerProject({
  id: 'bookshelf',
  styles: 'projects/bookshelf.css',
  html: /* html */ `
<article class="collection bookshelf" aria-labelledby="pop-title" data-state="">
  <header>
    <p class="pj-eyebrow">Bookshelf</p>
    <h2 id="pop-title">Books I’ve read</h2>
    <p class="collection-note">Pick a book to take it off the shelf, then pick it again to open it.</p>
  </header>

  <div class="bk-stage">
    <p class="bk-empty" aria-hidden="true">Nothing off the shelf yet.<br><kbd>←</kbd> <kbd>→</kbd> to browse · <kbd>Esc</kbd> to put a book back</p>
    <div class="bk-book" hidden>
      <div class="bk-3d">
        <div class="bk-back"></div>
        <div class="bk-edge"></div>
        <div class="bk-side"><span class="bk-side-title"></span><span class="bk-side-author"></span></div>
        <div class="bk-pages">
          <p class="bk-meta"></p>
          <h3 class="bk-title"></h3>
          <p class="bk-author"></p>
          <p class="bk-about"></p>
        </div>
        <div class="bk-cover">
          <div class="bk-front"><span class="bk-front-title"></span><i></i><span class="bk-front-author"></span></div>
          <div class="bk-inside"></div>
        </div>
      </div>
    </div>
    <div class="bk-actions" hidden>
      <button type="button" data-act="open">Open it <span aria-hidden="true">→</span></button>
      <button type="button" data-act="back">Put back</button>
    </div>
  </div>

  <div class="bk-shelf">
    ${BOOKS.map((b, i) => `<button type="button" class="bk-spine" data-i="${i}" aria-pressed="false"
      style="${colours(b)};--sw:${spineWidth(b)}px;--sh:${b.height}px">
      <span class="bk-spine-title">${esc(b.title)}</span><span class="bk-spine-author">${esc(b.spineAuthor || lastName(b.author))}</span>
    </button>`).join('')}
  </div>
  <div class="bk-board" aria-hidden="true"></div>
  <p class="bk-status" aria-live="polite"></p>
  <p class="bk-credit">Shelf inspired by <a href="https://grokipedia.com/" target="_blank" rel="noopener noreferrer">Grokipedia</a></p>
</article>
`,
  init(article) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spines = [...article.querySelectorAll('.bk-spine')];
    const book = article.querySelector('.bk-book');
    const actions = article.querySelector('.bk-actions');
    const openBtn = actions.querySelector('[data-act="open"]');
    const status = article.querySelector('.bk-status');
    const $ = sel => book.querySelector(sel);
    let current = -1;

    function setState(state) {
      article.dataset.state = state;
      openBtn.firstChild.textContent = state === 'open' ? 'Close it ' : 'Open it ';
      openBtn.lastElementChild.hidden = state === 'open';
    }
    function present(i) {
      const b = BOOKS[i];
      if (current !== -1) spines[current].setAttribute('aria-pressed', 'false');
      current = i;
      spines[i].setAttribute('aria-pressed', 'true');
      book.style.cssText = `${colours(b)};--d:${Math.round(spineWidth(b) * .55)}px;--ratio:${(b.height / 152).toFixed(3)}`;
      $('.bk-front-title').textContent = b.title;
      $('.bk-front-author').textContent = b.author;
      $('.bk-side-title').textContent = b.title;
      $('.bk-side-author').textContent = b.spineAuthor || lastName(b.author);
      $('.bk-meta').textContent = `${b.year} · ${b.pages} pages`;
      $('.bk-title').textContent = b.title;
      $('.bk-author').textContent = b.author;
      $('.bk-about').textContent = b.about;
      book.hidden = actions.hidden = false;
      setState('out');
      status.textContent = `${b.title} by ${b.author}, off the shelf.`;
      // Off the shelf: it rises with its spine to you, then turns to show its cover.
      if (!reduced) book.animate([
        {opacity: 0, transform: 'translateY(70px) rotateY(62deg) scale(.82)'},
        {opacity: 1, offset: .25},
        {opacity: 1, transform: 'none'}
      ], {duration: 760, easing: 'cubic-bezier(.16,1,.3,1)'});
    }
    function toggleOpen() {
      if (current === -1) return;
      const opening = article.dataset.state !== 'open';
      setState(opening ? 'open' : 'out');
      status.textContent = opening ? `${BOOKS[current].title}, open.` : `${BOOKS[current].title}, closed.`;
    }
    function putBack() {
      if (current === -1) return;
      const spine = spines[current];
      spine.setAttribute('aria-pressed', 'false');
      status.textContent = `${BOOKS[current].title}, back on the shelf.`;
      current = -1;
      setState('');
      const done = () => { if (current === -1) book.hidden = actions.hidden = true; };
      if (reduced) done();
      else book.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateY(60px) rotateY(62deg) scale(.85)'}],
        {duration: 380, easing: 'cubic-bezier(.55,0,1,.45)'}).onfinish = done;
      spine.focus({preventScroll: true});
    }
    function select(i) {
      if (i === current) toggleOpen();
      else present(i);
    }

    spines.forEach((spine, i) => spine.addEventListener('click', () => select(i)));
    book.addEventListener('click', toggleOpen);
    openBtn.addEventListener('click', toggleOpen);
    actions.querySelector('[data-act="back"]').addEventListener('click', putBack);

    // Keys: arrows move along the shelf (taking the next book out if one is already out); Esc puts it back.
    return e => {
      if (e.key === 'Escape' && current !== -1) { e.preventDefault(); putBack(); return true; }
      const step = {ArrowLeft: -1, ArrowRight: 1}[e.key];
      if (!step) return false;
      const from = current !== -1 ? current : spines.indexOf(document.activeElement);
      if (from === -1) return false;
      const to = Math.min(spines.length - 1, Math.max(0, from + step));
      e.preventDefault();
      if (current !== -1 && to !== current) present(to);
      spines[to].focus({preventScroll: true});
      return true;
    };
  }
});
})();
