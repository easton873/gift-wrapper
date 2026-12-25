// Everything runs in the browser; the picture never leaves the phone.
const REVEAL_AT = 0.6;   // fraction of paper to scratch off before the button appears
const GRID = 50;         // resolution used to measure how much is gone
const BRUSH = 0.065;     // finger radius, as a fraction of the box width

const $ = (id) => document.getElementById(id);
const paper = $('paper');
const ctx = paper.getContext('2d');

let imageUrl = null;
let giftName = '';
let cleared = new Set();
let fingers = new Map(); // pointerId -> last position
let opened = false;

// ---------- setup screen ----------

function updateWrapButton() {
  $('wrap').disabled = !(imageUrl && $('name').value.trim());
}

$('file').addEventListener('change', async () => {
  const file = $('file').files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  const probe = new Image();
  probe.src = url;
  try {
    await probe.decode();
  } catch {
    URL.revokeObjectURL(url);
    $('pickerText').textContent = "😕 Couldn't open that one. Try another picture";
    return;
  }
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = url;
  $('thumb').src = url;
  $('thumb').hidden = false;
  $('pickerText').textContent = 'Change picture';
  updateWrapButton();
});

$('name').addEventListener('input', updateWrapButton);

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  if ($('wrap').disabled) return;
  giftName = $('name').value.trim();
  document.activeElement.blur(); // close the keyboard
  $('photo').src = imageUrl;
  $('photo').alt = '';
  $('setup').hidden = true;
  $('gift').hidden = false;
  opened = false;
  cleared = new Set();
  fingers = new Map();
  $('title').textContent = 'A present for you!';
  $('title').classList.remove('pop');
  $('subtitle').hidden = false;
  $('unwrap').hidden = true;
  $('again').hidden = true;
  $('card').classList.remove('twirl');
  paper.classList.remove('gone');
  drawPaper();
});

$('again').addEventListener('click', () => {
  $('form').reset();
  URL.revokeObjectURL(imageUrl);
  imageUrl = null;
  $('photo').removeAttribute('src');
  $('thumb').hidden = true;
  $('pickerText').textContent = '📷 Choose a picture';
  updateWrapButton();
  $('gift').hidden = true;
  $('setup').hidden = false;
});

// ---------- wrapping paper ----------

function drawPaper() {
  const size = 1000; // fixed drawing size, scaled by CSS
  paper.width = paper.height = size;
  ctx.globalCompositeOperation = 'source-over';

  ctx.fillStyle = '#b3202e';
  ctx.fillRect(0, 0, size, size);

  // diagonal stripes
  ctx.strokeStyle = '#c93442';
  ctx.lineWidth = 34;
  for (let x = -size; x < size * 2; x += 110) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - size, size);
    ctx.stroke();
  }

  // snowflakes and trees
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '62px system-ui, sans-serif';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * 135 + (row % 2 ? 67 : 0) + 30;
      const y = row * 135 + 55;
      ctx.fillStyle = '#fdf8ec';
      ctx.fillText((row + col) % 2 ? '❄︎' : '🎄', x, y);
    }
  }

  // ribbon
  ctx.fillStyle = '#f4c95d';
  ctx.fillRect(440, 0, 120, size);
  ctx.fillRect(0, 440, size, 120);
  ctx.fillStyle = '#ffe29a';
  ctx.fillRect(465, 0, 18, size);
  ctx.fillRect(0, 465, size, 18);

  // bow
  ctx.fillStyle = '#f4c95d';
  ctx.strokeStyle = '#a87912';
  ctx.lineWidth = 8;
  for (const side of [-1, 1]) {
    ctx.beginPath(); // tail
    ctx.moveTo(500, 500);
    ctx.lineTo(500 + side * 190, 700);
    ctx.lineTo(500 + side * 110, 690);
    ctx.lineTo(500 + side * 80, 760);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath(); // loop
    ctx.moveTo(500, 500);
    ctx.bezierCurveTo(500 + side * 120, 280, 500 + side * 330, 330, 500 + side * 250, 480);
    ctx.bezierCurveTo(500 + side * 210, 570, 500 + side * 90, 540, 500, 500);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(500, 500, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// Position in 0..1 box coordinates.
function position(e) {
  const r = paper.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
}

function erase(a, b) {
  const s = paper.width;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = BRUSH * 2 * s;
  ctx.beginPath();
  ctx.moveTo(a.x * s, a.y * s);
  ctx.lineTo(b.x * s + 0.01, b.y * s); // the nudge makes a single tap draw a dot
  ctx.stroke();

  // mark every grid cell whose centre is within the brush of the segment a-b
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const lo = (v) => Math.max(0, Math.floor((v - BRUSH) * GRID));
  const hi = (v) => Math.min(GRID - 1, Math.floor((v + BRUSH) * GRID));
  for (let i = lo(Math.min(a.x, b.x)); i <= hi(Math.max(a.x, b.x)); i++) {
    for (let j = lo(Math.min(a.y, b.y)); j <= hi(Math.max(a.y, b.y)); j++) {
      const px = (i + 0.5) / GRID;
      const py = (j + 0.5) / GRID;
      const t = len2 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2)) : 0;
      if (Math.hypot(px - a.x - t * dx, py - a.y - t * dy) <= BRUSH) cleared.add(i * GRID + j);
    }
  }

  if ($('unwrap').hidden && !opened && cleared.size >= GRID * GRID * REVEAL_AT) {
    $('unwrap').hidden = false;
    $('unwrap').classList.add('pop');
  }
}

