/* converter, equations, matrices, statistics, formulas, constants */
var SUBS = [['conv', 'تبدیل', 'Convert'], ['eq', 'معادله', 'Equations'], ['mat', 'ماتریس', 'Matrix'], ['stat', 'آمار', 'Statistics'], ['form', 'فرمول‌ها', 'Formulas'], ['const', 'ثابت‌ها', 'Constants']], sub = 'conv';
function drawSubs() {
  var b = $('subtabs'); b.textContent = '';
  SUBS.forEach(function (s) {
    var c = chip(b, L(s[1], s[2]), function () { sub = s[0]; drawSubs(); });
    if (s[0] === sub) c.style.background = 'var(--fn)';
    $('s-' + s[0]).classList.toggle('hide', s[0] !== sub);
  });
}
/* numbers typed by the user may be expressions such as 1/3 or 4.7*10^3 */
function val(s) { var v = E.compile(s)(); if (typeof v !== 'number' || !isFinite(v)) throw Object.assign(new Error('عدد نامعتبر: ' + s), { en: 'Invalid number: ' + s }); return v; }
function list(s) { return s.trim().split(/[\s,;،]+/).filter(Boolean).map(val); }
function guard(out, fn) { try { $(out).textContent = fn(); } catch (x) { $(out).textContent = '⚠ ' + emsg(x); } }

/* ---- unit converter ---- */
var U = [['طول', 'Length', { m: 1, km: 1e3, cm: .01, mm: 1e-3, mile: 1609.344, ft: .3048, in: .0254, yd: .9144 }],
  ['جرم', 'Mass', { kg: 1, g: 1e-3, mg: 1e-6, lb: .45359237, oz: .028349523, ton: 1e3 }],
  ['زمان', 'Time', { s: 1, ms: 1e-3, min: 60, h: 3600, day: 86400, week: 604800 }],
  ['سرعت', 'Speed', { 'm/s': 1, 'km/h': 1 / 3.6, mph: .44704, knot: .514444444 }],
  ['فشار', 'Pressure', { Pa: 1, kPa: 1e3, MPa: 1e6, bar: 1e5, psi: 6894.757, atm: 101325, mmHg: 133.322 }],
  ['انرژی', 'Energy', { J: 1, kJ: 1e3, cal: 4.184, kcal: 4184, Wh: 3600, kWh: 3.6e6, eV: 1.602176634e-19 }],
  ['توان', 'Power', { W: 1, kW: 1e3, MW: 1e6, hp: 745.7 }],
  ['سطح', 'Area', { 'm²': 1, 'cm²': 1e-4, 'km²': 1e6, ha: 1e4, 'ft²': .09290304, acre: 4046.8564 }],
  ['حجم', 'Volume', { L: 1, mL: 1e-3, 'm³': 1e3, gal: 3.785411784, 'ft³': 28.316846592 }],
  ['داده', 'Data', { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: .125 }],
  ['دما', 'Temperature', { '°C': 1, '°F': 1, K: 1 }]];
var cat = $('cat'), uf = $('uf'), ut = $('ut');
function options(sel, names) { sel.textContent = ''; names.forEach(function (n) { sel.appendChild(el('option', '', n)); }); }
function fillCats() { var i = Math.max(0, cat.selectedIndex); options(cat, U.map(function (u) { return L(u[0], u[1]); })); cat.selectedIndex = i; }
function fill() { var ks = Object.keys(U[cat.selectedIndex][2]); [uf, ut].forEach(function (s, i) { options(s, ks); s.selectedIndex = i; }); conv(); }
function conv() {
  var v = parseFloat($('ua').value), u = U[cat.selectedIndex], a = uf.value, b = ut.value, r;
  if (isNaN(v)) { $('ub').value = ''; return; }
  if (u[1] === 'Temperature') { var c = a === '°C' ? v : a === '°F' ? (v - 32) * 5 / 9 : v - 273.15; r = b === '°C' ? c : b === '°F' ? c * 9 / 5 + 32 : c + 273.15; }
  else r = v * u[2][a] / u[2][b];
  $('ub').value = fmt(r);
}
cat.onchange = fill; uf.onchange = ut.onchange = conv; $('ua').oninput = conv;
$('sw').onclick = function () { var t = uf.selectedIndex; uf.selectedIndex = ut.selectedIndex; ut.selectedIndex = t; conv(); };
fillCats(); fill();
var B = { b10: [10, ''], b16: [16, '0x'], b2: [2, '0b'], b8: [8, '0o'] };
Object.keys(B).forEach(function (id) {
  $(id).addEventListener('input', function () {
    var s = this.value.trim(), n = null;
    try { if (s) n = BigInt(B[id][1] + s); } catch (e) { }
    Object.keys(B).forEach(function (o) { if (o !== id) $(o).value = n === null ? '' : n.toString(B[o][0]).toUpperCase(); });
  });
});

