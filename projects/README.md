# Project pages

Each project on the work canvas is listed in `PROJECTS` in `js/canvas.js`. A project with `page: true` has its own page here, as `projects/<id>.js`, and the site loads that file when someone opens the project. A project without a page shows placeholder content.

The files are scripts, not plain HTML, so the site still works when `index.html` is opened straight from disk.

## Adding a project

1. Copy `_starter.js` to `projects/<id>.js` and set `id` (and the article's class) to match.
2. Add the project to `PROJECTS` in `js/canvas.js`:
   ```js
   {id:'my-project', title:'My project', kind:'Case study', group:'projects', year:2026, page:true, covers:['assets/my-project/tile.jpg']}
   ```
   `covers` gives the canvas tile one or more images, each shown as its own tile. Projects with hand-drawn SVG tiles use `ART` in the same file instead.
3. Put images in `assets/<id>/`.
4. If the project needs its own look, add `projects/<id>.css` and set `styles: 'projects/<id>.css'` in its page file. The page opens after that stylesheet has loaded.

## Blocks

All blocks go inside `<article>` and are styled in `css/site.css` (section "project pages"). `_starter.js` shows each one in use.

| Block | Markup |
| --- | --- |
| Header | `<header>` with `.pj-eyebrow`, `<h2 id="pop-title">`, `.pj-lede` |
| Facts | `<dl class="pj-meta">` with 2–4 `<div><dt><dd>` pairs |
| Text | `<section>` with `<h3>` and paragraphs |
| List | `<ul class="pj-list">` |
| Feature breakdown | `<dl class="pj-feature">`: label on the left, text on the right |
| Figure | `<figure class="pj-fig">` holding an `img`, `video` or a link around an image, with an optional `<figcaption>` |
| Image row | `.pj-two` or `.pj-three` inside a `.pj-fig` |
| Bleed | add `.pj-bleed` to a `.pj-fig` to run it to the popup's edges |
| Split | `<div class="pj-split">` with a `<section>` and a `.pj-fig`; add `.pj-flip` to put the image first |
| Quote | `<blockquote class="pj-quote">` with `<p>` and an optional `<footer>` for who said it |
| Stats | `<ul class="pj-stats">`, each `<li>` as `<span>number</span> label` |

## Theming a project

Set these on the article in the project's own CSS:

- `--accent`: colour of labels, list markers, stat numbers and the quote rule. Defaults to the muted grey.
- `--rule`: colour of divider lines.

Add the class `pj-light` to the article to keep its page light in dark mode, as Gentle does. Without it the page follows the site's theme.

Anything one-off (a custom layout, an interactive demo) goes in the project's own CSS file, scoped under the article's class, so it can't affect other projects.

## Interactive pages

A page can pass `init(article)` to `registerProject`. It runs every time the page opens, with the page's `<article>`. If it returns a function, that function sees key presses before the popup does and returns `true` for the keys it used. That's how the bookshelf uses the arrow keys, and how Esc puts a book back without closing the popup.

## Fun Stuff

The collections are pages here too.
- `photo-gallery`, `game-library`, `movie-library` and `music-library` keep their styles in `css/site.css`. The game and album lists are `GAMES` and `ALBUMS` in `js/canvas.js`.
- `bookshelf` has its list of books at the top of `bookshelf.js` (title, author, year, pages, height on the shelf, cover colours and a note). Its interaction is inspired by grokipedia.com, which the page credits.
- `saved-links` has `LINKS` at the top of `saved-links.js`. Each link has an `icon` (a 64 px favicon saved in `assets/links/`) and `tags` (keys of `TAGS`). Filter chips only appear for tags that have links.
