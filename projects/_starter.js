// Starter for a new case study: every shared block, in a sensible order. Not loaded by the site.
// To use it: copy to projects/<id>.js, set the id below, add the project to PROJECTS in js/canvas.js with page: true,
// then keep, reorder, repeat or delete blocks. See projects/README.md.
registerProject({
  id: 'your-project-id',
  // styles: 'projects/your-project-id.css',   // optional: this project's own look (accent, one-off layouts)
  html: /* html */ `
<article class="your-project-id" aria-labelledby="pop-title">
  <!-- Header: eyebrow, title (keep id="pop-title"), one-line lede -->
  <header>
    <p class="pj-eyebrow">Case study · 2026</p>
    <h2 id="pop-title">Project name</h2>
    <p class="pj-lede">What changed, and for whom, in one line.</p>
  </header>

  <!-- Figure: one image, full width of the text column. Caption optional. -->
  <figure class="pj-fig">
    <img src="assets/your-project-id/cover.jpg" width="1600" height="1000" alt="Describe what the image shows." loading="lazy" decoding="async">
  </figure>

  <!-- Facts: 2 to 4 label/value pairs -->
  <dl class="pj-meta">
    <div><dt>Role</dt><dd>Product Designer</dd></div>
    <div><dt>Timeline</dt><dd>3 months</dd></div>
    <div><dt>Team</dt><dd>PM, 2 engineers</dd></div>
    <div><dt>Platform</dt><dd>iOS, Android</dd></div>
  </dl>

  <!-- Text section -->
  <section>
    <h3>The problem</h3>
    <p>Paragraphs go here.</p>
  </section>

  <!-- List -->
  <section>
    <h3>What I owned</h3>
    <ul class="pj-list">
      <li>One responsibility per line</li>
      <li>Another one</li>
    </ul>
  </section>

  <!-- Feature breakdown: label on the left, text on the right -->
  <section>
    <h3>Feature name</h3>
    <dl class="pj-feature">
      <div><dt>The problem</dt><dd>What wasn't working.</dd></div>
      <div><dt>What I designed</dt><dd>What you made.</dd></div>
      <div><dt>How it landed</dt><dd>What happened next.</dd></div>
    </dl>
  </section>

  <!-- Split: text beside an image. Add pj-flip to put the image first. -->
  <div class="pj-split">
    <section>
      <h3>A key decision</h3>
      <p>Explain it next to the picture that shows it.</p>
    </section>
    <figure class="pj-fig">
      <img src="assets/your-project-id/decision.jpg" width="1000" height="1250" alt="" loading="lazy" decoding="async">
    </figure>
  </div>

  <!-- Image row: two or three images side by side (pj-two / pj-three) -->
  <figure class="pj-fig">
    <div class="pj-two">
      <img src="assets/your-project-id/before.jpg" width="1000" height="1250" alt="Before." loading="lazy" decoding="async">
      <img src="assets/your-project-id/after.jpg" width="1000" height="1250" alt="After." loading="lazy" decoding="async">
    </div>
    <figcaption>Before and after.</figcaption>
  </figure>

  <!-- Bleed: a figure that runs to the popup's edges -->
  <figure class="pj-fig pj-bleed">
    <img src="assets/your-project-id/flow.jpg" width="2000" height="900" alt="" loading="lazy" decoding="async">
    <figcaption>A wide flow or spread.</figcaption>
  </figure>

  <!-- Video: muted looping clip. Leave out autoplay if it shouldn't start on its own. -->
  <figure class="pj-fig">
    <video src="assets/your-project-id/interaction.mp4" width="1600" height="1000" muted loop playsinline autoplay></video>
  </figure>

  <!-- Quote -->
  <blockquote class="pj-quote">
    <p>Something a user or teammate said.</p>
    <footer>Name, role</footer>
  </blockquote>

  <!-- Stats: big numbers -->
  <section>
    <h3>Outcome</h3>
    <ul class="pj-stats">
      <li><span>40%</span> fewer drop-offs</li>
      <li><span>2×</span> faster checkout</li>
      <li><span>12</span> screens</li>
    </ul>
  </section>
</article>
`
});
