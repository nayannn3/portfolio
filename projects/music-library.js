// Music library (Fun Stuff), opened at #work/music-library.
// js/canvas.js fills [data-covers] from its ALBUMS list; styles are under "Fun Stuff" in css/site.css.
registerProject({
  id: 'music-library',
  html: /* html */ `
<article class="collection music-library" aria-labelledby="pop-title">
  <header>
    <p class="pj-eyebrow">Music library</p>
    <h2 id="pop-title">My favourite albums</h2>
    <p class="collection-note">Pick a record to see the artwork and read about the album.</p>
  </header>
  <div class="records" data-covers></div>
</article>
`
});