/* ---- equations ---- */
function drawCoef() {
  var n = +$('deg').value, box = $('coef'); box.textContent = '';
  for (var i = 0; i <= n; i++) { var inp = el('input', 'f'); inp.placeholder = String.fromCharCode(97 + i) + (n - i ? ' x^' + (n - i) : ''); inp.value = n === 2 ? [1, -5, 6][i] : i === 0 ? 1 : 0; box.appendChild(inp); }
}
$('deg').onchange = drawCoef; drawCoef();
$('psolve').onclick = function () {
  guard('pout', function () {
    var co = Array.from($('coef').children, function (i) { return val(i.value || '0'); });
    return E.polyroots(co).map(function (r, i) { return 'x' + (i + 1) + ' = ' + fmt(r); }).join('\n');
  });
};
function drawSys() {
  var n = +$('nsys').value, t = el('table');
  for (var r = 0; r < n; r++) {
    var tr = el('tr');
    for (var c = 0; c <= n; c++) { var inp = el('input', 'f'); inp.placeholder = c === n ? '=' : 'x' + (c + 1); inp.value = c === r ? 1 : c === n ? r + 1 : 0; var td = el('td'); td.appendChild(inp); tr.appendChild(td); }
    t.appendChild(tr);
  }
  $('sys').textContent = ''; $('sys').appendChild(t);
}
$('nsys').onchange = drawSys; drawSys();
$('ssolve').onclick = function () {
  guard('sout', function () {
    var rows = Array.from($('sys').querySelectorAll('tr'), function (tr) { return Array.from(tr.querySelectorAll('input'), function (i) { return val(i.value || '0'); }); });
    var b = rows.map(function (r) { return r.pop(); });
    return E.linsolve(rows, b).map(function (x, i) { return 'x' + (i + 1) + ' = ' + fmt(E.clean(x)); }).join('\n');
  });
};

/* ---- matrices ---- */
function matrix(id) {
  var m = $(id).value.trim().split(/\n+/).map(list);
  if (!m[0].length || m.some(function (r) { return r.length !== m[0].length; })) throw Object.assign(new Error('طول ردیف‌های ماتریس ' + (id === 'ma' ? 'A' : 'B') + ' برابر نیست'), { en: 'Matrix rows differ in length' });
  return m;
}
[['A+B', 'A+B'], ['A−B', 'A-B'], ['A×B', 'A*B'], ['det A', 'det(A)'], ['det B', 'det(B)'], ['A⁻¹', 'inv(A)'], ['B⁻¹', 'inv(B)'], ['Aᵀ', 'transpose(A)']].forEach(function (op) {
  chip($('mops'), op[0], function () {
    guard('mout', function () {
      var vars = { A: /A/.test(op[1]) ? matrix('ma') : null, B: /B/.test(op[1]) ? matrix('mb') : null };
      var r = E.compile(op[1])(vars);
      return E.isM(r) ? r.map(function (row) { return row.map(function (x) { return fmt(E.clean(x)); }).join('\t'); }).join('\n') : fmt(E.clean(r));
    });
  });
});

