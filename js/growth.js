// Four reversible, scroll-driven illustrations. Generate the stippling once,
// then move the parts of each drawing in their own local coordinates.
(() => {
const section = document.getElementById('growth');
const layer = document.querySelector('.growth-layer');
const nav = document.querySelector('.site-nav');
if (!section || !layer) return;
const index = layer.querySelector('.gr-index');
const workTitle = document.getElementById('work-title');
const canvas = layer.querySelector('canvas'), ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 720px)');
const {PI, sin, cos, sqrt, hypot, atan2, log, min, max, abs, floor, round, ceil, exp, pow} = Math;
const TAU = 2 * PI;
const clamp = t => min(1, max(0, t));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const smooth = (a, b, t) => ease((t - a) / (b - a));
const rng = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

// Each part owns its dots. Lines also remember their distance parameter t,
// so stems, cracks and feathers can reveal from one end without reshuffling.
function sketch(seed, N) {
  const random = rng(seed);
  let dots;
  const part = draw => { dots = []; draw(); return dots; };
  const n = f => round(f * N);
  const gauss = () => (random() + random() + random() - 1.5) / 1.5;
  const add = (x, y, s = 1, a = 1, t = 0) => dots.push({x, y, s: s * (.71 + random() * .58), a, t});
  // Fill an ellipse. shade(u, v) is the tone at u, v in the unit disc: darker tones get more, bolder dots.
  function blob(cx, cy, rx, ry, count, {shade = () => 1, turn = 0, warp = null, s = 1} = {}) {
    const c = cos(turn), sn = sin(turn);
    for (let k = 0, tries = 0; k < count && tries < count * 60; tries++) {
      const r = sqrt(random()), t = random() * TAU;
      let u = r * cos(t), v = r * sin(t);
      const tone = clamp(shade(u, v));
      if (random() > .12 + .88 * tone) continue;
      if (warp) [u, v] = warp(u, v);
      const x = cx + u * rx * c - v * ry * sn, y = cy + u * rx * sn + v * ry * c;
      add(x, y, s, .35 + .65 * tone); k++;
    }
  }
  // Dots along a curve f(t), scattered across its width.
  function line(f, count, width = .008, {s = 1, a = 1, taper = 0, start = 0} = {}) {
    for (let k = 0; k < count; k++) {
      const t = random(), [x0, y0] = f(max(0, t - .002)), [x1, y1] = f(min(1, t + .002)), [x, y] = f(t);
      const l = hypot(x1 - x0, y1 - y0) || 1, w = width * (1 - taper * t) * gauss();
      const px = x - (y1 - y0) / l * w, py = y + (x1 - x0) / l * w;
      add(px, py, s, a, mix(start, 1, t));
    }
  }
  const curve = (p0, p1, p2, p3) => t => {
    const q = 1 - t, A = q * q * q, B = 3 * q * q * t, C = 3 * q * t * t, D = t * t * t;
    return [A * p0[0] + B * p1[0] + C * p2[0] + D * p3[0], A * p0[1] + B * p1[1] + C * p2[1] + D * p3[1]];
  };
  const straight = (p, q) => t => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
  function leaf(x, y, length, width, angle, {blade = 0, edge = 0, rib = 0, s = 1, tone = .5} = {}) {
    const c = cos(angle), sn = sin(angle);
    const at = (u, v) => [x + u * length * c - v * sn, y + u * length * sn + v * c];
    const half = u => width * sin(PI * u) ** .75 * (1 - .3 * u);
    for (let k = 0; k < blade; k++) {
      const u = random(), e = random() * 2 - 1;
      add(...at(u, e * half(u)), s * .85, tone * (.55 + .45 * abs(e)));
    }
    for (let k = 0; k < edge; k++) {
      const u = random();
      add(...at(u, (random() < .5 ? -1 : 1) * half(u) + gauss() * .003), s * .8, .85);
    }
    line(u => at(u * .97, 0), rib, .004, {s});
  }
  return {part, n, random, gauss, add, blob, line, curve, straight, leaf};
}

const red = portfolioPalette.red, NODE = 3.8, STROKE = 1.5;

function dot(x, y, r, color, a) {
  if (a < .01) return;
  ctx.globalAlpha = min(1, a); ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function beacon(x, y, a, glow = 1) {
  if (a < .003) return;
  const radius = NODE, halo = radius * 6.8;
  ctx.globalAlpha = .68 * a * glow;
  ctx.drawImage(red.light, x - halo, y - halo, halo * 2, halo * 2);
  dot(x, y, radius, red.css, a);
  dot(x, y, radius * .42, red.hi, a * glow);
}

// Batch circles by opacity. Keep fades continuous even when many dots share
// the same tone, particularly when fading the last spiral arms.
const BUCKETS = 20;
const buckets = Array.from({length: BUCKETS}, () => []);
const used = new Uint32Array(BUCKETS);
function push(x, y, r, a) {
  if (a < .015 || r < .075) return;
  const b = min(BUCKETS - 1, floor(a * BUCKETS)), list = buckets[b], i = used[b];
  list[i] = x; list[i + 1] = y; list[i + 2] = r;
  used[b] += 3;
}
function flush(color, opacity) {
  ctx.fillStyle = color;
  for (let b = 0; b < BUCKETS; b++) {
    const list = buckets[b];
    if (!used[b]) continue;
    ctx.globalAlpha = opacity * (b + .5) / BUCKETS;
    ctx.beginPath();
    for (let i = 0; i < used[b]; i += 3) {
      ctx.moveTo(list[i] + list[i + 2], list[i + 1]);
      ctx.arc(list[i], list[i + 1], list[i + 2], 0, TAU);
    }
    ctx.fill();
    used[b] = 0;
  }
}
let ink, paper, scale, grain, night;
function point(x, y, size, alpha) {
  push(x * scale, y * scale, size * grain, alpha);
}
function partAt(dots, opacity, x = 0, y = 0, sx = 1, sy = sx, angle = 0) {
  if (opacity < .01) return;
  const c = cos(angle), s = sin(angle);
  for (const d of dots) {
    point(x + d.x * sx * c - d.y * sy * s, y + d.x * sx * s + d.y * sy * c, d.s, d.a * opacity);
  }
}
function reveal(dots, amount, alpha = 1) {
  for (const d of dots) point(d.x, d.y, d.s, d.a * alpha * smooth(d.t * .92, d.t * .92 + .08, amount));
}

// Seed. Roots and shoots share the soil line and never move it.
function plant(N) {
  const {part, n, blob, line, curve, straight, leaf} = sketch(1009, N);
  const soil = part(() => {
    line(straight([-.72, .44], [.72, .44]), n(.13), .006, {s: .85, a: .82});
    blob(0, .56, .61, .13, n(.09), {shade: (u, v) => (1 - abs(u)) * (.65 - .35 * v), s: .7});
  });
  const seed = part(() => blob(0, 0, .106, .061, n(.085), {turn: -.35, shade: (u, v) => .43 + .3 * u + .35 * v}));
  const roots = [-.035, .12, -.19, .23, -.26].map((x, i) => part(() => {
    const root = curve([0, .44], [x * .09, .56], [x * .8, .54], [x, .76 - i * .033]);
    line(root, n(.024), .009, {taper: .85, s: .87});
    const [u, v] = root(.57);
    line(straight([u, v], [u + x * .33, v + .067]), n(.006), .003, {s: .68, start: .57});
  }));
  const stem = curve([0, .44], [-.065, .21], [.067, -.19], [.015, -.54]);
  const trunk = part(() => line(stem, n(.12), .025, {taper: .71}));
  const blade = () => part(() => leaf(0, 0, .207, .076, 0,
    {blade: n(.031), edge: n(.017), rib: n(.009), tone: .73}));
  const crown = [blade(), blade()];
  const twigs = [.28, .46, .61, .76].map((u, i) => {
    const side = i % 2 ? -1 : 1, [x, y] = stem(u);
    const end = [x + side * (.227 - i * .025), y - .155];
    const path = curve([x, y], [x + .1 * side, y - .03], [end[0], y - .065], end);
    return {side, path, twig: part(() => line(path, n(.033), .012, {taper: .68})), leaves: [blade(), blade()]};
  });
  return (p, sample) => {
    const split = smooth(.1, .34, p), sprout = smooth(.17, .403, p), grow = smooth(.505, .835, p);
    const height = .475 * sprout + .525 * grow;
    const [x, y] = stem(height);
    const tip = [x, mix(.366, y, split)];
    if (sample) return tip;
    partAt(soil, 1);
    partAt(seed, 1 - split, 0, .368 + split * .035, 1 - split * .4);
    roots.forEach((root, i) => reveal(root, smooth(.08 + i * .089, .38 + i * .106, p), .83));
    reveal(trunk, height);
    const unfurl = smooth(.235, .408, p);
    crown.forEach((leaf, i) => {
      const turn = (i ? -1 : 1) * unfurl * (1.05 - grow * .59);
      partAt(leaf, unfurl, x, y, (1.13 - grow * .2) * unfurl, unfurl, -PI / 2 + turn);
    });
    twigs.forEach(({side, path, twig, leaves}, i) => {
      const start = .478 + .063 * i;
      reveal(twig, smooth(start, start + .15, p));
      leaves.forEach((leaf, j) => {
        const [u, v] = path(j ? .55 : 1);
        const leafOpen = smooth(start + (j ? .083 : .128), start + .231, p);
        const length = leafOpen * (j ? .61 : 1 - i * .057);
        partAt(leaf, leafOpen, u, v, length, length, -PI / 2 + side * (j ? -.18 : .83 * leafOpen));
      });
    });
    return tip;
  };
}

// Hatch. Both shell halves come from one egg. The eye, head and beak
// stay together as the chick lifts off and its two wings unfold.
function hatch(N) {
  const {part, n, blob, line, curve, add, random} = sketch(1220, N);
  const crack = x => {
    const k = (x + .29) / .58 * 7;
    return .04 - .075 * abs(k - 2 * round(k / 2));
  };
  const shell = part(() => blob(0, .04, .326, .418, n(.71), {
    warp: (u, v) => [u * (.84 + .16 * v), v],
    shade: (u, v) => .31 + .18 * u + .22 * v + .4 * (u * u + v * v) ** 2
  }));
  const seam = part(() => line(t => {
    const x = mix(-.27, .27, t); return [x, crack(x)];
  }, n(.094), .005, {s: 1.16}));
  const shade = (u, v) => .32 + .18 * u + .22 * v + .38 * (u * u + v * v);
  const shadow = part(() => blob(.026, .485, .294, .032, n(.061), {shade: u => 1 - abs(u), s: .72}));
  const head = part(() => blob(0, 0, .161, .148, n(.184), {shade}));
  const body = part(() => blob(0, 0, .302, .116, n(.2), {shade}));
  const beak = part(() => {
    for (let i = 0; i < n(.025); i++) {
      const x = random();
      add(.127 * x, .011 * x + (1 - x) * .061 * (random() - .5));
    }
  });
  const tail = part(() => {
    for (let i = 0; i < 6; i++) line(curve([0, 0], [-.092, .026], [-.165, .027 * i], [-.305, .05 * i - .055]),
      n(.018), .019, {taper: .67});
  });
  const wings = [0, 1].map(near => part(() => {
    for (let i = 0; i < 12; i++) {
      const a = -PI * (.87 - i * .035), r = .524 + .172 * sin(PI * i / 12);
      line(curve([0, 0], [cos(a + .38) * r * .41, sin(a + .38) * r * .41],
        [cos(a - .085) * r * .78, sin(a - .085) * r * .78], [cos(a) * r, sin(a) * r]),
        n(near ? .027 : .016), .037, {taper: .86, s: near ? .99 : .85});
    }
  }));
  return (p, sample) => {
    const fracture = smooth(.053, .244, p), open = smooth(.31, .507, p);
    const lift = smooth(.607, .85, p), leave = smooth(.612, .798, p);
    const hatch = smooth(.33, .508, p);
    const x = mix(-.004, .346, lift), y = mix(.022, -.144, hatch) + .105 * lift - .048 * sin(PI * lift);
    const headSize = (.36 + .64 * hatch) * (1 - .33 * lift);
    const trace = -.27 + .54 * fracture;
    const tip = [mix(trace, x + .057 * headSize, open), mix(crack(trace), y - .024 * headSize, open)];
    if (sample) return tip;
    const tilt = -.39 * open - leave * .46, c = cos(tilt), s = sin(tilt);
    partAt(shadow, 1 - leave);
    for (const d of shell) {
      const dy = d.y - crack(d.x);
      const cut = smooth((d.x + .28) / .64, (d.x + .28) / .64 + .09, fracture);
      const alpha = d.a * (abs(dy) < .021 ? 1 - cut : 1) * (1 - leave);
      if (dy < 0) point(c * d.x - s * d.y - open * .082 - leave * .126,
        s * d.x + c * d.y - open * .385 + leave * .195, d.s, alpha);
      else point(d.x, d.y + .018 * open + .13 * leave, d.s, alpha);
    }
    reveal(seam, fracture, 1 - leave);
    partAt(head, hatch, x, y, headSize);
    partAt(beak, hatch, x + headSize * .126, y + .024, headSize);
    const bx = x - .331 * lift, by = y + .121;
    partAt(body, smooth(.575, .716, p), bx, by, .3 + .7 * lift, .87 + .13 * lift, -.195);
    partAt(tail, lift, bx - .221 * lift, by + .042, lift);
    wings.forEach((wing, i) => {
      const fan = smooth(.618 + i * .035, .828 + i * .045, p);
      const w = (.26 + .83 * fan) * (i ? 1 : .81);
      partAt(wing, fan * (i ? 1 : .46), bx + (i ? .04 : -.016), by - .04,
        w, w * (.31 + .69 * fan), (fan - 1) * .59 + (i ? .09 : -.29));
    });
    return tip;
  };
}

// Leaf. The petiole and midrib are a single continuous trunk. Each pair
// of veins stays attached to it and sprouts its own smaller branches.
function tree(N) {
  const {part, n, random, blob, line, curve, straight, leaf} = sketch(1431, N);
  const blade = part(() => leaf(0, .506, 1.14, .36, -PI / 2,
    {blade: n(.37), edge: n(.134), tone: .41}));
  const axis = part(() => line(straight([0, .67], [0, -.634]), n(.227), .01, {taper: .66}));
  const ground = part(() => line(straight([-.56, .67], [.56, .67]), n(.096), .007, {s: .8, a: .68}));
  const branches = [];
  for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
    const u = .089 + i * .118 + .024 * random();
    const veinStart = .506 - 1.14 * u;
    const start = .264 - i * .118 + (random() - .5) * .092;
    const reach = side * (.48 + .151 * sin(i * .78) - i * .042 + .085 * random());
    const end = start - .25 - random() * .123 + i * .021;
    const branch = curve([0, start], [reach * (.09 + .27 * random()), start - .163],
      [.61 * reach, end + .158 * random()], [reach, end]);
    const veins = part(() => line(t => {
      const v = u + t * .168;
      return [side * .316 * t * sin(PI * v) ** .75 * (1 - .3 * v), veinStart - t * .192];
    }, n(.032), .007, {taper: .62}));
    for (const d of veins) {
      const [x, y] = branch(d.t);
      d.bx = x; d.by = y;
    }
    const twigs = part(() => {
      for (let j = 0; j < 4; j++) {
        const [x, y] = branch(.41 + j * .168);
        const dx = side * (j % 2 ? .135 : -.042) * (1 - i * .069);
        const dy = -.056 - .129 * random();
        line(curve([x, y], [x + dx * .55, y - .03], [x + dx * .84, y + dy * .6], [x + dx, y + dy]),
          n(.0058), .006, {s: .87, taper: .72});
        blob(x + dx, y + dy, .115, .081, n(.014), {s: .85, shade: (a, b) => .49 + .28 * b});
      }
    });
    branches.push({veins, twigs, i});
  }
  return (p, sample) => {
    const bare = smooth(.097, .357, p), spread = smooth(.445, .773, p);
    const tilt = .44 - .248 * bare - .192 * spread;
    const c = cos(tilt), s = sin(tilt);
    const y = .67 - 1.304 * smooth(.03, .825, p);
    const tip = [-s * y, c * y];
    if (sample) return tip;
    partAt(blade, 1 - .83 * bare - .17 * spread, 0, 0, 1, 1, tilt);
    partAt(axis, 1, 0, 0, 1 + 3 * spread, 1, tilt);
    partAt(ground, smooth(.66, .8, p));
    for (const {veins, twigs, i} of branches) {
      const grow = smooth(.39 + i * .014, .679 + i * .014, p);
      for (const d of veins) {
        const x = mix(d.x, d.bx, grow), y = mix(d.y, d.by, grow);
        point(c * x - s * y, s * x + c * y, d.s * (.81 + .25 * grow), d.a * (.79 + .21 * bare));
      }
      const fill = smooth(.67 + i * .013, .804 + i * .013, p);
      partAt(twigs, fill, 0, 0, 1, 1, tilt);
    }
    return tip;
  };
}

// Scale changes continuously. The original sphere becomes Earth and stays
// on the third orbit as the camera pulls back to reveal the solar system.
function space(N) {
  const rad = PI / 180, rand = rng(22892);
  const noise = () => (rand() + rand() + rand() + rand() - 2) * 1.73;
  // Simplified coastlines, sampled on a sphere. Latitude runs north to south.
  const coasts=[
    [[-17,15],[-16,24],[-10,30],[-5,36],[8,37],[12,33],[20,31],[22,33],[31,31],[35,24],[43,12],[51,12],[48,5],[41,-2],[40,-11],[35,-17],[36,-24],[29,-33],[19,-35],[12,-19],[13,-10],[8,3],[2,6],[-7,5],[-14,10]],
    [[-10,36],[-9,44],[-1,44],[-5,48],[4,52],[9,55],[14,54],[25,59],[19,60],[26,66],[23,68],[18,59],[10,56],[5,61],[14,68],[24,71],[32,70],[41,67],[38,63],[56,68],[69,71],[74,68],[86,74],[101,77],[118,73],[130,71],[141,57],[153,51],[137,47],[126,38],[120,40],[122,30],[115,23],[108,21],[109,12],[104,9],[100,14],[102,2],[96,10],[94,17],[88,22],[84,19],[80,14],[78,8],[75,9],[72,20],[68,24],[58,25],[56,28],[48,30],[41,38],[35,36],[27,37],[28,41],[37,42],[31,46],[23,42],[23,36],[18,40],[14,45],[12,44],[17,39],[15,37],[8,44],[2,42],[-1,38]],
    [[35,31],[45,36],[48,30],[54,24],[57,25],[59,21],[51,16],[44,13],[39,21]],
    [[44,-14],[50,-12],[49,-17],[45,-25],[43,-24]], [[-6,50],[1,51],[-1,55],[-3,59],[-6,57],[-4,53]],
    [[-9,51],[-6,53],[-7,55],[-11,54]], [[-22,64],[-13,66],[-23,67]],
    [[-58,60],[-42,60],[-23,70],[-20,80],[-45,83],[-65,75]],
    [[-80,9],[-72,12],[-62,10],[-50,1],[-39,-4],[-35,-7],[-40,-18],[-49,-29],[-54,-35],[-62,-41],[-67,-55],[-72,-50],[-72,-17],[-80,-7]],
    [[-91,18],[-84,22],[-81,25],[-76,36],[-70,42],[-55,48],[-61,56],[-79,63],[-91,62]],
    [[96,6],[104,1],[110,-7],[106,-6]],[[112,6],[119,7],[117,-3],[110,-4]]
  ];
  function land(x,y) {
    if(y < -72 + 4*sin(x*.13)) return true;
    for (const list of coasts) {
      let inside=false;
      for(let i=0,j=list.length-1;i<list.length;j=i++){
        const a=list[i],b=list[j];
        if((a[1]>y)!==(b[1]>y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
      }
      if(inside)return true;
    }
    return false;
  }
  const globe=[];
  const samples = N * 6;
  for(let i=0;i<samples;i++){
    const lon=(i*137.50776+rand()*1.85)%360-180;
    const y=1-2*(i+rand())/samples, r=sqrt(1-y*y);
    const solid=land(lon, Math.asin(y)/rad);
    globe.push({y,r,t:lon*rad,solid,s:.59+rand()*.78,o:.56+.44*rand(),water:rand()<.52});
  }
  const planets=[[.18,.017,2.4],[.275,.023,4.86],[.40,.035,.18],[.52,.021,3.8],[.69,.055,2.73],[.89,.048,5.8]];
  const stars=[];
  const count = N * 3;
  for(let i=0;i<count;i++){
    const j=i%6, core=i<count*.192, field=i>=count*.837, k=rand(), a=rand()*TAU;
    const r=core ? .014+.115*abs(noise()) : field ? sqrt(k)*1.08 : .055+.925*pow((j+k)/6,1.31);
    const scatter=noise(), v=noise();
    const turn=core||field?a:2.62*log(1+7*r)+PI*(Math.floor(i/6)%2)+.15*scatter;
    const size=(.35+rand()*.47)*(rand()<.027?1.9:1);
    const weight=core ? .86 : field ? .28 : (1-r*.31)*(.6+.4*exp(-abs(scatter)));
    // Fix each star's winding once so it never flips direction as the two views turn.
    const speed=1.8*pow(.4/planets[j][0],1.5);
    const target=turn+TAU*round((a+.19*speed-turn)/TAU);
    stars.push({j,r,target,speed,a,v,core,size,weight,amp:rand()*.54+.46});
  }

  function ellipse(x, y, rx, ry, alpha, width = .85) {
    if (alpha < .002) return;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.globalAlpha = min(1, alpha * (night ? 1.5 : 1)); ctx.strokeStyle = ink; ctx.lineWidth = width;
    ctx.stroke();
  }

  function earth(x, y, r, p, alpha) {
    const map = smooth(-.154, -.01, p);
    const fade = 1 - smooth(.23, .38, p), a = alpha * fade;
    const orbit = smooth(-.277, -.166, p);
    const angle = -.59 + (p < 0 ? 1.04 : 6.7) * p - .57 * (1 - smooth(-.296, -.171, p));
    const u = r * 1.54 * cos(angle), v = r * .57 * sin(angle);
    const mx = x + u * cos(-.23) - v * sin(-.23), my = y + v * cos(-.23) + u * sin(-.23);
    const moon = () => {
      dot(mx, my, r * .153, paper, a * orbit);
      ellipse(mx, my, r * .15, r * .15, .45 * a * orbit, .7);
      for (let i = 0; i < 160; i++) {
        const q = stars[i], d = sqrt((i + .5) / 160), dx = cos(q.a) * d, dy = sin(q.a) * d;
        push(mx + dx * r * .15, my + dy * r * .15, q.size * grain * 1.17, .55 + (dx + dy) * .28);
      }
      flush(ink, a * orbit);
    };
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.23);
    ellipse(0, 0, 1.54 * r, .57 * r, .265 * a * orbit);
    ctx.restore();
    if (angle < 0 && orbit > 0) moon();
    dot(x, y, r, paper, alpha);
    ellipse(x, y, r, r, .36 * a * map);
    ellipse(x, y, r * 1.04, r * 1.04, .14 * a * map, .67);
    if (a > .003) {
      const size = grain * .98 * pow(r / scale / .49, .74);
      for (const d of globe) {
        const t = d.t - .14 - 1.2 * p, z = d.r * cos(t);
        if (z <= 0) continue;
        const x1 = d.r * sin(t), y1 = -d.y;
        const shade = .45 * x1 + .5 * y1 - .45 * z;
        const land = d.solid ? (night ? 1.08 : .91) + .32 * shade : d.water ? .13 + .225 * (shade + .95) ** 2 : 0;
        const tone = mix(.076 + .38 * (shade + .95) ** 2, land, map);
        push(x + x1 * r, y + y1 * r, d.s * size * (d.solid ? 1 : 1 - .27 * map), d.o * tone);
      }
      flush(ink, a);
    }
    if (angle >= 0 && orbit > 0) moon();
    dot(x, y, r, ink, (1 - fade) * alpha);
  }

  return (t, sample, alpha) => {
    const p = (t - .345) / .655;
    const zoom = smooth(.12, .42, p), unwind = smooth(.448, .72, p);
    const grow = smooth(.59, .795, p), tilt = mix(.36, .57, unwind);
    const orbitScale = scale * exp(2.64 * (1 - zoom));
    const radius = mix(scale, min(vw * .46, scale * 2.13), grow);
    const phase = j => planets[j][2] + (p - .37) * 1.8 * pow(.4 / planets[j][0], 1.5);
    const angle = phase(2), follow = .4 * (scale * smooth(.126, .34, p) - orbitScale);
    const cx = follow * cos(angle), cy = follow * tilt * sin(angle);
    // One point rounds Earth, crosses to the sun and stays at the core of the spiral.
    const rotation = -.27 + .085 * unwind;
    const ex = cx + orbitScale * .4 * cos(angle), ey = cy + orbitScale * .4 * tilt * sin(angle);
    const r = orbitScale * .035 * mix(.78, 1, smooth(-.292, -.02, p));
    const arc = mix(-1.28, .25, smooth(-.32, .19, p));
    const transfer = smooth(.265, .366, p);
    const x = mix(ex + .98 * r * cos(arc), cx, transfer);
    const y = mix(ey + .98 * r * sin(arc), cy, transfer);
    const tip = [(x * cos(rotation) - y * sin(rotation)) / scale, (y * cos(rotation) + x * sin(rotation)) / scale];
    if (sample) return tip;
    ctx.save();
    if (p < .72) {
      ctx.beginPath();
      ctx.arc(0, 0, scale * (1 + smooth(.535, .715, p)), 0, TAU);
      ctx.clip();
    }
    ctx.rotate(rotation);
    const system = smooth(.165, .32, p) * (1 - smooth(.475, .635, p));
    if (system > 0) {
      for (const [r] of planets) ellipse(cx, cy, r * orbitScale, r * orbitScale * tilt, .23 * system * alpha, 1);
    }
    if (unwind > 0 || system > 0) {
      const spin = 1.07 * (p - .56), starSize = mix(.64, 1.3, unwind) * grain;
      for (const d of stars) {
        const initial = d.a + (p - .37) * d.speed;
        const target = d.target + spin / (.51 + d.r);
        const spinUp = smooth(.453 + .006 * d.j, .686 + .008 * d.j, p);
        const theta = mix(initial, target, spinUp);
        const dist = mix(orbitScale * planets[d.j][0], radius * d.r, spinUp);
        const x = cx + dist * cos(theta);
        const y = cy + dist * tilt * sin(theta) + d.v * spinUp * radius * (d.core ? .039 : .023);
        const weight = (.16 * system * (1 - spinUp) + d.weight * spinUp) * d.amp;
        push(x, y, d.size * starSize, weight * (night ? 1.32 : 1));
      }
      flush(ink, alpha);
    }
    if (system > 0) {
      planets.forEach(([r, size], j) => {
        if (j === 2) return;  // Earth follows this orbit from the beginning
        const q = phase(j), x = cx + r * orbitScale * cos(q), y = cy + r * orbitScale * tilt * sin(q);
        const b = size * orbitScale, opacity = system * alpha;
        if (j === 5) ellipse(x, y, b * 1.87, b * .42, .74 * opacity, 1);
        dot(x, y, b, paper, opacity);
        dot(x, y, b, ink, opacity * .86);
        dot(x - b * .26, y - b * .32, b * .42, paper, .22 * opacity);
      });
    }
    if (p < .62) earth(ex, ey, r, p, alpha * (1 - smooth(.48, .62, p)));
    const sun = smooth(.26, .36, p) * (1 - unwind) * alpha;
    dot(cx, cy, .07 * orbitScale, ink, sun);
    ctx.restore();
    return tip;
  };
}

// Scroll lengths use hundredths of a viewport. The still poses also define
// the reduced-motion crossfades, without camera or orbital motion.
const STAGES = [
  {length: 126, build: plant, still: [0, .46, 1]},
  {length: 134, build: hatch, still: [0, .285, .56, 1]},
  {length: 126, build: tree, still: [0, .395, 1]},
  {length: 232, build: space, still: [.145, .232, .365, .628, .895]},
];
let builtN = 0, built = [];
function picture(i) {
  const N = narrow.matches ? 1440 : 2420;
  if (builtN !== N) { builtN = N; built = []; }
  return built[i] || (built[i] = STAGES[i].build(N));
}

// ---- the route: scroll lengths in viewport heights ----
const LEAD = 22, GAP = 40, TAIL = 94;
const plan = [];
let total = LEAD;
STAGES.forEach((stage, i) => {
  plan.push({kind: 'stage', i, from: total, to: total += stage.length});
  if (i < STAGES.length - 1) plan.push({kind: 'gap', i, from: total, to: total += GAP});
});
section.style.setProperty('--growth-length', (total + TAIL) / 100);   // overlap the final stars with the work heading

const captions = [...section.querySelectorAll('[data-caption]')].map(source => {
  const p = document.createElement('p');
  p.className = 'gr-caption'; p.textContent = source.textContent;
  layer.append(p);
  return {p, shown: -1};
});

let vw, vh, R, centerY, dpr, top, unitPx, fibre, title;
const bez = (L, t) => { const q = 1 - t, a = q * q * q, b = 3 * q * q * t, c = 3 * q * t * t, d = t * t * t;
  return [a * L[0][0] + b * L[1][0] + c * L[2][0] + d * L[3][0], a * L[0][1] + b * L[1][1] + c * L[2][1] + d * L[3][1]]; };
function layout() {
  vw = layer.clientWidth || innerWidth; vh = layer.clientHeight || innerHeight;
  const textHeight = max(0, ...captions.map(c => c.p.offsetHeight));
  // Keep the caption above the floating navigation, including in landscape.
  const bottom = nav?.getBoundingClientRect().top || vh;
  R = min(vh * .303, vw * .435, max(44, (bottom - textHeight - 60) * .5));
  centerY = max(R + 8, min(vh * .48, bottom - R - textHeight - 36));
  for (const c of captions) c.shown = -1;
  dpr = min(2, devicePixelRatio || 1);
  canvas.width = round(vw * dpr); canvas.height = round(vh * dpr);
  top = section.getBoundingClientRect().top + scrollY;
  unitPx = section.offsetHeight / (total + TAIL);
  // The brain's lit fibre, in screen pixels. The world is laid out in those same pixels.
  const exit = window.brainMotion?.exit();
  fibre = exit ? [exit.a, exit.c1, exit.c2, exit.b].map(q => [q.x, q.y])
    : [[vw * .36, vh * .62], [vw * .4, vh * .5], [vw * .5, vh * .5], [vw * .6, vh * .42]];
  // Measure the unsplit heading box, independent of the letters' entrance animation.
  const rect = workTitle.getBoundingClientRect();
  title = {x: rect.right + max(7, rect.height * .15), y: rect.top + scrollY + rect.height * .79, height: rect.height};
}

// Sample the same geometry that plots each illustration. A short, distance-limited
// trail works in either scroll direction without recording any previous frames.
function signal(at, t, alpha = 1, span = .12, glow = 1) {
  if (alpha < .003) return;
  const [x, y] = at(t);
  const length = min(58, R * .27);
  let u = x, v = y, distance = 0;
  ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 1; i <= 16 && span > 0 && distance < length; i++) {
    const previous = max(0, t - i * span / 16);
    const [a, b] = at(previous);
    const step = hypot(a - u, b - v), f = min(1, (length - distance) / (step || 1));
    u = mix(u, a, f); v = mix(v, b, f);
    distance += step;
    ctx.lineTo(u, v);
    if (previous === 0) break;
  }
  if (distance > NODE) {
    const trail = ctx.createLinearGradient(x, y, u, v);
    trail.addColorStop(0, red.css); trail.addColorStop(1, red.css + '00');
    ctx.globalAlpha = .86 * alpha;
    ctx.strokeStyle = trail;
    ctx.lineWidth = STROKE;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke();
  }
  beacon(x, y, alpha, glow);
}

// Parameterize the connecting curves by distance, so a sharp bend doesn't
// accelerate the point. Only the beginning and end of each flight ease.
function fly(path, travel, alpha = 1, glow = 1) {
  if (travel === 0 || travel === 1) {
    const [x, y] = path(travel);
    beacon(x, y, alpha, glow);
    return;
  }
  const lengths = [0], steps = 24;
  let prev = path(0);
  for (let i = 1; i <= steps; i++) {
    const p = path(i / steps);
    lengths.push(lengths[i - 1] + hypot(p[0] - prev[0], p[1] - prev[1]));
    prev = p;
  }
  signal(f => {
    const d = f * lengths[steps];
    let i = 1;
    while (i < steps && lengths[i] < d) i++;
    const ratio = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    return path((i - 1 + ratio) / steps);
  }, travel, alpha, .42 * (1 - smooth(.8, 1, travel)), glow);
}

const last = STAGES.length - 1;
let chapter = -1;
function label(i, opacity, caption) {
  if (chapter !== i) {
    chapter = i;
    index.firstElementChild.textContent = String(i + 1).padStart(2, '0');
    index.style.setProperty('--progress', (i + 1) / STAGES.length);
  }
  index.style.opacity = opacity;
  captions.forEach((c, j) => {
    const value = i === j ? round(caption * 1000) / 1000 : 0;
    if (value === c.shown) return;
    c.shown = value;
    c.p.style.opacity = value;
    const y = centerY + R + 19 + (reduced.matches ? 0 : (1 - value) * 8);
    c.p.style.transform = 'translate(-50%, ' + y.toFixed(2) + 'px)';
  });
}

// Draw the chapter in its own circle, returning the red thread's attachment
// point in scene coordinates for the next chapter to pick up.
function illustration(i, pose, alpha, x = 0, y = 0, radius = R, lit = true) {
  const draw = picture(i);
  scale = radius;
  grain = max(.92, 1.46 * R / 280) * sqrt(radius / R) * (night ? 1.1 : 1);
  const location = p => {
    const [u, v] = draw(p, true);
    return [x + u * radius, y + v * radius];
  };
  if (alpha < .003) return location(pose);
  ctx.save();
  ctx.translate(x, y);
  const rim = i === last ? 1 - smooth(.73, .81, pose) : 1;
  if (rim > 0) {
    ctx.globalAlpha = (night ? .32 : .215) * rim * alpha;
    ctx.strokeStyle = ink; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, TAU); ctx.stroke();
  }
  const [u, v] = draw(pose, false, alpha);
  flush(ink, alpha);
  ctx.restore();
  if (lit) {
    if (reduced.matches || pose === 0 || pose === 1) beacon(x + u * radius, y + v * radius, alpha);
    else signal(location, pose, alpha);
  }
  return [x + u * radius, y + v * radius];
}

