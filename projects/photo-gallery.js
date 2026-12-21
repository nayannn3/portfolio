// Photo gallery (Fun Stuff), opened at #work/photo-gallery. Its styles are under "Fun Stuff" in css/site.css.
registerProject({
  id: 'photo-gallery',
  html: /* html */ `
<article class="collection" aria-labelledby="pop-title">
  <header>
    <p class="pj-eyebrow">Photo gallery</p>
    <h2 id="pop-title">Photos I’ve taken</h2>
    <p class="collection-note">First roll coming soon.</p>
  </header>
  <!-- Replace each frame with an <img src="..." alt="..." loading="lazy"> in viewing order. -->
  <div class="photo-stream">
    <div class="photo-frame" aria-hidden="true">01</div>
    <div class="photo-frame" aria-hidden="true">02</div>
    <div class="photo-frame" aria-hidden="true">03</div>
  </div>
</article>
`
});
