// Live visit count in the footer, kept by Abacus (abacus.jasoncameron.dev): a free counting service with no sign-up.
// Each browser session counts once (reloads don't add to it). The number then updates live while the page is
// open, as other visits come in. Opening the files from disk or from localhost only reads the count, so testing
// doesn't inflate it. If the service can't be reached, the count stays hidden.
(() => {
'use strict';
const el = document.getElementById('visits');
if (!el) return;
const API = 'https://abacus.jasoncameron.dev';
const COUNTER = 'portfolio-vx7q2k/visits'; // namespace/key: pick a new one to start again from zero
const SESSION_KEY = 'portfolio-visit-counted';
const num = el.querySelector('.visits-n');
const format = new Intl.NumberFormat();
let shown = null;

function show(value) {
  if (typeof value !== 'number' || value === shown) return;
  const bumped = shown !== null && value > shown;
  shown = value;
  num.textContent = format.format(value);
  el.hidden = false;
  if (bumped) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}

let counted = false;
try { counted = sessionStorage.getItem(SESSION_KEY) === '1'; } catch { /* storage can be disabled */ }
const local = location.protocol === 'file:' || /^(localhost|127\.|\[::1\])/.test(location.hostname);
const action = counted || local ? 'get' : 'hit';

fetch(`${API}/${action}/${COUNTER}`)
  .then(r => r.ok ? r.json() : Promise.reject(r.status))
  .then(data => {
    if (action === 'hit') { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* fine */ } }
    show(data.value);
    listen();
  })
  .catch(() => { /* a counter that was never hit (404) or a service that's down: leave it hidden */ });

// Live updates: the service pushes the new value on every visit. If the stream drops, poll once a minute instead.
function listen() {
  if (!('EventSource' in window)) { poll(); return; }
  const stream = new EventSource(`${API}/stream/${COUNTER}`);
  stream.onmessage = e => { try { show(JSON.parse(e.data).value); } catch { /* ignore a malformed message */ } };
  stream.onerror = () => { if (stream.readyState === EventSource.CLOSED) poll(); };
}
let polling = false;
function poll() {
  if (polling) return;
  polling = true;
  setInterval(() => {
    if (document.hidden) return;
    fetch(`${API}/get/${COUNTER}`).then(r => r.ok ? r.json() : null).then(d => d && show(d.value)).catch(() => {});
  }, 60000);
}
})();
