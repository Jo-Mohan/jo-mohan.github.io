// Travel on the Life page: an ASCII globe with a pin per place, and a panel of photos.
// Places and photos live in /assets/travel/trips.json (oldest first); photos in /assets/travel/<slug>/.

// Rough continent outlines as [lon, lat]. Coarse on purpose: the globe is drawn in text.
const LAND = [
  [[-168,66],[-162,70],[-140,70],[-125,70],[-95,72],[-80,73],[-65,62],[-60,55],[-53,47],[-66,44],[-70,41],[-76,35],[-81,31],[-80,25],[-83,29],[-90,30],[-97,27],[-97,22],[-92,18],[-88,21],[-87,15],[-83,10],[-79,8],[-82,8],[-86,12],[-92,14],[-105,20],[-110,24],[-112,30],[-117,32],[-122,37],[-124,42],[-124,48],[-130,55],[-140,60],[-150,60],[-158,57],[-165,60]],
  [[-55,60],[-45,60],[-20,70],[-18,77],[-30,83],[-60,82],[-70,77],[-55,70]],
  [[-80,8],[-72,12],[-62,10],[-50,0],[-35,-5],[-38,-13],[-40,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-42],[-68,-50],[-70,-55],[-74,-50],[-73,-40],[-72,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0],[-78,3]],
  [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,58],[5,62],[15,69],[25,71],[40,68],[60,70],[70,73],[80,73],[100,78],[110,76],[130,72],[150,71],[170,70],[180,67],[180,65],[170,60],[163,60],[160,55],[150,59],[140,54],[135,44],[128,38],[126,35],[122,40],[120,35],[122,30],[118,24],[110,20],[108,15],[105,9],[100,13],[100,4],[104,1],[98,8],[95,16],[92,22],[88,22],[80,15],[78,8],[73,17],[68,23],[60,25],[57,26],[50,30],[56,24],[59,22],[52,16],[43,12],[39,20],[35,28],[34,31],[36,36],[28,36],[27,40],[23,38],[22,40],[19,42],[13,45],[16,40],[13,38],[10,44],[3,43],[-1,37],[-6,36]],
  [[-17,21],[-16,14],[-12,8],[-8,4],[0,5],[9,4],[10,-2],[13,-12],[12,-17],[15,-27],[18,-34],[25,-34],[32,-28],[35,-24],[40,-15],[40,-10],[39,-4],[42,0],[51,11],[44,11],[38,18],[33,28],[32,31],[25,32],[20,31],[11,33],[10,37],[0,36],[-6,36],[-10,30],[-13,27]],
  [[114,-22],[114,-34],[118,-35],[124,-34],[131,-31],[138,-35],[141,-38],[147,-38],[150,-37],[153,-28],[153,-25],[146,-19],[145,-15],[142,-11],[141,-17],[136,-12],[131,-11],[126,-14],[122,-18]],
  [[-5,50],[1,51],[2,53],[-2,56],[-3,58.5],[-6,58],[-5,55],[-3,54],[-4,53],[-5,52]],
  [[-10,52],[-6,52],[-6,55],[-8,55.3],[-10,54]],
  [[-24,63.5],[-22,66.5],[-15,66.5],[-13,65],[-18,63.3]],
  [[130,31],[132,34],[135,34],[140,35],[141,38],[142,41],[140,41],[139,38],[136,37],[132,35]],
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-17]],
  [[109,2],[115,5],[119,5],[118,1],[116,-4],[111,-3]],
  [[95,5],[98,4],[106,-6],[104,-5],[100,0]],
  [[131,-1],[141,-3],[150,-10],[143,-9],[138,-8]],
  [[172,-34],[178,-38],[174,-41],[171,-44],[167,-46],[172,-41]],
  [[-160.5,22.5],[-157,21.8],[-154.8,19.5],[-156,18.9],[-158,21]],
  [[-85,22],[-74,20],[-77,20.5],[-82,23]],
];

const RAD = Math.PI / 180;
// Colors come from the --globe-* variables in styles.css, so the globe follows light and dark mode.
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let ink = {};
const readInk = () => {
  ink = {
    sea: cssVar('--globe-sea'), ring: cssVar('--globe-ring'), pin: cssVar('--globe-pin'),
    land: cssVar('--globe-ink').split(/\s+/), chars: cssVar('--globe-chars').replace(/"/g, ''), dots: cssVar('--globe-dots').split(/\s+/),
  };
};
readInk();
document.addEventListener('themechange', readInk);

// 1° grid of land/sea, filled from the outlines above.
function landMask() {
  const m = new Uint8Array(360 * 180);
  const inside = (x, y, p) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  for (const p of LAND) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    for (let lat = Math.floor(Math.min(...ys)); lat <= Math.ceil(Math.max(...ys)); lat++) {
      for (let lon = Math.floor(Math.min(...xs)); lon <= Math.ceil(Math.max(...xs)); lon++) {
        if (lat >= -90 && lat < 90 && lon >= -180 && lon < 180 && inside(lon + 0.5, lat + 0.5, p)) m[(89 - lat) * 360 + lon + 180] = 1;
      }
    }
  }
  for (let lat = -90; lat < -70; lat++) m.fill(1, (89 - lat) * 360, (90 - lat) * 360);
  return m;
}