/* ---- statistics ---- */
function regression() {
  var x = list($('sx').value), y = list($('sy').value);
  if (x.length !== y.length || x.length < 2) throw Object.assign(new Error('برای رگرسیون، تعداد X و Y باید برابر و حداقل ۲ باشد'), { en: 'X and Y need the same length (at least 2)' });
  var n = x.length, mx = E.F.mean(x), my = E.F.mean(y), sxx = 0, syy = 0, sxy = 0;
  for (var i = 0; i < n; i++) { sxx += (x[i] - mx) * (x[i] - mx); syy += (y[i] - my) * (y[i] - my); sxy += (x[i] - mx) * (y[i] - my); }
  if (!sxx) throw Object.assign(new Error('مقادیر X همه یکسان‌اند'), { en: 'All X values are equal' });
  var b = sxy / sxx; return { a: my - b * mx, b: b, r: syy ? sxy / Math.sqrt(sxx * syy) : 1, x: x, y: y };
}
$('scalc').onclick = function () {
  guard('stout', function () {
    var x = list($('sx').value);
    var out = ['n = ' + x.length];
    ['sum', 'mean', 'median', 'min', 'max'].concat(x.length > 1 ? ['var', 'std', 'stdp'] : []).forEach(function (f) { out.push(f + ' = ' + fmt(E.F[f](x))); });
    if ($('sy').value.trim()) { var g = regression(); out.push('', 'y = ' + fmt(g.a) + ' + ' + fmt(g.b) + '·x', 'r = ' + fmt(g.r), 'r² = ' + fmt(g.r * g.r)); }
    return out.join('\n');
  });
};
$('splot').onclick = function () {
  try {
    var g = regression();
    $('f1').value = +g.a.toPrecision(8) + ' + (' + +g.b.toPrecision(8) + ')*x'; $('f2').value = '';
    marks = g.x.map(function (x, i) { return [x, g.y[i]]; });
    var lo = Math.min.apply(null, g.x), hi = Math.max.apply(null, g.x);
    tab(2);
    V.x = (lo + hi) / 2; V.y = E.F.mean(g.y);
    V.s = Math.min(cv.clientWidth / ((hi - lo) * 1.3 || 10), cv.clientHeight / ((Math.max.apply(null, g.y) - Math.min.apply(null, g.y)) * 1.3 || 10));
    draw();
  } catch (x) { $('stout').textContent = '⚠ ' + emsg(x); }
};

