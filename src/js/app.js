/* shared state, settings, language, tabs, calculator, history */
var $ = function (i) { return document.getElementById(i); };
var E = makeEngine(), VERSION = '2.6.6';
var store = {
  get: function (k, d) { try { var v = localStorage.getItem('mo.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem('mo.' + k, JSON.stringify(v)); } catch (e) { } }
};
var S = Object.assign({ lang: 'fa', color: 0, font: 100, angle: 'DEG', dec: -1, vib: true, snd: false, music: true, track: '', vol: 30, gLang: 'auto', gGen: 'f', gVoice: '', gSpeed: 120, bg: true, bgop: 30, theme: 'dark', mode: 'normal' }, store.get('settings', {}));
function save() { store.set('settings', S); }
function L(fa, en) { return S.lang === 'en' ? en : fa; }
function emsg(x) { return S.lang === 'en' ? (x.en || x.message) : x.message; }
function fmt(v) { return E.fmt(v, { mode: S.mode, dec: S.dec < 0 ? null : S.dec }); }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function chip(parent, text, fn) { var b = el('button', 'chip', text); b.onclick = fn; parent.appendChild(b); return b; }
function toast(t) { var e = $('toast'); e.textContent = t; e.className = 's'; clearTimeout(toast.h); toast.h = setTimeout(function () { e.className = ''; }, 1800); }
function download(name, data, type) { var a = el('a'); a.href = typeof data === 'string' && data.indexOf('data:') === 0 ? data : URL.createObjectURL(new Blob([data], { type: type || 'text/plain;charset=utf-8' })); a.download = name; a.click(); }
var onLang = [];
function applyLang() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'en' ? 'ltr' : 'rtl';
  document.querySelectorAll('[data-en]').forEach(function (e) {
    if (e.dataset.fa === undefined) e.dataset.fa = e.innerHTML;
    if (S.lang === 'en') e.textContent = e.dataset.en; else e.innerHTML = e.dataset.fa;
  });
  onLang.forEach(function (f) { f(); }); moveInd();
}

/* ---- tabs ---- */
var onTab = {}, curTab = 1;
function tab(n) {
  curTab = n;
  for (var i = 1; i <= 5; i++) $('p' + i).classList.toggle('hide', i !== n);
  $('tabs').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.t === n); });
  moveInd(); if (onTab[n]) onTab[n]();
}
function moveInd() { var b = $('tabs').querySelector('.on'), i = $('ind'); i.style.width = b.offsetWidth + 'px'; i.style.transform = 'translateX(' + b.offsetLeft + 'px)'; }
$('tabs').onclick = function (e) { var b = e.target.closest('button'); if (b) tab(+b.dataset.t); };
window.addEventListener('resize', moveInd);

/* ---- calculator ---- */
var ex = $('expr'), lastValue = 0, hist = store.get('hist', []);
E.load(store.get('env', null)); E.env.angle = S.angle;
function saveEnv() { store.set('env', E.dump()); }
var keys = [['DEG', 'f', 'mode'], ['sin', 'f', 'sin('], ['cos', 'f', 'cos('], ['tan', 'f', 'tan('], ['⌫', 'o', 'bs'],
  ['sin⁻¹', 'f', 'asin('], ['cos⁻¹', 'f', 'acos('], ['tan⁻¹', 'f', 'atan('], ['ln', 'f', 'ln('], ['log', 'f', 'log('],
  ['√', 'f', 'sqrt('], ['x²', 'f', '^2'], ['xʸ', 'f', '^'], ['π', 'f', 'pi'], ['e', 'f', 'e'],
  ['(', 'f', '('], [')', 'f', ')'], ['n!', 'f', '!'], ['%', 'f', '%'], ['÷', 'o', '/'],
  ['7', '', '7'], ['8', '', '8'], ['9', '', '9'], ['×', 'o', '*'], ['AC', 'o', 'ac'],
  ['4', '', '4'], ['5', '', '5'], ['6', '', '6'], ['−', 'o', '-'], ['Ans', 'f', 'ans'],
  ['1', '', '1'], ['2', '', '2'], ['3', '', '3'], ['+', 'o', '+'], ['nCr', 'f', 'nCr('],
  ['0', '', '0'], ['.', '', '.'], ['×10ˣ', 'f', '*10^'], [',', 'f', ','], ['=', 'eq', 'eq']];