// Places this close count as nearby: opening one shows the others as tabs.
function groupPlaces(trips, maxDeg = 1.6) {
  const parent = trips.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  trips.forEach((a, i) => trips.forEach((b, j) => {
    if (j <= i) return;
    const d = Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(((a.lat + b.lat) / 2) * RAD));
    if (d < maxDeg) parent[find(j)] = find(i);
  }));
  const groups = new Map();
  trips.forEach((t, i) => {
    const r = find(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(i);
  });
  return trips.map((_, i) => groups.get(find(i)));
}

function makeGlobe(canvas, trips, { onPick, onEmpty, onFrame }) {
  const mask = landMask();
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const g = { lon: -100 * RAD, lat: 0.35, target: null, place: -1, hover: -1, pins: [], drag: null, size: 0 };

  const resize = () => {
    g.size = canvas.clientWidth;
    const dpr = devicePixelRatio || 1;
    canvas.width = Math.round(g.size * dpr);
    canvas.height = Math.round(g.size * dpr);
    draw(performance.now());
  };

  const hit = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = (g.size / 26) ** 2;
    for (const p of g.pins) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  };

  canvas.addEventListener('pointerdown', (e) => {
    g.drag = { x: e.clientX, y: e.clientY, lon: g.lon, lat: g.lat, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const d = g.drag;
    if (d) {
      const R = g.size * 0.44, dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true;
      if (d.moved) {
        g.lon = d.lon - dx / R;
        g.lat = Math.max(-1.1, Math.min(1.1, d.lat + dy / R));
      }
    }
    const over = hit(e);
    g.hover = over ? over.key : -1;
    canvas.style.cursor = over ? 'pointer' : d && d.moved ? 'grabbing' : 'grab';
  });
  const end = (e) => {
    const d = g.drag;
    g.drag = null;
    if (d && !d.moved && e.type === 'pointerup') {
      const p = hit(e);
      if (p) onPick(p.places);
      else onEmpty();
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { g.hover = -1; });

  function update() {
    if (g.drag && g.drag.moved) return;
    const t = g.target;
    if (!t) {
      if (!still.matches) g.lon += 0.0012;
      g.lat += (0.35 - g.lat) * 0.05;
      return;
    }
    const k = still.matches ? 1 : 0.08;
    g.lon += Math.atan2(Math.sin(t.lon - g.lon), Math.cos(t.lon - g.lon)) * k;
    g.lat += (t.lat - g.lat) * k;
  }

  function draw(now) {
    const size = g.size;
    if (!size) return;
    const ctx = canvas.getContext('2d');
    const dpr = canvas.width / size;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const fs = Math.max(7, Math.round(size / 46));
    const cw = fs * 0.62, ch = fs * 1.02;
    const cols = Math.floor(size / cw), rows = Math.floor(size / ch);
    const ox = (size - cols * cw) / 2, oy = (size - rows * ch) / 2;
    const cx = size / 2, cy = size / 2, R = size * 0.44;
    const cp = Math.cos(g.lat), sp = Math.sin(g.lat);

    ctx.fillStyle = ink.sea;
    ctx.beginPath();
    ctx.arc(cx, cy, R + fs * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink.ring;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.font = `600 ${fs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let r = 0; r < rows; r++) {
      const py = oy + (r + 0.5) * ch, ny = -(py - cy) / R;
      for (let c = 0; c < cols; c++) {
        const px = ox + (c + 0.5) * cw, nx = (px - cx) / R;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        const nz = Math.sqrt(1 - d);
        const y1 = ny * cp + nz * sp, z1 = -ny * sp + nz * cp;
        const lat = Math.asin(Math.max(-1, Math.min(1, y1))) / RAD;
        const lon = (g.lon + Math.atan2(nx, z1)) / RAD;
        const row = Math.min(179, Math.max(0, 89 - Math.floor(lat)));
        const col = ((Math.floor(lon) + 180) % 360 + 360) % 360;
        const shade = 1 - Math.max(0, Math.min(1, (nx * -0.48 + ny * 0.5 + nz * 0.72 + 0.25) / 1.25));
        if (mask[row * 360 + col]) {
          const k = Math.min(5, Math.floor(shade * 6));
          ctx.fillStyle = ink.land[k];
          ctx.fillText(ink.chars[k], px, py);
        } else {
          const grid = Math.abs(lat % 30) < 0.9 || Math.abs(lon % 30) < 0.9;
          ctx.fillStyle = ink.dots[grid ? 0 : shade > 0.55 ? 1 : 2];
          ctx.fillText(grid ? ':' : '.', px, py);
        }
      }
    }

    // Pins: '@' for one place, a count for a group. The open or hovered pin gets brackets and a name.
    g.pins = [];
    const pf = Math.round(fs * 1.35), pw = pf * 0.62;
    ctx.font = `800 ${pf}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    const blink = 0.55 + 0.45 * Math.sin(now / 260);
    // Project every place, then merge pins that would overlap at this size into one.
    const clusters = [];
    trips.forEach((t, i) => {
      const dl = t.lon * RAD - g.lon, la = t.lat * RAD;
      const x = Math.cos(la) * Math.sin(dl);
      const y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(dl);
      const y = y0 * cp - z0 * sp, z = y0 * sp + z0 * cp;
      if (z < 0.08) return;
      const sx = cx + x * R, sy = cy - y * R;
      const near = clusters.find((c) => Math.hypot(c.sx - sx, c.sy - sy) < pw * 2.2);
      if (near) near.places.push(i);
      else clusters.push({ sx, sy, places: [i] });
    });
    const labels = [];
    for (const cl of clusters) {
      const c = Math.round((cl.sx - ox) / cw - 0.5), r = Math.round((cl.sy - oy) / ch - 0.5);
      const px = ox + (c + 0.5) * cw, py = oy + (r + 0.5) * ch;
      const n = cl.places.length, key = cl.places[0];
      g.pins.push({ places: cl.places, key, x: px, y: py });
      const active = cl.places.includes(g.place);
      const on = active || key === g.hover;
      ctx.fillStyle = ink.sea;
      ctx.fillRect(px - pw * (on ? 1.6 : 0.6), py - pf * 0.6, pw * (on ? 3.2 : 1.2), pf * 1.2);
      ctx.fillStyle = ink.pin;
      ctx.fillText(n === 1 ? '@' : n < 10 ? String(n) : '+', px, py);
      if (!on) continue;
      ctx.globalAlpha = blink;
      ctx.fillText('(', px - pw, py);
      ctx.fillText(')', px + pw, py);
      ctx.globalAlpha = 1;
      if (!active) labels.push([px, py, (trips[key].place + (n > 1 ? ` +${n - 1}` : '')).toUpperCase()]);
    }
    // Names go on top of every pin.
    for (const [px, py, name] of labels) {
      const label = `-- ${name}`, w = ctx.measureText(label).width;
      const right = px + pw * 1.8 + w < size;
      const lx = right ? px + pw * 1.8 : px - pw * 1.8 - w;
      ctx.fillStyle = ink.sea;
      // The backing reaches past the far end of the name so a neighbouring pin can't run into it.
      ctx.fillRect(right ? lx - pw * 0.6 : lx - pw * 1.8, py - pf * 0.6, w + pw * (right ? 2.4 : 2.2), pf * 1.2);
      ctx.fillStyle = ink.pin;
      ctx.textAlign = 'left';
      ctx.fillText(right ? label : `${name} --`, lx, py);
      ctx.textAlign = 'center';
    }
  }

  let raf = 0, last = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 33) return;
    last = now;
    update();
    draw(now);
    onFrame();
  };
  // Only animate while the globe is on screen.
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(loop);
  }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);

  return {
    focus(place) {
      g.place = place;
      const t = trips[place];
      g.target = t ? { lon: t.lon * RAD, lat: Math.max(-40, Math.min(48, t.lat)) * RAD } : null;
    },
    // Where a place sits on the canvas right now, or null if it's on the far side.
    where(place) {
      const t = trips[place];
      if (!t || !g.size) return null;
      const cp = Math.cos(g.lat), sp = Math.sin(g.lat), dl = t.lon * RAD - g.lon, la = t.lat * RAD;
      const x = Math.cos(la) * Math.sin(dl), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(dl);
      if (y0 * sp + z0 * cp < 0.08) return null;
      const R = g.size * 0.44;
      return { x: g.size / 2 + x * R, y: g.size / 2 - (y0 * cp - z0 * sp) * R };
    },
  };
}