function introduce(s, progress, still) {
  // The seed starts to appear while the final brain fibres are still in view.
  const open = smooth(-.38 * vh / unitPx, LEAD * .7, s);
  label(0, open, 0);
  if (still) {
    illustration(0, 0, open);
    return;
  }
  const seed = illustration(0, 0, open, 0, 0, R * mix(.48, 1, open), false);
  const start = -.125 * top / unitPx;
  const travel = smooth(start, LEAD, s);
  const path = t => {
    const [x, y] = bez(fibre, t);
    const follow = smooth(.12, 1, t);
    return [x - vw / 2 + (seed[0] - fibre[3][0] + vw / 2) * follow,
            y - centerY + (seed[1] - fibre[3][1] + centerY) * follow];
  };
  fly(path, travel, smooth(.85, .875, progress));
}

function transition(i, t, still) {
  label(t < .5 ? i : i + 1, 1, 0);
  if (still) {
    const fade = smooth(.14, .86, t);
    illustration(i, 1, 1 - fade);
    illustration(i + 1, STAGES[i + 1].still[0], fade);
    return;
  }

  // Both drawings stay in view as the camera crosses the connecting fibre.
  const travel = ease(t);
  const compact = R > vw * .38;
  const dx = (i % 2 ? -1 : 1) * R * (compact ? .96 : 1.16), dy = R * (compact ? .68 : .32);
  const a = illustration(i, 1, 1 - smooth(.23, .82, t),
    -dx * travel, -dy * travel, R * (1 - .86 * travel), false);
  const b = illustration(i + 1, 0, smooth(.18, .77, t),
    dx * (1 - travel), dy * (1 - travel), R * (.14 + .86 * travel), false);
  const link = [a, [a[0] + dx * .35, a[1] - R * .34], [b[0] - dx * .35, b[1] + R * .34], b];
  ctx.beginPath(); ctx.moveTo(...a); ctx.bezierCurveTo(...link[1], ...link[2], ...b);
  ctx.strokeStyle = red.css; ctx.lineWidth = STROKE; ctx.globalAlpha = .38 * sin(PI * t); ctx.stroke();
  fly(f => bez(link, f), travel);
}

