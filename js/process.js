// Native scrolling selects chapters. Their short drawing gestures run on a separate clock.
(() => {
  'use strict';
  const section = document.getElementById('creative-process');
  const stage = section.querySelector('.pc-stage');
  const scenes = [...stage.querySelectorAll('.pc-scene')];
  const chapters = stage.querySelector('.pc-steps');
  const steps = [...chapters.querySelectorAll('.pc-step')];
  const counter = chapters.querySelector('.pc-index');
  const claude = stage.querySelector('.pc-claude');
  const waveCanvas = stage.querySelector('[data-art="wave"]');
  const flower = stage.querySelector('[data-art="bloom"]');
  const finale = flower.parentElement;
  const footer = document.querySelector('.foot');
  const flowerSlot = footer.querySelector('.foot-flower');
  const artwork = scenes.map(scene => scene.querySelector('canvas'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const print = matchMedia('print');
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => { n = clamp(n); return n*n*(3-2*n); };
  const { PI, sin, cos, hypot } = Math;
  const tau = PI*2;
  const eyeShape = 'M43 284C130 203 197 136 314 136C431 136 491 201 595 245C512 296 448 364 313 364C200 364 122 311 43 284Z';
  const face = 'M-163-126H163Q182-126 182-107V107Q182 126 163 126H-163Q-182 126-182 107V-107Q-182-126-163-126Z';
  const petal = 'M-8 0C-47-66-91-163 1-220C35-196 63-170 53-114C47-63 15-19-8 0Z';
  const layers = new Map();
  let ink, paper, accent;

  // A fixed distribution of grains per moving part. During animation only the
  // compositing changes, so the dots don't flicker or need to be resampled.
  function plate(name, layer = 0) {
    const key = name + layer;
    if (layers.has(key)) return layers.get(key);
    const width = name === 'petal' ? 136 : 640;
    const height = name === 'petal' ? 226 : 520;
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    const g = image.getContext('2d');
    const shades = Array.from({length: 8}, () => new Path2D());
    let seed = 806 + layer;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    function point(x, y, density, scale = 1) {
      let d = clamp(density);
      if (d < .025 || random() > d*2.8 + .12) return;
      const loose = random() < .045;
      const spread = loose ? 7 + random()*18 : 1.65;
      if (loose) d *= .42;
      x += (random() - .5)*spread;
      y += (random() - .5)*spread;
      const r = (.55 + .93*Math.sqrt(d)) * (.64 + random()*.72) * scale;
      const path = shades[Math.floor(7*clamp(d*(.74 + random()*.49)))];
      path.moveTo(x+r, y);
      path.arc(x, y, r, 0, tau);
    }

    function summit() {
      // Project the mountain ridge by ridge, keeping the foreground opaque.
      function peak(x, y) {
        const r = hypot(x,y);
        const angle = Math.atan2(y,x);
        const folds = .16 * cos(6*angle + 5*r) + .09 * sin(11*angle - 4*r);
        return Math.max(0, 1 - (1.38 + folds)*r) ** 1.26;
      }
      function elevation(u, v) {
        const x = u + .021 * sin(19*v + 5*u) + .014 * cos(31*v - 11*u);
        const y = (v - .38) * 1.48;
        const crags = .026 * sin(24*u + 29*v) + .013 * sin(62*u - 85*v) + .008 * cos(142*u + 75*v);
        return Math.max(
          peak(x - .09, y),
          .56 * peak(x + .46, y + .16),
          .44 * peak(x - .57, y + .27)
        ) + crags;
      }
      for (let i = -145; i <= 145; i++) {
        const u = i / 146;
        let horizon = 520;
        for (let j = 165; j >= 0; j--) {
          const v = j / 165;
          const h = elevation(u, v);
          const y = 267 + v * 189 - h * 273 - 44 * u * u;
          if (y >= horizon) continue;
          const slope = (h - elevation(u + .008, v)) * 18;
          const tone = (.31 + slope + .18 * h) * ease((1 - Math.abs(u)) * 3.2)
            * ease((1 - v) * 3.2) * ease(v * 4);
          for (let k = y; k < Math.min(y + 15, horizon); k += 2.1) {
            point(320 + u * 300, k, tone, 1.04);
          }
          horizon = y;
        }
      }
    }

    // These tonal studies are only sampled for density. No solid outlines are displayed.
    function study(paint) {
      const paper = document.createElement('canvas');
      paper.width = width; paper.height = height;
      // This is a density map. Keep it on the CPU for the pixel read below.
      const ctx = paper.getContext('2d',{willReadFrequently:true});
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, width, height);
      ctx.lineCap = ctx.lineJoin = 'round';
      const gradient = (g, stops) => {
        for (const [offset, color] of stops) g.addColorStop(offset, color);
        return g;
      };
      const line = (path, color, weight) => {
        ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.stroke(new Path2D(path));
      };
      const fill = (path, color) => {
        ctx.fillStyle = color; ctx.fill(new Path2D(path));
      };
      const disk = (x, y, radius, color) => {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, radius, 0, tau); ctx.fill();
      };
      paint(ctx, gradient, line, fill, disk);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      for (let y = 1; y < height; y += 2) {
        for (let x = (y % 4 === 1 ? 0 : 1); x < width; x += 2) {
          const intensity = 1 - pixels[4 * (y * width + x)] / 255;
          if (intensity) point(x, y, intensity);
        }
      }
    }

    function pen(c, gradient, line, fill, disk) {
      c.translate(140, 413);
      c.rotate(.85);
      const metal = gradient(c.createLinearGradient(-108, 0, 108, 0), [
        [0,'#171717'],[.12,'#555'],[.24,'#ddd'],[.32,'#fafafa'],[.55,'#b0b0b0'],
        [.76,'#393939'],[.87,'#111'],[.96,'#aaa'],[1,'#333']
      ]);
      const nib = 'M0 0C-17-68-57-137-106-203L-76-322H76L106-203C56-129 17-68 0 0Z';
      fill(nib, metal);
      line(nib, '#333', 3);
      line('M-68-307L-92-206Q-35-130 0-23Q34-121 92-206L68-307', '#555', 3);
      line('M0-1V-158','#111',5);
      disk(0,-163,14,'#111');
      line('M-67-212Q0-289 67-212M-66-222Q0-298 66-222M-40-215L0-186L40-215','#555',3);
      fill('M0-236L15-219L0-202L-15-219Z','#2a2a2a');
      const grip = 'M-92-299Q-79-392-96-462Q-7-505 96-462Q80-392 92-299Q0-340-92-299Z';
      fill(grip, gradient(c.createLinearGradient(-92,0,92,0), [
        [0,'#111'],[.18,'#555'],[.26,'#ccc'],[.32,'#777'],[.63,'#0b0b0b'],[.92,'#333'],[1,'#111']
      ]));
      for (const y of [-449, -433, -321, -311, -299]) {
        c.save(); c.translate(0,y);
        line('M-92 0Q0-40 92 0', y === -311 ? '#111' : '#eee', 6);
        c.restore();
      }
    }

    function iris(c, gradient, line, fill, disk) {
      disk(312,236,125,gradient(c.createRadialGradient(312,236,49,312,236,124),
        [[0,'#242424'],[.28,'#aaa'],[.66,'#c0c0c0'],[.9,'#444'],[1,'#141414']]));
      c.save(); c.translate(312,236);
      for (let i=0; i<520; i++) {
        c.rotate(tau / 520);
        c.beginPath();
        c.moveTo(50 + 21 * random(), 0);
        c.quadraticCurveTo(84, random()*9 - 4, 88 + 34*random(), 0);
        c.strokeStyle = random() < .33 ? '#eaeaea' : '#333';
        c.lineWidth = random() * 2.4; c.stroke();
      }
      c.restore();
      disk(312,236,57,'#030303');
      c.beginPath(); c.arc(312,236,125,0,tau); c.clip();
      fill(eyeShape, gradient(c.createLinearGradient(0,137,0,265),[[0,'#000d'],[1,'#0000']]));
      disk(266,193,23,'#fff');
    }

    function eye(c, gradient, line, fill, disk) {
      const lid = 'M43 284C130 203 197 136 314 136C431 136 491 201 595 245';
      fill(eyeShape, gradient(c.createRadialGradient(308,292,100,308,292,280),
        [[0,'#fff'],[.5,'#eee'],[1,'#888']]));
      line(lid,'#272727',10);
      line('M53 286C183 340 275 389 413 350Q490 330 588 249','#595959',4);
      line('M83 217C206 75 329 51 459 134Q507 166 550 176','#aaa',6);
      line('M155 357Q317 452 488 347','#bbb',4);
      // Grow the lashes from the same two cubic curves as the upper lid.
      for (let i=0; i<135; i++) {
        const u = .12 + (i+random())/155;
        const t = (u*2) % 1, a = 1-t;
        const bezier = (p,q,r,s) => p*a**3 + 3*q*a*a*t + 3*r*a*t*t + s*t**3;
        const x = u < .5 ? bezier(43,130,197,314) : bezier(314,431,491,595);
        const y = u < .5 ? bezier(284,203,136,136) : bezier(136,136,201,245);
        const length = (32+random()*39)*sin(PI*u);
        const tilt = (u-.42)*1.9 + random()*.19;
        c.beginPath(); c.moveTo(x,y);
        c.quadraticCurveTo(x+tilt*length,y-length*.28,x+tilt*length*1.5,y-length);
        c.strokeStyle='#696969'; c.lineWidth=1.4+random(); c.stroke();
      }
    }

    function prototype(c, gradient, line, fill, disk) {
      // Three registered planes, from the construction grid to a finished interface.
      const i = layer;
      c.save(); c.translate(320, 371 - i*109); c.transform(.87,.39,-.83,.43,0,0);
      c.save(); c.translate(9,10); fill(face,'#333'); c.restore();
      fill(face, gradient(c.createLinearGradient(-170,-90,155,95), [[0,'#aaa'],[.52,'#f9f9f9'],[1,'#d7d7d7']]));
      line(face,'#202020',4);
      if (i === 0) {
        for (let x = -156; x<=156; x+=26) {c.fillStyle='#aaa'; c.fillRect(x,-115,2,230);}
        for (let y = -104; y<=104; y+=26) {c.fillStyle='#aaa'; c.fillRect(-173,y,346,2);}
      } else {
        line('M-181-76H181', '#444', 3);
        for (let j = 0; j < 3; j++) disk(-151+j*21, -100, 6, '#222');
        c.lineWidth=4; c.strokeStyle='#555';
        c.strokeRect(-155,-48,138,141);
        if (i === 1) {
          line('M-155-48L-17 93M-17-48L-155 93M9-43H147V92H9Z','#666',4);
        } else {
          fill('M-154 60L-102 0L-61 37L-37 13L-17 41V93H-154Z','#333');
          disk(-59,-11,18,'#555');
          line('M10-33H132','#222',12);
          line('M10 2H154M10 22H124','#666',5);
          c.fillStyle='#222'; c.fillRect(9,55,80,32);
        }
      }
      c.restore();
    }

    function leaf(c, gradient, line, fill) {
      c.translate(68,223);
      fill(petal, gradient(c.createLinearGradient(-62,0,61,0), [
        [0,'#242424'],[.24,'#555'],[.52,'#ddd'],[.62,'#fff'],[.9,'#999'],[1,'#333']
      ]));
      fill(petal, gradient(c.createLinearGradient(0,-220,0,-10),[[0,'#fff2'],[.34,'#0000'],[1,'#000e']]));
      line(petal,'#555',1.6);
      for (let j=0; j<9; j++) {
        c.beginPath(); c.moveTo(-8,-5);
        c.quadraticCurveTo(-70 + j*16,-119,0,-211+random()*20);
        c.strokeStyle='#0002'; c.lineWidth=2; c.stroke();
      }
    }

    if (name === 'summit') summit();
    else study({pen, eye, iris, prototype, petal:leaf}[name]);
    // Where parts overlap, the paper on the nearer surface masks the ink behind it.
    g.fillStyle = paper;
    g.save();
    if (name === 'petal') {
      g.translate(68,223);
      g.fill(new Path2D(petal));
    } else if (name === 'prototype') {
      g.translate(320,371-layer*109);
      g.transform(.87,.39,-.83,.43,0,0);
      g.fill(new Path2D(face));
    } else if (name === 'iris') {
      g.beginPath(); g.arc(312,236,125,0,tau); g.fill();
    }
    g.restore();
    g.fillStyle = ink;
    shades.forEach((path, i) => {
      g.globalAlpha = (i+1)/shades.length;
      g.fill(path);
    });
    layers.set(key, image);
    return image;
  }

  // Rotate the ribbon around its long axis. Each grain keeps the same position
  // on the surface throughout a turn, including the seam between revolutions.
  let wave;
  function wavePoints() {
    const tones = Array.from({length: 8}, () => []);
    let seed = 252;
    const random = () => ((seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 35500; i++) {
      const u = random(), v = 2*random()-1;
      const d = sin(PI*u)**.75 * (.48 + .3*cos(11*u-v) + .14*v);
      if (d < .03 || random() > d*2.5+.13) continue;
      const a = 7.7*u + 1.8*v, b = 13*u - 1.2*v;
      const y = 73*sin(a) + 34*cos(b) + 44*v;
      const z = 73*cos(a) - 34*sin(b) + 18*v;
      const shade = Math.floor(7*clamp(d*(.78 + random()*.58)));
      tones[shade].push(10+1080*u, y, z, .76+random()*1.74);
    }
    return tones;
  }

  function drawWave(g, t) {
    if (!wave) wave = wavePoints();
    const c = cos(t*tau), s = sin(t*tau);
    g.fillStyle = ink;
    wave.forEach((points,i) => {
      g.globalAlpha = (i+1)/wave.length;
      for (let k = 0; k < points.length; k += 4) {
        const size = points[k+3];
        g.fillRect(points[k], 168+points[k+1]*c-points[k+2]*s, size, size);
      }
    });
  }

  // The nib and the route marker use the same curves as their ink trails.
  function curve(d) {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);
    return {path, stroke:new Path2D(d), length:path.getTotalLength()};
  }
  const signature = curve('M42 455 Q56 422 94 431 C135 443 113 398 98 420 Q91 434 140 413');
  const route = curve('M130 402 Q156 354 231 336 T259 300 Q212 280 302 248 T305 200 Q248 177 320 146 T346 63');
  function trace(g, line, t) {
    const distance = line.length*t;
    g.lineCap = 'round';
    g.lineWidth = 3.3;
    g.strokeStyle = accent;
    g.setLineDash([distance,line.length+1]);
    g.stroke(line.stroke);
    return line.path.getPointAtLength(distance);
  }
  function dot(g,x,y,r) {
    g.fillStyle = accent;
    g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
  }

  function drawPen(g,t) {
    const p = trace(g,signature,ease(t));
    g.translate(p.x,p.y);
    g.rotate(-.06*(1-ease(t)));
    g.drawImage(plate('pen'),-140,-413);
  }

  function drawEye(g,t) {
    g.drawImage(plate('eye'),0,0);
    g.clip(new Path2D(eyeShape));
    // The pupil finds its focus beneath the stationary eyelids.
    const move = 1-ease(t/.73);
    g.translate(-26*move+4*sin(PI*t),6*move);
    g.drawImage(plate('iris'),0,0);
    dot(g,292+12*move,172+7*move,7+4*move);
  }

  function drawSummit(g,t) {
    g.drawImage(plate('summit'),0,0);
    const p = trace(g,route,ease((t-.06)/.94));
    dot(g,p.x,p.y,7);
  }

  function drawPrototype(g,t) {
    for (let i = 0; i < 3; i++) {
      const rise = ease((t-i*.19)/.62);
      g.globalAlpha = clamp(rise*4);
      g.drawImage(plate('prototype',i),0,(1-rise)*i*94);
    }
    g.translate(320,153);
    g.transform(.87,.39,-.83,.43,0,0);
    g.globalAlpha = ease((t-.72)/.28);
    g.fillStyle = accent;
    g.fillRect(9,55,80,32);
  }

  function drawBloom(g,t) {
    g.translate(320,260);
    // Open the inner petals first. Draw the outer ones behind them.
    const growth = 1-(1-t)**1.65;
    for (let i = 62; i >= 0; i--) {
      const radius = Math.sqrt(i/62);
      const open = ease((growth-.46*radius)/.54);
      if (!open) continue;
      const scale = (34+202*radius)/220;
      g.save();
      g.rotate(i*2.399963+.28-.42*(1-open));
      g.scale(scale*(.94+.12*cos(i*18))*(.46+.54*open), scale*open);
      g.drawImage(plate('petal',i%3),-68,-223);
      g.restore();
    }
    dot(g,0,0,11*ease(t*5));
  }

  const art = {
    wave: [drawWave,32000], pen: [drawPen,930], eye: [drawEye,820],
    summit: [drawSummit,1380], prototype: [drawPrototype,1080], bloom: [drawBloom,1260]
  };
  function draw(canvas,t) {
    const key = canvas.dataset.art;
    const width = key === 'wave' ? 1100 : 640;
    const height = key === 'wave' ? 336 : 520;
    const ratio = Math.min(2, Math.max(1, canvas.clientWidth*devicePixelRatio/width));
    const w = Math.round(width*ratio), h = Math.round(height*ratio);
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    const g = canvas.getContext('2d');
    g.clearRect(0,0,w,h);
    g.save();
    g.scale(w/width,h/height);
    art[key][0](g,t);
    g.restore();
  }

  // Hold lengths are measured in screen heights. There is no wheel/touch
  // interception or scroll correction, including when skipping a chapter.
  let total = 0;
  const ends = scenes.map(scene => total += Number(scene.dataset.hold || .78));
  const claudeIndex = scenes.indexOf(claude);
  const claudeStart = ends[claudeIndex-1];
  const beatLength = (ends[claudeIndex]-claudeStart)/3;
  section.style.setProperty('--pc-height','calc(var(--screen) * '+(total+1)+')');
  let pinned = false, height = 0, active = -1, started = 0, frame = 0;
  let current = null, previousTime = 0, target = 0, position = 0;
  let release = 0, dx = 0, dy = 0, flowerScale = 1;
  let beat = -1;

  // The wave has its own clock so the scroll loop can sleep while the title
  // is still. In the stacked layout it runs only when the canvas is on screen.
  let waveVisible = false, waveFrame = 0, waveTime = 0, waveLast = 0;
  function rotateWave(time) {
    if (waveLast) waveTime = (waveTime + time-waveLast) % art.wave[1];
    waveLast = time;
    draw(waveCanvas,waveTime/art.wave[1]);
    waveFrame = requestAnimationFrame(rotateWave);
  }
  function syncWave() {
    const running = waveVisible && !document.hidden && !reduced.matches && !print.matches &&
      (!pinned || artwork[active] === waveCanvas);
    if (running && !waveFrame) waveFrame = requestAnimationFrame(rotateWave);
    if (!running && waveFrame) {
      cancelAnimationFrame(waveFrame);
      waveFrame = waveLast = 0;
    }
  }

  function measureExit() {
    // Compare the two local coordinate systems before applying any transforms.
    const a = flower.getBoundingClientRect(), b = flowerSlot.getBoundingClientRect();
    dx = a.left + a.width/2 - b.left - b.width/2;
    dy = a.top + a.height/2 - stage.getBoundingClientRect().top
       - (b.top + b.height/2 - footer.getBoundingClientRect().top);
    flowerScale = a.height/b.height;
  }

  function handoff(amount) {
    if (amount === release) return;
    release = amount;
    chapters.classList.toggle('is-exiting',amount > 0);
    if (!amount) {
      finale.append(flower);
      flower.style.removeProperty('transform');
      chapters.style.removeProperty('--pc-copy');
      chapters.style.removeProperty('--pc-shift');
      return;
    }
    // Move the same canvas into the footer and compensate for its new position.
    // At the bottom its native size and location take over.
    if (flower.parentElement !== flowerSlot) flowerSlot.append(flower);
    const offset = 1-ease(amount);
    const y = dy*offset - height*(1-amount);
    flower.style.transform = 'translate('+dx*offset+'px,'+y+'px) scale('+(1+(flowerScale-1)*offset)+')';
    // Keep the copy below the petals on narrow screens until it has faded.
    chapters.style.setProperty('--pc-shift',height*Math.min(amount,.43)*.94+'px');
    chapters.style.setProperty('--pc-copy',1-ease(amount/.43));
  }

  function select(index,time) {
    if (index === active) return;
    if (active >= 0) scenes[active].classList.remove('is-current');
    active = index;
    syncWave();
    current = null;
    const scene = scenes[index];
    const step = steps.indexOf(scene);
    chapters.classList.toggle('is-reading',step >= 0);
    if (!scene) return;
    if (step >= 0) {
      counter.firstElementChild.textContent = String(step+1).padStart(2,'0');
      counter.style.setProperty('--progress',(step+1)/steps.length);
    }
    scene.classList.add('is-current');
    current = artwork[index] === waveCanvas ? null : artwork[index];
    started = time;
    // Direct jumps to the footer show the open flower immediately.
    if (position >= total && current === flower) started -= art.bloom[1];
  }

  function update(time) {
    frame = 0;
    const dt = previousTime ? time-previousTime : 16;
    previousTime = time;
    // A short low-pass filter takes the edge off wheel notches. Direct jumps
    // and the footer follow the document immediately.
    const distance = target-position;
    if (Math.abs(distance) > .7 || target >= total || position >= total) position = target;
    else position += distance*(1-Math.exp(-dt/55));
    if (Math.abs(position-target) < .001) position = target;
    const index = position < -.96 ? -1 : position >= total ? scenes.length-1 :
      ends.findIndex(end => end > position);
    select(index,time);
    const nextBeat = Math.max(-1,Math.min(2,Math.floor((position-claudeStart)/beatLength)));
    if (nextBeat !== beat) {
      beat = nextBeat;
      claude.style.setProperty('--beat',beat);
    }
    handoff(clamp(position-total));

    let drawing = false;
    if (current) {
      const duration = art[current.dataset.art][1];
      const t = Math.max(clamp((time-started)/duration),ease(release/.64));
      draw(current,t);
      drawing = t < 1;
      if (!drawing) current = null;
    }
    if (drawing || target !== position) frame = requestAnimationFrame(update);
    else previousTime = 0;
  }

  function onScroll() {
    if (!pinned) return;
    target = -section.getBoundingClientRect().top/height;
    if (target < -1 && active < 0) return;
    if (!frame) frame = requestAnimationFrame(update);
  }

  function refreshArt() {
    for (const canvas of pinned ? [artwork[active]] : artwork) {
      if (!canvas || canvas === current) continue;
      draw(canvas,canvas === waveCanvas ? waveTime/art.wave[1] : 1);
    }
  }

  function layout() {
    handoff(0);
    const motion = !reduced.matches && !print.matches;
    section.classList.toggle('is-pinned',motion);
    height = stage.clientHeight;
    // Large text and short windows use the same reading layout as reduced motion.
    const fits = motion && [...stage.children].every(el => el.offsetHeight <= height-20);
    section.classList.toggle('is-pinned',fits);
    if (pinned !== fits) {
      cancelAnimationFrame(frame);
      frame = previousTime = 0;
      select(-1,0);
      pinned = fits;
    }
    if (pinned) {
      if (flower.parentElement !== finale) finale.append(flower);
      measureExit();
      position = -section.getBoundingClientRect().top/height;
      onScroll();
    } else if (flower.parentElement !== flowerSlot) {
      // In the static layout the last headline leads straight into the flower.
      flowerSlot.append(flower);
    }
    refreshArt();
    syncWave();
  }

  function palette() {
    ink = portfolioPalette.ink;
    paper = portfolioPalette.paper;
    accent = portfolioPalette.red.css;
    layers.clear();
  }

  // Start preparing the drawings near the section, one part per idle period.
  const idle = window.requestIdleCallback || (fn => setTimeout(fn,60));
  const parts = [['pen'],['eye'],['iris'],['summit'],['prototype'],['prototype',1],
    ['prototype',2],['petal'],['petal',1],['petal',2]];
  let nearby = false, queued = false;
  function prepare() {
    if (queued || !nearby || !pinned) return;
    const missing = parts.find(([name,i=0]) => !layers.has(name+i));
    if (!missing) return;
    queued = true;
    idle(() => {
      queued = false;
      if (nearby && pinned) plate(...missing);
      prepare();
    },{timeout:220});
  }
  new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    prepare();
  }, {rootMargin:'120% 0px'}).observe(section);
  new IntersectionObserver(([entry]) => {
    waveVisible = entry.isIntersecting;
    syncWave();
  }).observe(waveCanvas);
  document.addEventListener('visibilitychange',syncWave);
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',layout);
  reduced.addEventListener('change',layout);
  print.addEventListener('change',layout);
  document.addEventListener('portfolio-theme-change',() => { palette(); refreshArt(); prepare(); });
  palette();
  layout();
  document.fonts.ready.then(layout);
})();
