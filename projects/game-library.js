// Video game library (Fun Stuff), opened at #work/game-library.
// js/canvas.js fills [data-covers] from its GAMES list; styles are under "Fun Stuff" in css/site.css.
registerProject({
  id: 'game-library',
  html: /* html */ `
<article class="collection game-library" aria-labelledby="pop-title">
  <header>
    <p class="pj-eyebrow">Video game library</p>
    <h2 id="pop-title">Games I’ve played</h2>
    <p class="collection-note">Pick a box to see the full cover.</p>
  </header>
  <div class="game-shelves" data-covers></div>
</article>
`
});