function hold(i, t, still) {
  const fade = i === last ? smooth(.693, .77, t) : smooth(.88, 1, t);
  label(i, 1, smooth(0, .12, t) * (1 - fade));
  if (still) {
    const poses = STAGES[i].still;
    const f = (poses.length - 1) * clamp((t - .06) / .82);
    const k = min(poses.length - 2, floor(f)), blend = smooth(.37, .63, f - k);
    illustration(i, poses[k], 1 - blend);
    illustration(i, poses[k + 1], blend);
    return;
  }
  // Finish the drawing early so the completed silhouette gets a quiet hold.
  const pose = i === last ? min(.895, t) : clamp((t - .044) / .84);
  illustration(i, pose, 1);
}

function finish(scroll, still) {
  const x = title.x - vw / 2, y = title.y - scroll - centerY;
  const enter = 1 - (title.y - scroll) / vh;
  const lift = still ? 0 : -.31 * vh * smooth(0, .67, enter);
  const stars = 1 - smooth(.12, .62, enter);
  label(last, 1 - smooth(0, .38, enter), 0);
  if (stars > .002) {
    illustration(last, .895, stars, 0, lift, R, still);
    // Feather the stars out just above the type, even when the galaxy stays still.
    const edge = y - title.height;
    const fade = ctx.createLinearGradient(0, edge - .1 * vh, 0, edge);
    fade.addColorStop(0, 'transparent'); fade.addColorStop(1, '#000');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.fillStyle = fade;
    ctx.fillRect(-vw / 2, edge - .1 * vh, vw, vh);
    ctx.restore();
  }
  if (still) return;

  // Wind out of the spiral and land like a full stop on the moving baseline.
  const travel = smooth(.12, .63, enter);
  const turn = min(vw * .19, R * .71);
  const link = [[0, lift], [turn, lift - turn * .36], [x + turn * .61, y], [x, y]];
  const settle = smooth(.73, 1, travel);
  fly(f => bez(link, f), travel, 1, 1 - settle);
}