var keys2 = ['a', 'b', 'x', '≔', 'f(x)=', 'i', '[', ']', ';', 'abs(', 'diff(', 'integ(', 'mod', 'and', 'or', 'xor', '<<', '>>', 'not(', '0x'];
keys.forEach(function (k) { var b = el('button', k[1], k[0]); b.dataset.v = k[2]; if (k[2] === 'mode') b.id = 'modeBtn'; $('grid').appendChild(b); });
keys2.forEach(function (k) { var b = el('button', '', k.replace(/\($/, '')); b.dataset.v = k === '≔' ? '=' : /^(mod|and|or|xor|<<|>>)$/.test(k) ? ' ' + k + ' ' : k; $('grid2').appendChild(b); });
function ins(t) {
  var s = ex.selectionStart, e2 = ex.selectionEnd;
  ex.value = ex.value.slice(0, s) + t + ex.value.slice(e2); ex.setSelectionRange(s + t.length, s + t.length); live();
}
function show(v, anim) {
  lastValue = v; var r = $('res'); r.className = ''; r.textContent = fmt(v);
  if (anim) { void r.offsetWidth; r.className = 'pop'; }
  $('sub').textContent = Number.isSafeInteger(v) && v >= 0 ? 'HEX ' + v.toString(16).toUpperCase() + '  ·  BIN ' + v.toString(2) : '';
}
function isDef(s) { return /^\s*[A-Za-z_]\w*\s*(\([^)]*\))?\s*=/.test(s); }
function live() {
  var r = $('res'); $('sub').textContent = '';
  if (!ex.value.trim()) { r.className = ''; r.textContent = '0'; lastValue = 0; return; }
  if (isDef(ex.value)) { r.textContent = ''; return; }
  try { show(E.compile(ex.value)(), false); } catch (x) { r.textContent = ''; }
}
function fail(x) { var r = $('res'); r.className = ''; void r.offsetWidth; r.className = 'err'; r.textContent = emsg(x); $('sub').textContent = ''; }
function equals() {
  if (!ex.value.trim()) return;
  try {
    var o = E.run(ex.value), text;
    if (o.value !== undefined) {
      var v = o.value;
      if (typeof v === 'number' && !isFinite(v)) throw Object.assign(new Error(isNaN(v) ? 'تعریف نشده' : 'بی‌نهایت / تقسیم بر صفر'), { en: isNaN(v) ? 'Undefined' : 'Infinity / division by zero' });
      E.env.ans = v; show(v, true); text = (o.def ? o.def + ' = ' : '') + fmt(v);
    } else { text = o.def; $('res').className = 'pop'; $('res').textContent = '✓'; }
    hist.unshift([ex.value, text]); hist.length = Math.min(hist.length, 500); store.set('hist', hist);
    saveEnv(); drawHist(); drawVars();
  } catch (x) { fail(x); }
}
function drawHist() {
  var h = $('hist'); h.textContent = '';
  if (!hist.length) h.appendChild(el('div', '', L('تاریخچه خالی است', 'History is empty')));
  hist.forEach(function (it, i) {
    var d = el('div'), x = el('button', 'x', '✕');
    d.append(el('span', '', it[0]), el('span', '', '= ' + it[1]), x);
    d.onclick = function () { ex.value = it[0]; live(); };
    x.onclick = function (ev) { ev.stopPropagation(); hist.splice(i, 1); store.set('hist', hist); drawHist(); };
    h.appendChild(d);
  });
}
function drawVars() {
  var bar = $('vars'); bar.textContent = '';
  var d = E.dump();
  Object.keys(d.vars).forEach(function (k) { item(k, k + ' = ' + fmt(d.vars[k]), function () { delete E.env.vars[k]; }); });
  d.funcs.forEach(function (f) { item(f.name + '(', f.name + '(' + f.params.join(',') + ') = ' + f.src.trim(), function () { delete E.env.funcs[f.name]; }); });
  function item(token, label, remove) {
    chip(bar, label.length > 30 ? label.slice(0, 29) + '…' : label, function () { ins(token); });
    chip(bar, '✕', function () { remove(); saveEnv(); drawVars(); live(); });
  }
}
function buzz() { try { if (S.vib && navigator.vibrate) navigator.vibrate(8); } catch (e) { } }
var ANG = ['DEG', 'RAD', 'GRAD'];
function setMode(m) { E.env.angle = m; $('modeBtn').textContent = $('mode2').textContent = m; saveEnv(); live(); }
function press(ev) {
  var b = ev.target.closest('button'); if (!b) return; buzz(); if (window.click_) click_();
  var rp = el('i', 'rp'), r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 1.6;
  rp.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (ev.clientX - r.left - s / 2) + 'px;top:' + (ev.clientY - r.top - s / 2) + 'px';
  b.appendChild(rp); setTimeout(function () { rp.remove(); }, 520);
  var v = b.dataset.v;
  if (v === 'ac') { ex.value = ''; live(); }
  else if (v === 'bs') { var a = ex.selectionStart, z = ex.selectionEnd; if (a === z && a > 0) a--; ex.value = ex.value.slice(0, a) + ex.value.slice(z); ex.setSelectionRange(a, a); live(); }
  else if (v === 'eq') equals();
  else if (v === 'mode') setMode(ANG[(ANG.indexOf(E.env.angle) + 1) % 3]);
  else ins(v);
  ex.focus();
}
function clearAll() { ex.value = ''; live(); ex.focus(); }
/* deletes the selection, or the one character before the cursor */
function backspace() { var a = ex.selectionStart, z = ex.selectionEnd; if (a === z && a > 0) a--; ex.value = ex.value.slice(0, a) + ex.value.slice(z); ex.setSelectionRange(a, a); live(); ex.focus(); }
$('dclear').onclick = function () { buzz(); clearAll(); };
var holdT = 0, repeatT = 0;
function release() { clearTimeout(holdT); clearInterval(repeatT); }
$('dback').addEventListener('pointerdown', function (e) { e.preventDefault(); release(); buzz(); backspace(); holdT = setTimeout(function () { repeatT = setInterval(backspace, 80); }, 400); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { $('dback').addEventListener(n, release); });
window.addEventListener('blur', release);
$('dback').onclick = function (e) { if (e.detail === 0) backspace(); }; /* keyboard activation */
$('grid').addEventListener('click', press); $('grid2').addEventListener('click', press);
function drawMem() {
  var m = $('mem'); m.textContent = '';
  chip(m, 'MC', function () { E.env.M = 0; saveEnv(); toast(L('حافظه پاک شد', 'Memory cleared')); });
  chip(m, 'MR', function () { ins('M'); });
  [['M+', 1], ['M−', -1]].forEach(function (p) { chip(m, p[0], function () { if (typeof lastValue === 'number' && isFinite(lastValue)) { E.env.M += p[1] * lastValue; saveEnv(); toast('M = ' + fmt(E.env.M)); } }); });
  chip(m, L('کپی ⧉', 'Copy ⧉'), function () { navigator.clipboard.writeText($('res').textContent).then(function () { toast(L('کپی شد', 'Copied')); }, function () { toast(L('کپی ممکن نشد', 'Copy failed')); }); });
  var names = { normal: L('عادی', 'Normal'), frac: L('کسری', 'Fraction'), eng: L('مهندسی', 'Engineering') };
  var modes = Object.keys(names);
  chip(m, L('نمایش: ', 'Format: ') + names[S.mode], function () { S.mode = modes[(modes.indexOf(S.mode) + 1) % 3]; save(); drawMem(); drawVars(); live(); });
  chip(m, L('دکمه‌های بیشتر', 'More keys'), function () { S.more = !S.more; save(); $('grid2').classList.toggle('hide', !S.more); });
}
['c 299792458', 'g 9.80665', 'h 6.62607015e-34', 'k_B 1.380649e-23', 'N_A 6.02214076e23', 'q 1.602176634e-19', 'ε₀ 8.8541878128e-12', 'R 8.314462618'].forEach(function (c) { var p = c.split(' '); chip($('consts'), p[0], function () { ins(p[1]); }); });
$('grid2').classList.toggle('hide', !S.more);
ex.addEventListener('keydown', function (e) { if (e.key === 'Enter') equals(); });
ex.addEventListener('input', live);
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey && e.key >= '1' && e.key <= '5') { e.preventDefault(); tab(+e.key); return; }
  if (curTab !== 1) return;
  if (e.key === 'Escape') { ex.value = ''; live(); ex.focus(); }
  else if (!e.ctrlKey && !e.metaKey && e.key.length === 1 && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)) ex.focus();
});

/* ---- history: delete and export ---- */
$('hclear').onclick = function () { if (hist.length && confirm(L('همه‌ی تاریخچه حذف شود؟', 'Delete the whole history?'))) { hist = []; store.set('hist', hist); drawHist(); } };
function histText() { return hist.map(function (h) { return h[0] + '  =  ' + h[1]; }).join('\r\n'); }
$('htxt').onclick = function () { download('history.txt', '\ufeff' + histText()); };
$('hpdf').onclick = function () {
  var pre = el('pre', '', histText()), html = '<meta charset="utf-8"><h2>MO Eng Coding</h2><pre style="white-space:pre-wrap;font-size:13px">' + pre.innerHTML + '</pre>';
  if (window.mo) return window.mo.pdf(html).then(function (ok) { if (ok) toast(L('ذخیره شد', 'Saved')); });
  var w = window.open(''); if (w) { w.document.write(html); w.document.close(); w.print(); }
};
onLang.push(drawHist, drawMem, drawVars);