/* ---- formula library: [fa, en, inputs "name=default", compute] ---- */
var COL = [['سیاه', 'Black'], ['قهوه‌ای', 'Brown'], ['قرمز', 'Red'], ['نارنجی', 'Orange'], ['زرد', 'Yellow'], ['سبز', 'Green'], ['آبی', 'Blue'], ['بنفش', 'Violet'], ['خاکستری', 'Gray'], ['سفید', 'White']];
var FORMS = [
  ['قانون اهم', "Ohm's law", ['V (V)=12', 'R (Ω)=470'], function (V, R) { return { 'I (A)': V / R, 'P (W)': V * V / R }; }],
  ['مقاومت سری و موازی', 'Series / parallel resistors', ['R1, R2, … (Ω)=100 220 330'], function (r) { return { 'series (Ω)': E.F.sum(r), 'parallel (Ω)': 1 / r.reduce(function (s, x) { return s + 1 / x; }, 0) }; }, true],
  ['کد رنگی مقاومت', 'Resistor color code', 'color'],
  ['تقسیم ولتاژ', 'Voltage divider', ['Vin=12', 'R1=1000', 'R2=2200'], function (v, a, b) { return { 'Vout (V)': v * b / (a + b) }; }],
  ['مدار RC', 'RC circuit', ['R (Ω)=10000', 'C (F)=100*10^-6'], function (R, C) { return { 'τ (s)': R * C, 'fc (Hz)': 1 / (2 * Math.PI * R * C), '~99% charge (s)': 5 * R * C }; }],
  ['مدار RL', 'RL circuit', ['R (Ω)=100', 'L (H)=0.5'], function (R, l) { return { 'τ (s)': l / R, 'fc (Hz)': R / (2 * Math.PI * l) }; }],
  ['تشدید LC', 'LC resonance', ['L (H)=10^-3', 'C (F)=10^-6'], function (l, c) { return { 'f0 (Hz)': 1 / (2 * Math.PI * Math.sqrt(l * c)) }; }],
  ['فشار', 'Pressure', ['F (N)=500', 'A (m²)=0.02'], function (f, a) { return { 'P (Pa)': f / a }; }],
  ['فشار سیال ساکن', 'Hydrostatic pressure', ['ρ (kg/m³)=1000', 'h (m)=10'], function (r, h) { return { 'P gauge (Pa)': r * 9.80665 * h }; }],
  ['دبی و سرعت در لوله', 'Pipe flow', ['Q (m³/s)=0.01', 'D (m)=0.1'], function (q, d) { return { 'v (m/s)': q / (Math.PI * d * d / 4) }; }],
  ['عدد رینولدز', 'Reynolds number', ['ρ (kg/m³)=1000', 'v (m/s)=1.5', 'D (m)=0.05', 'μ (Pa·s)=0.001'], function (r, v, d, m) { return { Re: r * v * d / m }; }],
  ['انرژی جنبشی و پتانسیل', 'Kinetic / potential energy', ['m (kg)=10', 'v (m/s)=5', 'h (m)=2'], function (m, v, h) { return { 'Ek (J)': m * v * v / 2, 'Ep (J)': m * 9.80665 * h }; }],
  ['گاز ایده‌آل', 'Ideal gas', ['n (mol)=1', 'T (K)=298.15', 'V (m³)=0.0245'], function (n, t, v) { return { 'P (Pa)': n * 8.314462618 * t / v }; }],
  ['تنش و کرنش', 'Stress / strain', ['F (N)=10000', 'A (m²)=10^-4', 'E (Pa)=200*10^9'], function (f, a, y) { return { 'σ (Pa)': f / a, 'ε': f / a / y }; }]];
var fsel = $('fsel');
function fillForms() { var i = Math.max(0, fsel.selectedIndex); options(fsel, FORMS.map(function (f) { return L(f[0], f[1]); })); fsel.selectedIndex = i; drawForm(); }
function drawForm() {
  var f = FORMS[fsel.selectedIndex], box = $('fin'); box.textContent = ''; $('fout').textContent = '';
  if (f[2] === 'color') {
    var names = COL.map(function (c) { return L(c[0], c[1]); });
    var mults = names.concat([L('طلایی ×0.1', 'Gold ×0.1'), L('نقره‌ای ×0.01', 'Silver ×0.01')]);
    var tols = [[L('طلایی', 'Gold'), 5], [L('نقره‌ای', 'Silver'), 10], [L('قهوه‌ای', 'Brown'), 1], [L('قرمز', 'Red'), 2], [L('سبز', 'Green'), .5]];
    var sels = [[names, 1, L('رنگ اول', 'Band 1')], [names, 0, L('رنگ دوم', 'Band 2')], [mults, 2, L('ضریب', 'Multiplier')], [tols.map(function (t) { return t[0] + ' ±' + t[1] + '%'; }), 0, L('تلرانس', 'Tolerance')]].map(function (d) {
      var s = el('select'); options(s, d[0]); s.selectedIndex = d[1]; s.onchange = calcColor; box.append(el('label', '', d[2]), s); return s;
    });
    function calcColor() {
      var m = sels[2].selectedIndex, k = m < 10 ? Math.pow(10, m) : m === 10 ? .1 : .01;
      $('fout').textContent = E.fmt((sels[0].selectedIndex * 10 + sels[1].selectedIndex) * k, { mode: 'eng' }) + 'Ω ±' + tols[sels[3].selectedIndex][1] + '%';
    }
    return calcColor();
  }
  var inputs = f[2].map(function (d) { var p = d.split('='), i = el('input', 'f'); i.value = p[1]; i.oninput = run; box.append(el('label', '', p[0]), i); return i; });
  function run() {
    guard('fout', function () {
      var r = f[3].apply(null, inputs.map(function (i) { return f[4] ? list(i.value) : val(i.value); }));
      return Object.keys(r).map(function (k) { return k + ' = ' + fmt(r[k]); }).join('\n');
    });
  }
  run();
}
fsel.onchange = drawForm;