(async () => {
  const root = document.getElementById('travel');
  if (!root) return;
  const trips = await (await fetch('/assets/travel/trips.json')).json();
  const nearby = groupPlaces(trips);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const canvas = root.querySelector('canvas');
  const hand = root.querySelector('.hand');
  let place = -1, photo = 0, tabs = [];

  const globe = makeGlobe(canvas, trips, {
    onPick: (places) => open(places[0], places),
    onEmpty: () => close(),
    onFrame: follow,
  });

  // Keep the postcards pinned to their spot while the globe turns; hide them if it rolls out of view.
  function follow() {
    if (place < 0) return;
    const at = globe.where(place);
    hand.classList.toggle('away', !at);
    if (at) {
      hand.style.left = `${canvas.offsetLeft + at.x}px`;
      hand.style.top = `${canvas.offsetTop + at.y}px`;
    }
  }

  function open(i, list) {
    const fresh = place < 0 || !(list || tabs).includes(i);
    place = i;
    photo = 0;
    tabs = [...(list || (tabs.includes(i) ? tabs : nearby[i]))].sort((a, b) => a - b);
    globe.focus(i);
    render();
    follow();
    // Cards start folded into the pin, then fan out.
    hand.hidden = false;
    if (fresh) {
      hand.classList.add('folded');
      hand.offsetWidth;
    }
    hand.classList.remove('folded');
    const row = hand.querySelector('.hand-tabs'), on = row?.querySelector('[aria-pressed="true"]');
    if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }

  function close() {
    if (place < 0) return;
    hand.classList.add('folded');
    place = -1;
    globe.focus(-1);
    setTimeout(() => { if (place < 0) hand.hidden = true; }, 400);
  }

  function step(d) {
    const n = trips[place].photos.length;
    photo = (photo + d + n) % n;
    fan();
  }

  // Up to five postcards fanned around the pin, the current one in the middle and on top.
  function fan() {
    const cards = [...hand.querySelectorAll('.pc')], n = cards.length;
    cards.forEach((card, k) => {
      let rel = (k - photo + n) % n;
      if (rel > n / 2) rel -= n;
      const shown = Math.abs(rel) <= 2;
      card.style.setProperty('--a', `${(shown ? rel : Math.sign(rel) * 3) * 11}deg`);
      card.style.setProperty('--s', rel === 0 ? 1 : 0.86);
      card.style.zIndex = 10 - Math.abs(rel);
      card.classList.toggle('gone', !shown);
      card.tabIndex = rel === 0 ? 0 : -1;
      card.setAttribute('aria-hidden', rel !== 0);
    });
    const count = hand.querySelector('.hand-count');
    if (count) count.textContent = `${photo + 1} of ${n}`;
  }

  function render() {
    const t = trips[place], many = t.photos.length > 1;
    hand.setAttribute('aria-label', `Postcards from ${t.place}`);
    hand.innerHTML = `
      <div class="hand-cards">${t.photos.map((q, k) => `
        <button type="button" class="pc" data-k="${k}" aria-label="${esc(q.alt)}${many ? '. Next postcard' : ''}">
          <img src="/assets/travel/${t.slug}/${q.file}" alt="" ${k > 2 && k < t.photos.length - 2 ? 'loading="lazy"' : ''}>
        </button>`).join('')}
      </div>
      <div class="hand-bar">
        ${tabs.length > 1 ? `<div class="hand-tabs">${tabs.map((i) =>
          `<button type="button" data-place="${i}" aria-pressed="${i === place}">${esc(trips[i].place)}</button>`).join('')}</div>` : ''}
        <div class="hand-controls">
          ${many ? `<button type="button" data-step="-1" aria-label="Previous postcard">‹</button>
          <span class="hand-count" aria-live="polite"></span>
          <button type="button" data-step="1" aria-label="Next postcard">›</button>` : ''}
          <button type="button" data-close aria-label="Close postcards">×</button>
        </div>
      </div>`;
    fan();
  }

  hand.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.close !== undefined) { close(); canvas.focus(); }
    else if (b.dataset.step) step(Number(b.dataset.step));
    else if (b.dataset.place) open(Number(b.dataset.place), tabs);
    else if (b.classList.contains('pc')) {
      const k = Number(b.dataset.k);
      if (k === photo) step(1);
      else { photo = k; fan(); }
    }
  });

  // Keyboard: focus the globe, then left and right visit places in date order; Escape closes.
  const keys = (e) => {
    if (e.key === 'Escape' && place >= 0) { close(); canvas.focus(); return; }
    if (e.target === canvas && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      const n = trips.length, d = e.key === 'ArrowRight' ? 1 : -1;
      open(place < 0 ? (d > 0 ? 0 : n - 1) : (place + d + n) % n);
    } else if (e.target !== canvas && place >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      step(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  root.addEventListener('keydown', keys);

  // /life/#iceland opens a place directly.
  const linked = trips.findIndex((t) => t.slug === location.hash.slice(1));
  if (linked >= 0) open(linked);
})();