paper.addEventListener('pointerdown', (e) => {
  paper.setPointerCapture(e.pointerId);
  const p = position(e);
  fingers.set(e.pointerId, p);
  erase(p, p);
});

paper.addEventListener('pointermove', (e) => {
  const last = fingers.get(e.pointerId);
  if (!last) return;
  const p = position(e);
  fingers.set(e.pointerId, p);
  erase(last, p);
});

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  paper.addEventListener(type, (e) => fingers.delete(e.pointerId));
}

// ---------- the big reveal ----------

$('unwrap').addEventListener('click', () => {
  opened = true;
  $('unwrap').hidden = true;
  $('subtitle').hidden = true;
  paper.classList.add('gone');
  $('card').classList.add('twirl');
  $('title').textContent = giftName;
  $('title').classList.add('pop');
  $('photo').alt = giftName;
  confetti();
  navigator.vibrate?.([60, 40, 120]);
  setTimeout(() => { $('again').hidden = false; }, 4000);
});

function confetti() {
  const canvas = $('confetti');
  const c = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  c.scale(dpr, dpr);

  const colors = ['#f4c95d', '#e8435a', '#4fd08a', '#5ab4ff', '#fdf8ec', '#c58bff'];
  const bits = Array.from({ length: 220 }, (_, i) => {
    const side = i % 2 ? 1 : -1; // two cannons, bottom left and bottom right
    return {
      x: side < 0 ? 0 : w,
      y: h * 0.75,
      vx: -side * Math.random() * w * 0.022,
      vy: -(0.4 + Math.random()) * h * 0.022,
      size: 6 + Math.random() * 8,
      angle: Math.random() * 6,
      spin: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length],
    };
  });

  const start = performance.now();
  let last = start;
  requestAnimationFrame(function frame(now) {
    const step = Math.max(0, Math.min((now - last) / 16.7, 3)); // same speed on 60Hz and 120Hz
    last = now;
    c.clearRect(0, 0, w, h);
    if (now - start > 5000) return;
    c.globalAlpha = Math.min(1, (5000 - (now - start)) / 1000);
    for (const b of bits) {
      b.vx *= 0.985 ** step;
      b.vy = Math.min(b.vy + 0.35 * step, 3.5); // gravity, then flutter down
      b.x += (b.vx + Math.sin(b.angle) * 0.8) * step;
      b.y += b.vy * step;
      b.angle += b.spin * step;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.angle);
      c.fillStyle = b.color;
      c.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      c.restore();
    }
    requestAnimationFrame(frame);
  });
}
