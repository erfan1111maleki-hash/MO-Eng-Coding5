var cv = $('cv'), cx = cv.getContext('2d'), V = { x: 0, y: 0, s: 50 }, trace = null, drag = null, series = [], marks = [];
$('f1').value = store.get('f1', 'sin(x)'); $('f2').value = store.get('f2', 'x^2/10');
/* graph angles are always radians */
function rad(fn) { var old = E.env.angle; E.env.angle = 'RAD'; try { return fn(); } finally { E.env.angle = old; } }
function fnOf(id) {
  var s = $(id).value.trim(); if (!s) return null;
  try { var c = E.compile(s); return function (x) { try { var y = c({ x: x }); return typeof y === 'number' ? y : NaN; } catch (e) { return NaN; } }; } catch (e) { return null; }
}
function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function X(x) { return cv.clientWidth / 2 + (x - V.x) * V.s; }
function Y(y) { return cv.clientHeight / 2 - (y - V.y) * V.s; }
function wx(px) { return V.x + (px - cv.clientWidth / 2) / V.s; }
function short(v) { return String(+v.toPrecision(6)); }
function draw() {
  if (curTab !== 2) return; rad(paint);
}
function paint() {
  var d = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  cv.width = w * d; cv.height = h * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h);
  var mut = css('--mut'), bd = css('--bd');
  var raw = 60 / V.s, p = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 5, 10].map(function (m) { return m * p; }).find(function (v) { return v >= raw; });
  cx.font = '11px ui-monospace,monospace'; cx.lineWidth = 1; cx.direction = 'ltr'; cx.textAlign = 'left';
  function line(a, b, c, e, col) { cx.strokeStyle = col; cx.beginPath(); cx.moveTo(a, b); cx.lineTo(c, e); cx.stroke(); }
  for (var x = Math.ceil(wx(0) / st) * st; x <= wx(w); x += st) { line(X(x), 0, X(x), h, bd); if (Math.abs(x) > st / 2) { cx.fillStyle = mut; cx.fillText(short(x), X(x) + 3, Math.min(h - 4, Math.max(12, Y(0) + 13))); } }
  for (var y = Math.ceil((V.y - h / 2 / V.s) / st) * st; y <= V.y + h / 2 / V.s; y += st) { line(0, Y(y), w, Y(y), bd); if (Math.abs(y) > st / 2) { cx.fillStyle = mut; cx.fillText(short(y), Math.min(w - 34, Math.max(3, X(0) + 4)), Y(y) - 3); } }
  line(X(0), 0, X(0), h, mut); line(0, Y(0), w, Y(0), mut);
  function curve(pts, col) {
    cx.strokeStyle = col; cx.lineWidth = 2.4; cx.beginPath(); var pen = false, py = 0;
    pts.forEach(function (q) {
      var sy = Y(q[1]);
      if (!isFinite(sy) || Math.abs(sy) > h * 6) { pen = false; return; }
      if (pen && Math.abs(sy - py) < h * 1.5) cx.lineTo(X(q[0]), sy); else cx.moveTo(X(q[0]), sy);
      pen = true; py = sy;
    });
    cx.stroke();
  }
  function sample(f) { var a = []; for (var px = 0; px <= w; px++) a.push([wx(px), f(wx(px))]); return a; }
  var cols = [css('--a1'), css('--a2'), '#f59e0b', '#22c55e'];
  var fs = [fnOf('f1'), fnOf('f2')];
  fs.forEach(function (f, i) { if (f) curve(sample(f), cols[i]); });
  series.forEach(function (s, i) { curve(s, cols[2 + i % 2]); });
  cx.fillStyle = '#f59e0b';
  marks.forEach(function (m) { cx.beginPath(); cx.arc(X(m[0]), Y(m[1]), 4, 0, 7); cx.fill(); });
  if (trace) {
    var tx = wx(trace.px), best = null;
    fs.forEach(function (f, i) { if (!f) return; var v = f(tx); if (isFinite(v) && (!best || Math.abs(Y(v) - trace.py) < Math.abs(Y(best.y) - trace.py))) best = { y: v, i: i }; });
    if (best) {
      line(X(tx), 0, X(tx), h, mut); cx.fillStyle = cols[best.i]; cx.beginPath(); cx.arc(X(tx), Y(best.y), 5, 0, 7); cx.fill();
      var t = 'y' + (best.i + 1) + ': (' + short(tx) + ', ' + short(best.y) + ')';
      cx.fillStyle = css('--fg'); cx.font = '12px ui-monospace,monospace'; cx.fillText(t, 8, 16);
    }
  }
}
/* roots, extrema and intersections inside the visible range */
function zeros(f, a, b) {
  var out = [], N = 1500, px = a, py = f(a);
  for (var i = 1; i <= N; i++) {
    var x = a + (b - a) * i / N, y = f(x);
    if (isFinite(y) && isFinite(py)) {
      if (y === 0 && py !== 0) out.push(x);
      else if (py * y < 0) {
        var lo = px, hi = x, fl = py;
        for (var k = 0; k < 60; k++) { var m = (lo + hi) / 2, fm = f(m); if (fl * fm <= 0) hi = m; else { lo = m; fl = fm; } }
        if (Math.abs(f((lo + hi) / 2)) < 1e-6) out.push((lo + hi) / 2); /* skips jumps such as 1/x */
      }
    }
    px = x; py = y;
  }
  return out;
}
function extrema(f, a, b) {
  var out = [], N = 1500, h = (b - a) / N;
  for (var i = 1; i < N; i++) {
    var x = a + h * i, l = f(x - h), c = f(x), r = f(x + h), s = c > l && c >= r ? 1 : c < l && c <= r ? -1 : 0;
    if (!s || !isFinite(l + c + r)) continue;
    var lo = x - h, hi = x + h;
    for (var k = 0; k < 80; k++) { var m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (s * f(m1) < s * f(m2)) lo = m1; else hi = m2; }
    var m = (lo + hi) / 2;
    if (Math.abs(f(m) - c) <= Math.abs(c - l) + Math.abs(c - r) + 1e-9) out.push({ x: m, y: f(m), max: s > 0 });
  }
  return out;
}
$('gan').onclick = function () {
  var lines = []; marks = [];
  rad(function () {
    var a = wx(0), b = wx(cv.clientWidth), fs = [fnOf('f1'), fnOf('f2')];
    function tidy(v) { return Math.abs(v) < 1e-6 ? 0 : +v.toPrecision(7); }
    function ltr(t) { return '\u2066' + t + '\u2069'; } /* keeps numbers left-to-right inside Persian text */
    fs.forEach(function (f, i) {
      if (!f) return; var n = 'y' + (i + 1), ext = extrema(f, a, b), r = zeros(f, a, b);
      ext.forEach(function (p) { if (Math.abs(p.y) < 1e-9 && !r.some(function (x) { return Math.abs(x - p.x) < 1e-4; })) r.push(p.x); });
      lines.push(n + L(' ریشه‌ها: ', ' roots: ') + ltr(r.slice(0, 20).map(tidy).join(', ') || '—'));
      r.slice(0, 20).forEach(function (x) { marks.push([x, 0]); });
      ext.slice(0, 20).forEach(function (p) { lines.push(ltr(n + (p.max ? ' max' : ' min') + ': (' + tidy(p.x) + ', ' + tidy(p.y) + ')')); marks.push([p.x, p.y]); });
    });
    if (fs[0] && fs[1]) {
      var z = zeros(function (x) { return fs[0](x) - fs[1](x); }, a, b).slice(0, 20);
      lines.push(L('تلاقی: ', 'Intersections: ') + ltr(z.map(function (x) { marks.push([x, fs[0](x)]); return '(' + tidy(x) + ', ' + tidy(fs[0](x)) + ')'; }).join(' ') || '—'));
    }
  });
  $('gout').textContent = lines.join('\n'); $('gout').classList.remove('hide'); draw();
};
function table(head, rows) {
  var t = el('table'), tr = el('tr'); head.forEach(function (h) { tr.appendChild(el('th', '', h)); }); t.appendChild(tr);
  rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (c) { tr.appendChild(el('td', '', c)); }); t.appendChild(tr); });
  return t;
}
$('tmk').onclick = function () {
  var a = +$('ta').value, b = +$('tb').value, s = +$('ts').value, box = $('tbl'); box.textContent = '';
  if (!(s > 0) || !(b >= a) || (b - a) / s > 1000) return toast(L('بازه یا گام نامعتبر است (حداکثر ۱۰۰۰ ردیف)', 'Invalid range or step (max 1000 rows)'));
  rad(function () {
    var f = fnOf('f1'), g = fnOf('f2'), rows = [], n = Math.floor((b - a) / s + 1e-9);
    for (var i = 0; i <= n; i++) { var x = +(a + i * s).toPrecision(12); rows.push([x, f ? short(f(x)) : '', g ? short(g(x)) : '']); }
    box.appendChild(table(['x', 'y1', 'y2'], rows));
  });
};
$('gpng').onclick = function () {
  var c = el('canvas'); c.width = cv.width; c.height = cv.height; var g = c.getContext('2d');
  g.fillStyle = css('--bg'); g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0); download('graph.png', c.toDataURL('image/png'));
};
function changed() { marks = []; $('gout').classList.add('hide'); draw(); }
['f1', 'f2'].forEach(function (i) { $(i).addEventListener('input', function () { store.set(i, $(i).value); series = []; changed(); }); });
function zoom(k) { V.s = Math.min(1e5, Math.max(1e-3, V.s * k)); draw(); }
$('zi').onclick = function () { zoom(1.4); }; $('zo').onclick = function () { zoom(1 / 1.4); };
$('zr').onclick = function () { V = { x: 0, y: 0, s: 50 }; trace = null; series = []; changed(); };
cv.addEventListener('wheel', function (e) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : .89); }, { passive: false });
function at(e) { var r = cv.getBoundingClientRect(), k = cv.clientWidth / r.width; return { px: (e.clientX - r.left) * k, py: (e.clientY - r.top) * k }; }
cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; trace = at(e); cv.setPointerCapture(e.pointerId); draw(); });
cv.addEventListener('pointermove', function (e) {
  if (drag) { V.x -= (e.clientX - drag.x) / V.s; V.y += (e.clientY - drag.y) / V.s; drag = { x: e.clientX, y: e.clientY }; }
  trace = at(e); draw();
});
cv.addEventListener('pointerup', function () { drag = null; });
window.addEventListener('resize', draw);
onTab[2] = draw;
