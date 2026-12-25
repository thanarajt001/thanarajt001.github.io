// The two things to play with in the Kalman filter lesson.
const state = { sp: 1.2, sm: 0.9, rn: 0.8, qn: 0, blocked: false };
let seed = 21;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}

function gauss() {
  return Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
}

function kf(s, z, r, q, dt) {
  s.x += s.v * dt;
  s.a += 2 * dt * s.b + dt * dt * s.c + (q * dt * dt * dt) / 3;
  s.b += dt * s.c + (q * dt * dt) / 2;
  s.c += q * dt;
  if (z === null) return;
  const k = s.a / (s.a + r),
    g = s.b / (s.a + r),
    e = z - s.x;
  s.x += k * e;
  s.v += g * e;
  s.c -= g * s.b;
  s.b *= 1 - k;
  s.a *= 1 - k;
}

function dot(x, y, r) {
  return 'M' + (x - r).toFixed(1) + ' ' + y.toFixed(1) + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0';
}

function poly(pts) {
  return pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
}

function bell(mean, sd, X, Y, H, W0, W1) {
  const pts = [];
  for (let i = 0; i <= 120; i++) {
    const u = W0 + ((W1 - W0) * i) / 120;
    pts.push([X(u), Y - (H * Math.exp(-((u - mean) ** 2) / (2 * sd * sd))) / sd]);
  }
  return poly(pts) + 'L' + X(W1).toFixed(1) + ' ' + Y + 'L' + X(W0).toFixed(1) + ' ' + Y + 'Z';
}

function run() {
  const { rn, qn, blocked } = state,
    dt = 0.1,
    N = 200,
    q = Math.pow(10, qn);
  const X = (i) => 20 + (1160 * i) / (N - 1),
    Y = (m) => 400 - 36 * m;
  const s = { x: 5, v: 0, a: 4, b: 0, c: 4 },
    T = [],
    E = [],
    U = [],
    L = [],
    D = [];
  let es = 0,
    ef = 0,
    ns = 0,
    nf = 0;
  for (let i = 0; i < N; i++) {
    const t = i * dt,
      truth = 5 + 2.6 * Math.sin(0.55 * t) + 0.9 * Math.sin(1.3 * t + 1);
    const seen = !(blocked && i >= 95 && i < 130),
      z = truth + rn * runNoise[i];
    kf(s, seen ? z : null, rn * rn, q, dt);
    const sd = 2 * Math.sqrt(s.a),
      lim = (m) => Math.max(8, Math.min(432, Y(m)));
    T.push([X(i), Y(truth)]);
    E.push([X(i), lim(s.x)]);
    U.push([X(i), lim(s.x + sd)]);
    L.push([X(i), lim(s.x - sd)]);
    if (seen) {
      if (Y(z) > 6 && Y(z) < 434) D.push(dot(X(i), Y(z), 5));
      es += (z - truth) ** 2;
      ns++;
    }
    if (i >= 10) {
      ef += (s.x - truth) ** 2;
      nf++;
    }
  }
  return {
    runTrue: poly(T),
    runEst: poly(E),
    runBand: poly(U.concat(L.reverse())) + 'Z',
    runDots: D.join(''),
    errSensor: Math.sqrt(es / ns).toFixed(2) + ' m',
    errFilter: Math.sqrt(ef / nf).toFixed(2) + ' m',
  };
}

const runNoise = [];
for (let i = 0; i < 200; i++) runNoise.push(gauss());
const $ = (id) => document.getElementById(id);

// Blend a prediction at 4.0 m with a sensor reading at 6.2 m.
function drawGuess() {
  const X = (u) => 40 + 72 * u,
    vp = state.sp ** 2,
    vm = state.sm ** 2;
  const K = vp / (vp + vm),
    mean = 4 + K * 2.2,
    sd = Math.sqrt(vp * (1 - K));
  $('bellP').setAttribute('d', bell(4, state.sp, X, 350, 135, 0, 10));
  $('bellM').setAttribute('d', bell(6.2, state.sm, X, 350, 135, 0, 10));
  $('bellE').setAttribute('d', bell(mean, sd, X, 350, 135, 0, 10));
  $('gain').textContent = Math.round(K * 100) + '%';
  $('estimate').textContent = mean.toFixed(1) + ' m';
}

function drawRun() {
  const r = run();
  for (const id of ['runBand', 'runDots', 'runTrue', 'runEst']) $(id).setAttribute('d', r[id]);
  $('errSensor').textContent = r.errSensor;
  $('errFilter').textContent = r.errFilter;
}

for (const [id, draw] of [
  ['sp', drawGuess],
  ['sm', drawGuess],
  ['rn', drawRun],
  ['qn', drawRun],
]) {
  state[id] = Number($(id).value);
  $(id).addEventListener('input', (e) => {
    state[id] = Number(e.target.value);
    draw();
  });
}
$('cover').addEventListener('click', (e) => {
  state.blocked = !state.blocked;
  e.currentTarget.setAttribute('aria-pressed', String(state.blocked));
  e.currentTarget.textContent = state.blocked ? 'Uncover the sensor' : 'Cover the sensor for a while';
  drawRun();
});
drawGuess();
drawRun();
