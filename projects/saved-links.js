// Saved links (Fun Stuff), opened at #work/saved-links. Styles: saved-links.css.
// The list comes from the Notion page "Absolute legends" (synced 2026-12-19).
// To add a link, add a line to LINKS. icon is a file in assets/links (a 64 px favicon; leave it out for a letter tile);
// tags are keys of TAGS. Chips only appear for tags that have links.
(() => {
const TAGS = {
  inspiration: 'Inspiration', studios: 'Studios', portfolios: 'Portfolios', galleries: 'Galleries', motion: 'Motion', tools: 'Tools',
  icons: 'Icons', type: 'Type', code: 'Code', ai: 'AI', articles: 'Articles', courses: 'Courses'
};

const LINKS = [
  {title: 'Lab101', source: 'lab101.be', url: 'https://www.lab101.be/', icon: 'lab101.be.png', tags: ['studios']},
  {title: 'Arc', source: 'arcmarumo.com', url: 'https://www.arcmarumo.com/', icon: 'arcmarumo.com.png', tags: ['portfolios']},
  {title: 'Stuff by Kris Temmerman', source: 'neuroproductions.be', url: 'https://neuroproductions.be/', icon: 'neuroproductions.be.png', tags: ['portfolios']},
  {title: 'AUGE Experience', source: 'auge-xp.com', url: 'https://auge-xp.com/', icon: 'auge-xp.com.png', tags: ['studios']},
  {title: 'Era Namjoshi', source: 'eranamjoshi.com', url: 'https://eranamjoshi.com/', icon: 'eranamjoshi.com.png', tags: ['portfolios']},
  {title: 'Andre Font', source: 'andrefont.com', url: 'https://andrefont.com/', icon: 'andrefont.com.png', tags: ['type']},
  {title: 'HUMAN.md', source: 'Briana (Mazzio) May', url: 'https://www.human-md.ai/', tags: ['articles', 'ai']},
  {title: 'SANROK Studio', source: 'sanrok.studio', url: 'https://sanrok.studio/', icon: 'sanrok.studio.png', tags: ['studios']},
  {title: 'Raksha Tated', source: 'raksha.design', url: 'https://www.raksha.design/', icon: 'raksha.design.png', tags: ['portfolios']},
  {title: 'Globe component', source: 'Fabric Kit', url: 'https://fabrickit.org/docs/globe', icon: 'fabrickit.org.png', tags: ['code']},
  {title: 'Detent UI', source: 'detentui.com', url: 'https://detentui.com/', icon: 'detentui.com.png', tags: ['code', 'ai']},
  {title: 'Arc UI', source: 'uiarc.dev', url: 'https://uiarc.dev/', icon: 'uiarc.dev.png', tags: ['code', 'ai']}
];

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const count = tag => LINKS.filter(l => l.tags.includes(tag)).length;
const plural = n => n + (n === 1 ? ' link' : ' links');
const chip = (tag, label, n, on) =>
  `<button type="button" data-tag="${tag}" aria-pressed="${on}">${label} <span>${n}</span></button>`;

registerProject({
  id: 'saved-links',
  styles: 'projects/saved-links.css',
  html: /* html */ `
<article class="collection saved-links" aria-labelledby="pop-title">
  <header>
    <p class="pj-eyebrow">Saved links</p>
    <h2 id="pop-title">Saved links.</h2>
    <p class="collection-note">Links I’ve saved and keep going back to: studios, tools, motion, code and the writing behind them.</p>
  </header>
  <h3 class="ln-heading">From my bookmarks</h3>
  <div class="ln-filters" role="group" aria-label="Show links about">
    ${chip('all', 'All', LINKS.length, true)}
    ${Object.entries(TAGS).filter(([tag]) => count(tag)).map(([tag, label]) => chip(tag, label, count(tag), false)).join('')}
  </div>
  <p class="ln-count" aria-live="polite">${plural(LINKS.length)}</p>
  <ul class="ln-list">
    ${LINKS.map(l => `<li data-tags="${l.tags.join(' ')}">
      <a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
        ${l.icon ? `<img class="ln-icon" src="assets/links/${esc(l.icon)}" width="32" height="32" alt="" loading="lazy" decoding="async">`
          : `<span class="ln-icon ln-letter" aria-hidden="true">${esc(l.title[0])}</span>`}
        <span class="ln-text"><b>${esc(l.title)}</b><small>${esc(l.source)}</small></span>
        <span class="ln-arrow" aria-hidden="true">↗</span>
      </a>
    </li>`).join('')}
  </ul>
</article>
`,
  init(article) {
    const chips = article.querySelectorAll('[data-tag]');
    const rows = article.querySelectorAll('.ln-list li');
    const total = article.querySelector('.ln-count');
    chips.forEach(button => button.addEventListener('click', () => {
      const tag = button.dataset.tag;
      let shown = 0;
      chips.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      rows.forEach(row => {
        row.hidden = tag !== 'all' && !row.dataset.tags.split(' ').includes(tag);
        if (!row.hidden) shown++;
      });
      total.textContent = plural(shown);
    }));
  }
});
})();