let visible = false;
function render(scroll, moving = false, stamp = performance.now()) {
  const progress = clamp(scroll / max(1, top)), still = reduced.matches;
  window.brainMotion?.show(progress, moving, stamp);
  const s = (scroll - top) / unitPx;
  const on = progress > .81 && title.y - scroll > -NODE;
  if (on !== visible) { visible = on; layer.style.visibility = on ? 'visible' : 'hidden'; }
  if (!on) return;
  ({night, ink, paper} = portfolioPalette);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);
  ctx.translate(vw / 2, centerY);
  if (s < LEAD) introduce(s, progress, still);
  else if (s >= total) finish(scroll, still);
  else {
    const seg = plan.find(p => s < p.to);
    const t = (s - seg.from) / (seg.to - seg.from);
    if (seg.kind === 'gap') transition(seg.i, t, still);
    else hold(seg.i, t, still);
  }
  ctx.globalAlpha = 1;
}

// One clock drives the model and the illustration. Limit the lag near the
// end so a fast scroll cannot leave the galaxy over the work canvas.
let target = scrollY, shown = scrollY, glide = 0, glideAt = 0;
function step(stamp) {
  glide = 0;
  const dt = glideAt ? min(.05, (stamp - glideAt) / 1000) : 1 / 60;
  shown += (target - shown) * (1 - exp(-dt * 10));
  const exit = smooth(total - 60, total, (target - top) / unitPx);
  shown = max(shown, target - unitPx * mix(85, 3, exit));
  if (abs(target - shown) < .45) shown = target;
  const moving = shown !== target;
  render(shown, moving, stamp);
  if (moving) { glideAt = stamp; glide = requestAnimationFrame(step); }
  else glideAt = 0;
}
function onScroll() {
  target = scrollY;
  if (reduced.matches || abs(target - shown) > 2.1 * vh || target >= top + total * unitPx) {
    cancelAnimationFrame(glide); glide = glideAt = 0;
    render(shown = target);
  } else if (!glide) glide = requestAnimationFrame(step);
}
function refresh() {
  cancelAnimationFrame(glide); glide = glideAt = 0;
  layout();
  render(shown = target = scrollY);
}
addEventListener('scroll', onScroll, {passive: true});
addEventListener('resize', refresh);
addEventListener('load', refresh);
document.fonts.ready.then(refresh);
reduced.addEventListener('change', refresh);
document.addEventListener('portfolio-theme-change', () => render(shown, !!glide));
refresh();
const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
STAGES.forEach((_, i) => idle(() => picture(i)));
})();