/* ---- physical constants (CODATA) ---- */
var CONSTS = ('سرعت نور|Speed of light|c|299792458|m/s;ثابت پلانک|Planck constant|h|6.62607015e-34|J·s;پلانک کاهیده|Reduced Planck|ħ|1.054571817e-34|J·s;بار بنیادی|Elementary charge|e|1.602176634e-19|C;'
  + 'ثابت بولتزمن|Boltzmann|k_B|1.380649e-23|J/K;عدد آووگادرو|Avogadro|N_A|6.02214076e23|1/mol;ثابت گازها|Gas constant|R|8.314462618|J/(mol·K);ثابت گرانش|Gravitational constant|G|6.6743e-11|m³/(kg·s²);'
  + 'شتاب گرانش استاندارد|Standard gravity|g|9.80665|m/s²;گذردهی خلأ|Vacuum permittivity|ε₀|8.8541878128e-12|F/m;تراوایی خلأ|Vacuum permeability|μ₀|1.25663706212e-6|N/A²;امپدانس خلأ|Vacuum impedance|Z₀|376.730313668|Ω;ثابت کولن|Coulomb constant|k_e|8.9875517923e9|N·m²/C²;'
  + 'جرم الکترون|Electron mass|m_e|9.1093837015e-31|kg;جرم پروتون|Proton mass|m_p|1.67262192369e-27|kg;جرم نوترون|Neutron mass|m_n|1.67492749804e-27|kg;واحد جرم اتمی|Atomic mass unit|u|1.6605390666e-27|kg;'
  + 'ثابت فارادی|Faraday constant|F|96485.33212|C/mol;استفان–بولتزمن|Stefan–Boltzmann|σ|5.670374419e-8|W/(m²·K⁴);ثابت وین|Wien constant|b|2.897771955e-3|m·K;ثابت ریدبرگ|Rydberg constant|R∞|10973731.56816|1/m;ثابت ساختار ریز|Fine-structure constant|α|7.2973525693e-3|;'
  + 'شعاع بور|Bohr radius|a₀|5.29177210903e-11|m;مگنتون بور|Bohr magneton|μ_B|9.2740100783e-24|J/T;کوانتوم شار|Flux quantum|Φ₀|2.067833848e-15|Wb;فشار جو استاندارد|Standard atmosphere|atm|101325|Pa;حجم مولی گاز (STP)|Molar volume (STP)|V_m|0.02241396954|m³/mol;'
  + 'سرعت صوت در هوا (20°C)|Speed of sound (air 20°C)|v|343.2|m/s;چگالی آب (4°C)|Water density (4°C)|ρ|999.97|kg/m³;جرم زمین|Earth mass|M⊕|5.9722e24|kg;شعاع زمین|Earth radius|R⊕|6.371e6|m;یکای نجومی|Astronomical unit|AU|1.495978707e11|m').split(';').map(function (r) { return r.split('|'); });
function drawConsts() {
  var q = $('cq').value.trim().toLowerCase(), box = $('clist'); box.textContent = '';
  $('cq').placeholder = L('جستجو…', 'Search…');
  var t = el('table');
  CONSTS.filter(function (c) { return c.join(' ').toLowerCase().indexOf(q) > -1; }).forEach(function (c) {
    var tr = el('tr'); [c[2], L(c[0], c[1]), c[3] + ' ' + c[4]].forEach(function (v) { tr.appendChild(el('td', '', v)); });
    tr.onclick = function () { tab(1); ins(c[3]); };
    t.appendChild(tr);
  });
  box.appendChild(t);
}
$('cq').oninput = drawConsts;
onLang.push(drawSubs, fillCats, fillForms, drawConsts);
