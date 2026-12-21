// Gentle: case study, opened at #work/gentle.
// Built from the shared blocks in projects/README.md. Gentle's own look (green accent, always light) is in gentle.css.
registerProject({
  id: 'gentle',
  styles: 'projects/gentle.css',
  html: /* html */ `
<article class="gentle-case pj-light" aria-labelledby="pop-title">
  <header>
    <p class="pj-eyebrow">Case study · 2026</p>
    <h2 id="pop-title">Gentle</h2>
    <p class="pj-lede">All-in-one finance intelligence platform with market discovery, news and portfolio tracking</p>
  </header>

  <figure class="pj-fig">
    <a href="https://framerusercontent.com/images/zoy12o37HSaVbOnZCzi0kTTF5mc.png?width=1200&amp;height=800" target="_blank" rel="noopener noreferrer" aria-label="View the full-size Gentle app image in a new tab">
      <img decoding="async" loading="lazy" src="assets/gentle/gentle-app.png" width="1200" height="800" alt="Gentle app splash screen and home screen showing a Nifty 50 card in Your Stacks.">
    </a>
  </figure>

  <dl class="pj-meta">
    <div><dt>Role</dt><dd>Product Designer</dd></div>
    <div><dt>Timeline</dt><dd>5 months</dd></div>
    <div><dt>Team</dt><dd>Founder, PM, finance lead, 5 engineers, 4 designers</dd></div>
    <div><dt>Platform</dt><dd>Web, iOS, Android</dd></div>
  </dl>

  <section>
    <h3>Overview</h3>
    <p>Gentle brings market discovery, news and portfolio tracking into one place. I joined full-time in April 2026, when it was little more than early lo-fi screens, and took it to a live product by September.</p>
  </section>

  <section>
    <h3>The challenge</h3>
    <p>Finance apps are dense, intimidating and about as fun as a tax audit. Gentle had to cover a lot for people who don’t live in market terminals, and ship it fast.</p>
  </section>

  <section>
    <h3>What I owned</h3>
    <ul class="pj-list">
      <li>Designed or refined Gentle’s features and screens</li>
      <li>Designed the internal admin and analytics dashboard end to end</li>
      <li>Built the design system across web and app</li>
      <li>Scoped features with the PM, finance and tech teams</li>
      <li>Mentored 2 junior designers</li>
    </ul>
  </section>

  <section>
    <h3>Research and insight</h3>
    <p>I mapped the competition (INDmoney, Groww, Kuvera), interviewed users, and kept iterating on feedback after launch. I kept seeing the same gap across apps. They show you numbers and headlines, but never tell you what any of it means for <em>your</em> money. That became the thread through the product.</p>
  </section>

  <section>
    <h3>Smart Stack</h3>
    <dl class="pj-feature">
      <div>
        <dt>The problem</dt>
        <dd>Everyone’s market is different, but most finance home screens are the same for everyone.</dd>
      </div>
      <div>
        <dt>What I designed</dt>
        <dd>A stack of three interactive cards you add to your home screen. Each card can show a stock, an upcoming IPO, FII/DII flows or a mutual fund. You pick what’s in it, and you swipe through it.</dd>
      </div>
      <div>
        <dt>How it landed</dt>
        <dd>Users find the stack engaging and useful because it saves them steps.</dd>
      </div>
    </dl>
  </section>

  <section>
    <h3>News Impact</h3>
    <dl class="pj-feature">
      <div>
        <dt>The problem</dt>
        <dd>Market news tells you what happened but leaves you to work out what it means for you.</dd>
      </div>
      <div>
        <dt>What I designed</dt>
        <dd>Open any article and see how it will affect your portfolio, so a headline turns into a decision.</dd>
      </div>
    </dl>
  </section>

  <section>
    <h3>A finance app with a personality</h3>
    <p>Finance has a personality problem, so I gave it one. Human-centric holiday imagery, caricature profile pictures, conversational copy, and motion and haptics that feel gentle (the name was not subtle).</p>
    <p>The goal was to make a boring, complex domain fun to open. Users find the profile section especially engaging.</p>
    <!-- Visuals to add: holiday images, caricature profiles and motion clips. -->
  </section>

  <section>
    <h3>Design system</h3>
    <p>One system across web and app. It cut the time to final screens by half, ended the constant back-and-forth between design and dev, and reduced visual bugs.</p>
    <!-- Visual to add: component library. -->
  </section>

  <section>
    <h3>Admin and analytics dashboard</h3>
    <p>Behind every consumer app is a team that has to run it. I designed Gentle’s internal admin and analytics dashboard end to end, the tooling the team uses to track the product and manage its data.</p>
    <!-- Visual to add: dashboard screens. -->
  </section>

  <section>
    <h3>Outcome</h3>
    <p>Gentle is live across web and app. We built it in about five months.</p>
    <ul class="pj-stats">
      <li><span>~350</span> early users</li>
      <li><span>70+</span> features</li>
      <li><span>900+</span> screens</li>
    </ul>
    <p>I personally designed or refined at least 30% of those features and screens, designed the admin dashboard end to end, and mentored 2 junior designers.</p>
  </section>

  <!-- What I’d do differently: add a personal reflection here when ready. -->
</article>
`
});
