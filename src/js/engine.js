/* Math engine. Self-contained on purpose: the code console copies it into a Worker with toString(). */
function makeEngine() {
  var env = { angle: 'DEG', vars: Object.create(null), funcs: Object.create(null), ans: 0, M: 0 };
  function err(fa, en) { var e = new Error(fa); e.en = en; return e; }

  /* ---- values: number | {re,im} | matrix (array of rows) ---- */
  function C(re, im) { if (Math.abs(im) <= 1e-13 * Math.max(1, Math.abs(re))) return re; return { re: re, im: im }; }
  function isC(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) && 're' in v; }
  function isM(v) { return Array.isArray(v); }
  function toC(v) { if (isC(v)) return v; if (typeof v !== 'number') throw err('نوع ورودی نامعتبر است', 'Invalid input type'); return { re: v, im: 0 }; }
  function num(v) { if (typeof v !== 'number') throw err('عدد حقیقی لازم است', 'A real number is required'); return v; }

  function add(a, b) {
    if (isM(a) || isM(b)) return zip(a, b, add);
    if (isC(a) || isC(b)) { a = toC(a); b = toC(b); return C(a.re + b.re, a.im + b.im); }
    return num(a) + num(b);
  }
  function neg(a) { if (isM(a)) return a.map(function (r) { return r.map(neg); }); if (isC(a)) return C(-a.re, -a.im); return -num(a); }
  function sub(a, b) { return add(a, neg(b)); }
  function zip(a, b, f) {
    if (!isM(a) || !isM(b) || a.length !== b.length || a[0].length !== b[0].length) throw err('ابعاد ماتریس‌ها یکسان نیست', 'Matrix sizes differ');
    return a.map(function (r, i) { return r.map(function (x, j) { return f(x, b[i][j]); }); });
  }
  function mul(a, b) {
    if (isM(a) && isM(b)) {
      if (a[0].length !== b.length) throw err('ابعاد ماتریس برای ضرب مناسب نیست', 'Matrix sizes do not match');
      return a.map(function (r) { return b[0].map(function (_, j) { return r.reduce(function (s, x, k) { return add(s, mul(x, b[k][j])); }, 0); }); });
    }
    if (isM(a)) return a.map(function (r) { return r.map(function (x) { return mul(x, b); }); });
    if (isM(b)) return mul(b, a);
    if (isC(a) || isC(b)) { a = toC(a); b = toC(b); return C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
    return num(a) * num(b);
  }
  function div(a, b) {
    if (isM(b)) return mul(a, inv(b));
    if (isM(a)) return mul(a, div(1, b));
    if (isC(a) || isC(b)) {
      a = toC(a); b = toC(b); var d = b.re * b.re + b.im * b.im;
      return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
    }
    return num(a) / num(b);
  }
  function cabs(z) { return isC(z) ? Math.hypot(z.re, z.im) : Math.abs(num(z)); }
  function carg(z) { z = toC(z); return Math.atan2(z.im, z.re); }
  function cexp(z) { z = toC(z); var m = Math.exp(z.re); return C(m * Math.cos(z.im), m * Math.sin(z.im)); }
  function cln(z) { if (!isC(z) && z >= 0) return Math.log(z); return C(Math.log(cabs(z)), carg(z)); }
  function sqrt(z) {
    if (!isC(z)) return num(z) >= 0 ? Math.sqrt(z) : C(0, Math.sqrt(-z));
    var m = cabs(z); return C(Math.sqrt((m + z.re) / 2), (z.im < 0 ? -1 : 1) * Math.sqrt((m - z.re) / 2));
  }
  function pow(a, b) {
    if (isM(a)) {
      b = num(b); if (b !== Math.floor(b) || Math.abs(b) > 1000 || a.length !== a[0].length) throw err('توان ماتریس نامعتبر است', 'Invalid matrix power');
      var r = identity(a.length), base = b < 0 ? inv(a) : a;
      for (var i = Math.abs(b); i > 0; i = Math.floor(i / 2)) { if (i % 2) r = mul(r, base); base = mul(base, base); }
      return r;
    }
    if (!isC(a) && !isC(b) && (num(a) >= 0 || num(b) === Math.floor(b))) return Math.pow(a, b);
    if (!isC(b) && b === Math.floor(b) && Math.abs(b) <= 100) { var q = 1; for (var k = 0; k < Math.abs(b); k++) q = mul(q, a); return b < 0 ? div(1, q) : q; }
    if (cabs(a) === 0) return 0;
    return cexp(mul(b, cln(a)));
  }

  /* ---- matrices ---- */
  function identity(n) { n = num(n); if (n < 1 || n > 20 || n % 1) throw err('اندازه نامعتبر', 'Invalid size'); return Array.from({ length: n }, function (_, i) { return Array.from({ length: n }, function (_, j) { return +(i === j); }); }); }
  function square(m) { if (!isM(m) || m.length !== m[0].length) throw err('ماتریس مربعی لازم است', 'A square matrix is required'); return m.map(function (r) { return r.map(num); }); }
  function gauss(m) { /* Gauss-Jordan with partial pivoting; returns determinant and inverse */
    var a = square(m), n = a.length, I = identity(n), det = 1, scale = Math.max.apply(null, a.map(function (r) { return Math.max.apply(null, r.map(Math.abs)); }));
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      if (Math.abs(a[p][c]) <= 1e-12 * scale) return { det: 0, inv: null };
      if (p !== c) { var t = a[p]; a[p] = a[c]; a[c] = t; t = I[p]; I[p] = I[c]; I[c] = t; det = -det; }
      var pv = a[c][c]; det *= pv;
      for (var j = 0; j < n; j++) { a[c][j] /= pv; I[c][j] /= pv; }
      for (r = 0; r < n; r++) if (r !== c) { var f = a[r][c]; for (j = 0; j < n; j++) { a[r][j] -= f * a[c][j]; I[r][j] -= f * I[c][j]; } }
    }
    return { det: det, inv: I };
  }
  function det(m) { return gauss(m).det; }
  function inv(m) { var g = gauss(m); if (!g.inv) throw err('ماتریس وارون‌پذیر نیست', 'Matrix is singular'); return g.inv; }
  function linsolve(A, b) { var x = mul(inv(A), b.map(function (v) { return [v]; })); return x.map(function (r) { return r[0]; }); }

  /* ---- polynomial roots (Durand-Kerner + polishing); coefficients highest first ---- */
  function polyroots(co) {
    co = co.map(num); while (co.length && co[0] === 0) co.shift();
    if (co.length < 2) throw err('معادله‌ای برای حل وجود ندارد', 'Nothing to solve');
    var zeros = []; while (co[co.length - 1] === 0) { co.pop(); zeros.push(0); }
    var n = co.length - 1; if (!n) return zeros;
    var a = co.map(function (c) { return c / co[0]; });
    function horner(c, z) { return c.reduce(function (s, k) { return add(mul(s, z), k); }, 0); }
    function deriv(c) { return c.slice(0, -1).map(function (k, i) { return k * (c.length - 1 - i); }); }
    function P(z) { return horner(a, z); }
    var R = 1 + Math.max.apply(null, a.slice(1).map(Math.abs)), z = [];
    for (var i = 0; i < n; i++) z.push(C(R / 2 * Math.cos(2 * Math.PI * i / n + 0.4), R / 2 * Math.sin(2 * Math.PI * i / n + 0.4)));
    for (var it = 0; it < 1000; it++) {
      var moved = 0;
      for (i = 0; i < n; i++) {
        var den = 1; for (var j = 0; j < n; j++) if (j !== i) den = mul(den, sub(z[i], z[j]));
        if (cabs(den) === 0) { z[i] = add(z[i], 1e-7); moved = 1; continue; }
        var d = div(P(z[i]), den); z[i] = sub(z[i], d); moved = Math.max(moved, cabs(d));
      }
      if (moved < 1e-15) break;
    }
    /* a repeated root comes out as a small cluster; its average is far more accurate */
    z = z.map(function (v) {
      var near = z.filter(function (w) { return cabs(sub(v, w)) < 2e-3 * Math.max(1, cabs(v)); });
      if (near.length < 2) return v;
      var mid = div(near.reduce(function (s, w) { return add(s, w); }, 0), near.length);
      /* Newton on the (k-1)th derivative, where this is a simple root */
      var d = a; for (var k = 1; k < near.length; k++) d = deriv(d);
      var d1 = deriv(d);
      for (var j = 0; j < 20; j++) { var slope = horner(d1, mid); if (cabs(slope) === 0) break; mid = sub(mid, div(horner(d, mid), slope)); }
      return cabs(P(mid)) < 1e-6 ? mid : v;
    });
    return z.map(function (v) {
      var x = toC(v);
      if (Math.abs(x.im) < 1e-5 * Math.max(1, Math.abs(x.re))) { if (cabs(P(x.re)) <= cabs(P(v)) + 1e-9) v = x.re; }
      return clean(v);
    }).concat(zeros).sort(function (p, q) { return toC(p).re - toC(q).re || toC(p).im - toC(q).im; });
  }
  function clean(v) { var r = function (x) { var y = Math.round(x * 1e7) / 1e7; return Math.abs(x - y) < 1e-7 ? y : x; }; return isC(v) ? C(r(v.re), r(v.im)) : r(v); }

  /* ---- functions ---- */
  var G = { pi: Math.PI, e: Math.E, i: { re: 0, im: 1 } };
  function unit() { return env.angle === 'DEG' ? Math.PI / 180 : env.angle === 'GRAD' ? Math.PI / 200 : 1; }
  function snap(v) { var h = Math.round(v * 2) / 2; return Math.abs(v - h) < 1e-12 && Math.abs(h) <= 1 ? h : v; }
  function sin(x) { return snap(Math.sin(num(x) * unit())); }
  function cos(x) { return snap(Math.cos(num(x) * unit())); }
  function flat(a) { var o = []; (function w(x) { if (isM(x)) x.forEach(w); else o.push(num(x)); })(a); return o; }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function variance(a, sample) { var m = mean(a); if (a.length < 1 + sample) throw err('داده کافی نیست', 'Not enough data'); return a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - sample); }
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }
  function fact(n) { n = num(n); if (n < 0 || n % 1) throw err('فاکتوریل فقط برای عدد صحیح نامنفی', 'Factorial needs a non-negative integer'); if (n > 170) return Infinity; var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  function gcd(a, b) { a = Math.abs(num(a)); b = Math.abs(num(b)); if (a % 1 || b % 1) throw err('عدد صحیح لازم است', 'Integers required'); while (b) { var t = a % b; a = b; b = t; } return a; }
  function nCr(n, r) { if (r < 0 || r > n || n % 1 || r % 1) throw err('ورودی nCr نامعتبر', 'Invalid nCr input'); r = Math.min(r, n - r); var q = 1; for (var i = 1; i <= r; i++) { q = q * (n - r + i) / i; if (!isFinite(q)) break; } return Math.round(q); }
  function big(x) { x = num(x); if (!Number.isSafeInteger(x)) throw err('عملیات بیتی فقط روی عدد صحیح', 'Bit operations need integers'); return BigInt(x); }
  function shift(a, n) { n = num(n); if (n < 0 || n > 64 || n % 1) throw err('مقدار شیفت باید ۰ تا ۶۴ باشد', 'Shift must be 0..64'); return BigInt(n); }
  var bit = {
    and: function (a, b) { return Number(big(a) & big(b)); }, or: function (a, b) { return Number(big(a) | big(b)); },
    xor: function (a, b) { return Number(big(a) ^ big(b)); }, not: function (a) { return Number(~big(a)); },
    shl: function (a, n) { return Number(big(a) << shift(a, n)); }, shr: function (a, n) { return Number(big(a) >> shift(a, n)); }
  };
  function map(f) { return function (x) { return isM(x) ? x.map(function (r) { return r.map(function (v) { return f(v); }); }) : f(x); }; }
  var F = {
    sin: sin, cos: cos, tan: function (x) { var c = cos(x); return c === 0 ? NaN : sin(x) / c; },
    asin: function (x) { return Math.asin(num(x)) / unit(); }, acos: function (x) { return Math.acos(num(x)) / unit(); }, atan: function (x) { return Math.atan(num(x)) / unit(); },
    sinh: function (x) { return Math.sinh(num(x)); }, cosh: function (x) { return Math.cosh(num(x)); }, tanh: function (x) { return Math.tanh(num(x)); },
    ln: cln, log: function (x) { return isC(x) || x < 0 ? div(cln(x), Math.LN10) : Math.log10(x); }, log2: function (x) { return Math.log2(num(x)); },
    exp: function (x) { return isC(x) ? cexp(x) : Math.exp(num(x)); }, sqrt: sqrt, cbrt: function (x) { return Math.cbrt(num(x)); }, abs: cabs,
    arg: function (z) { return carg(z) / unit(); }, conj: function (z) { z = toC(z); return C(z.re, -z.im); }, re: function (z) { return toC(z).re; }, im: function (z) { return toC(z).im; },
    round: function (x, d) { var k = Math.pow(10, d || 0); return Math.round(num(x) * k) / k; }, floor: function (x) { return Math.floor(num(x)); }, ceil: function (x) { return Math.ceil(num(x)); },
    min: function () { return Math.min.apply(null, flat([].slice.call(arguments))); }, max: function () { return Math.max.apply(null, flat([].slice.call(arguments))); },
    pow: pow, mod: function (a, b) { return num(a) % num(b); }, fact: fact, gcd: gcd, lcm: function (a, b) { var g = gcd(a, b); return g ? Math.abs(a / g * b) : 0; },
    nCr: nCr, nPr: function (n, r) { if (r < 0 || r > n || n % 1 || r % 1) throw err('ورودی nPr نامعتبر', 'Invalid nPr input'); var q = 1; for (var i = 0; i < r; i++) q *= n - i; return q; },
    sum: function () { return flat([].slice.call(arguments)).reduce(function (s, x) { return s + x; }, 0); },
    mean: function () { return mean(flat([].slice.call(arguments))); }, median: function () { return median(flat([].slice.call(arguments))); },
    var: function () { return variance(flat([].slice.call(arguments)), 1); }, std: function () { return Math.sqrt(variance(flat([].slice.call(arguments)), 1)); },
    stdp: function () { return Math.sqrt(variance(flat([].slice.call(arguments)), 0)); },
    det: det, inv: inv, identity: identity, transpose: function (m) { if (!isM(m)) return m; return m[0].map(function (_, j) { return m.map(function (r) { return r[j]; }); }); },
    and: bit.and, or: bit.or, xor: bit.xor, not: bit.not, shl: bit.shl, shr: bit.shr,
    hex: function (n) { return '0x' + big(Math.trunc(n)).toString(16).toUpperCase(); }, bin: function (n) { return '0b' + big(Math.trunc(n)).toString(2); }, oct: function (n) { return '0o' + big(Math.trunc(n)).toString(8); }
  };
  F.sin = map(F.sin); F.cos = map(F.cos);

  /* ---- parser: source -> function(locals) ---- */
  function normalize(s) {
    return String(s).replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 1776; }).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; })
      .replace(/٫/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, ' pi ').replace(/\*\*/g, '^');
  }
  function lex(s) {
    var re = /\s*(?:((?:0[xX][0-9a-fA-F]+)|(?:0[bB][01]+)|(?:0[oO][0-7]+)|(?:(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?))|([A-Za-z_]\w*)|(<<|>>|[-+*\/^%!(),;\[\]&|~√]))/y, t = [], m;
    s = s.replace(/\s+$/, '');
    while (re.lastIndex < s.length) {
      var at = re.lastIndex; m = re.exec(s);
      if (!m) throw err('نماد نامعتبر: ' + s.slice(at).trim()[0], 'Invalid symbol: ' + s.slice(at).trim()[0]);
      t.push(m[1] !== undefined ? { n: Number(m[1]) } : m[2] !== undefined ? { id: m[2] } : { op: m[3] });
    }
    return t;
  }
  var WORD = { and: 1, or: 1, xor: 1, shl: 1, shr: 1, mod: 1 };
  var LAZY = { diff: 1, integ: 1 };
  function compile(src) {
    var t = lex(normalize(src)), p = 0, depth = 0;
    function op(o) { return t[p] && t[p].op === o; }
    function word(w) { return t[p] && t[p].id === w; }
    function eat(o) { if (op(o)) { p++; return true; } return false; }
    function bin(f, a, b) { return function (l) { return f(a(l), b(l)); }; }
    function close(o) { if (eat(o)) return; if (p < t.length) throw err('پرانتز بسته نشده', 'Missing bracket'); }
    function starts(k) { var x = t[k]; return !!x && (x.n !== undefined || (x.id !== undefined && WORD[x.id] !== 1) || x.op === '(' || x.op === '√' || x.op === '['); }
    function or() { var v = xor(); while (op('|') || word('or')) { p++; v = bin(bit.or, v, xor()); } return v; }
    function xor() { var v = and(); while (word('xor')) { p++; v = bin(bit.xor, v, and()); } return v; }
    function and() { var v = sh(); while (op('&') || word('and')) { p++; v = bin(bit.and, v, sh()); } return v; }
    function sh() { var v = sum(); for (;;) { if (op('<<') || word('shl')) { p++; v = bin(bit.shl, v, sum()); } else if (op('>>') || word('shr')) { p++; v = bin(bit.shr, v, sum()); } else return v; } }
    function sum() {
      var v = term();
      while (op('+') || op('-')) {
        var minus = t[p++].op === '-', start = p, r = term();
        /* like pocket calculators: 200+10% means 200 plus 10 percent of 200 */
        var pct = t[p - 1].op === '%' && r.pct;
        v = pct ? (function (a, b, s) { return function (l) { var x = a(l); return add(x, mul(x, s ? neg(b(l)) : b(l))); }; })(v, r, minus) : bin(minus ? sub : add, v, r);
      }
      return v;
    }
    function term() {
      var v = unary();
      for (;;) {
        if (eat('*')) v = bin(mul, v, unary());
        else if (eat('/')) v = bin(div, v, unary());
        else if (op('%') || word('mod')) { p++; v = bin(F.mod, v, unary()); }
        else if (starts(p)) v = bin(mul, v, power());
        else return v;
      }
    }
    function unary() {
      if (++depth > 200) throw err('عبارت بیش از حد تودرتو است', 'Expression too deep');
      var v;
      if (eat('-')) { var a = unary(); v = function (l) { return neg(a(l)); }; }
      else if (eat('~')) { var b = unary(); v = function (l) { return bit.not(b(l)); }; }
      else if (eat('+')) v = unary();
      else v = power();
      depth--; return v;
    }
    function power() { var b = post(); if (eat('^')) return bin(pow, b, unary()); return b; }
    function post() {
      var v = prim();
      for (;;) {
        if (eat('!')) { v = (function (a) { return function (l) { return fact(a(l)); }; })(v); }
        else if (op('%') && !starts(p + 1)) {
          p++; v = (function (a) { var f = function (l) { return div(a(l), 100); }; f.pct = true; return f; })(v);
        }
        else return v;
      }
    }
    function list(end) { var a = []; if (!op(end)) do a.push(or()); while (eat(',')); close(end); return a; }
    function prim() {
      var x = t[p];
      if (!x) throw err('عبارت ناقص است', 'Incomplete expression');
      if (x.n !== undefined) { p++; var n = x.n; return function () { return n; }; }
      if (eat('(')) { var v = or(); close(')'); return v; }
      if (eat('√')) { var q = post(); return function (l) { return sqrt(q(l)); }; }
      if (eat('[')) {
        var rows = [[]];
        do { if (eat(';')) rows.push([]); else eat(','); rows[rows.length - 1].push(or()); } while (op(',') || op(';'));
        close(']');
        return function (l) {
          var m = rows.map(function (r) { return r.map(function (c) { return c(l); }); });
          if (m.some(function (r) { return r.length !== m[0].length; })) throw err('طول ردیف‌های ماتریس برابر نیست', 'Matrix rows differ in length');
          return m;
        };
      }
      if (x.id === undefined) throw err('نماد نامعتبر: ' + x.op, 'Invalid symbol: ' + x.op);
      p++; var id = x.id;
      var isFn = id in env.funcs || (Object.prototype.hasOwnProperty.call(F, id)) || LAZY[id] === 1;
      if (isFn && eat('(')) {
        var args = list(')');
        return function (l) {
          if (LAZY[id] === 1) return calculus(id, args, l);
          if (env.funcs[id]) return call(id, args.map(function (a) { return a(l); }));
          return F[id].apply(null, args.map(function (a) { return a(l); }));
        };
      }
      return function (l) {
        if (l && id in l) return l[id];
        if (id === 'ans') return env.ans;
        if (id === 'M') return env.M;
        if (id in env.vars) return env.vars[id];
        if (Object.prototype.hasOwnProperty.call(G, id)) return G[id];
        throw err('ناشناخته: ' + id, 'Unknown: ' + id);
      };
    }
    var root = or();
    if (p < t.length) throw err('نحو نامعتبر', 'Syntax error');
    return root;
  }
  var level = 0;
  function call(name, vals) {
    var f = env.funcs[name];
    if (vals.length !== f.params.length) throw err('تعداد ورودی تابع ' + name + ' درست نیست', 'Wrong argument count for ' + name);
    var l = Object.create(null); f.params.forEach(function (k, i) { l[k] = vals[i]; });
    if (++level > 100) { level = 0; throw err('تابع خودش را بی‌پایان صدا می‌زند', 'Endless recursion'); }
    try { return f.body(l); } finally { if (level) level--; }
  }
  /* diff(f(x), at) and integ(f(x), from, to), numeric, variable x */
  function calculus(kind, args, l) {
    if (args.length !== (kind === 'diff' ? 2 : 3)) throw err('شکل درست: diff(f,x0) یا integ(f,a,b)', 'Use diff(f,x0) or integ(f,a,b)');
    function f(x) { var s = Object.assign(Object.create(null), l); s.x = x; return num(args[0](s)); }
    var a = num(args[1](l));
    if (kind === 'diff') { var h = 1e-4 * Math.max(1, Math.abs(a)); return +((-f(a + 2 * h) + 8 * f(a + h) - 8 * f(a - h) + f(a - 2 * h)) / (12 * h)).toPrecision(10); }
    var b = num(args[2](l)), N = 2000, w = (b - a) / N, s = f(a) + f(b);
    for (var i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * f(a + i * w);
    return +(s * w / 3).toPrecision(10);
  }

  var RESERVED = { pi: 1, e: 1, i: 1, ans: 1, M: 1, diff: 1, integ: 1, and: 1, or: 1, xor: 1, mod: 1, shl: 1, shr: 1 };
  function checkName(n) { if (RESERVED[n] || Object.prototype.hasOwnProperty.call(F, n)) throw err('نام «' + n + '» رزرو شده است', '"' + n + '" is reserved'); }
  /* evaluate a line; also handles "a=5" and "f(x)=x^2+1" */
  function run(src) {
    var s = normalize(src), m = /^\s*([A-Za-z_]\w*)\s*(?:\(\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)?\s*\))?\s*=(?!=)([\s\S]+)$/.exec(s);
    if (m) {
      var name = m[1]; checkName(name);
      if (m[2] !== undefined) {
        var params = m[2].split(',').map(function (x) { return x.trim(); });
        var old = env.funcs[name]; env.funcs[name] = { params: params, src: m[3], body: null };
        try { env.funcs[name].body = compile(m[3]); } catch (e) { if (old) env.funcs[name] = old; else delete env.funcs[name]; throw e; }
        delete env.vars[name];
        return { def: name + '(' + params.join(',') + ') = ' + m[3].trim() };
      }
      var v = compile(m[3])(); env.vars[name] = v; delete env.funcs[name];
      return { def: name, value: v };
    }
    return { value: compile(src)() };
  }
  function dump() { return { vars: Object.assign({}, env.vars), funcs: Object.keys(env.funcs).map(function (k) { return { name: k, params: env.funcs[k].params, src: env.funcs[k].src }; }), angle: env.angle, ans: env.ans, M: env.M }; }
  function load(d) {
    if (!d) return;
    Object.keys(env.vars).forEach(function (k) { delete env.vars[k]; }); Object.keys(env.funcs).forEach(function (k) { delete env.funcs[k]; });
    Object.assign(env.vars, d.vars); env.angle = d.angle || env.angle; env.ans = d.ans || 0; env.M = d.M || 0;
    (d.funcs || []).forEach(function (f) { env.funcs[f.name] = { params: f.params, src: f.src, body: null }; });
    (d.funcs || []).forEach(function (f) { try { env.funcs[f.name].body = compile(f.src); } catch (e) { delete env.funcs[f.name]; } });
  }

  /* ---- formatting ---- */
  function fmt(v, o) {
    o = o || {};
    if (typeof v === 'number') return fmtN(v, o);
    if (isC(v)) { var im = Math.abs(v.im), s = (im === 1 ? '' : fmtN(im, o)) + 'i'; return (v.re ? fmtN(v.re, o) + (v.im < 0 ? ' - ' : ' + ') : v.im < 0 ? '-' : '') + s; }
    if (isM(v)) return '[' + v.map(function (r) { return isM(r) ? r.map(function (x) { return fmt(x, o); }).join(', ') : fmt(r, o); }).join(v.some(isM) ? '; ' : ', ') + ']';
    if (v && typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return String(v); } }
    return String(v);
  }
  function fraction(x) {
    var h0 = 0, h1 = 1, k0 = 1, k1 = 0, r = Math.abs(x);
    for (var i = 0; i < 40; i++) {
      var a = Math.floor(r), h = a * h1 + h0, k = a * k1 + k0;
      if (k > 100000) break;
      h0 = h1; h1 = h; k0 = k1; k1 = k;
      if (Math.abs(h / k - Math.abs(x)) <= 1e-11 * Math.max(1, Math.abs(x))) return (x < 0 ? '-' : '') + h + (k === 1 ? '' : '/' + k);
      r = 1 / (r - a);
    }
    return null;
  }
  function fmtN(x, o) {
    if (!isFinite(x)) return String(x);
    if (o.mode === 'frac') { var q = fraction(x); if (q !== null) return q; }
    if (o.mode === 'eng' && x !== 0) {
      var k = Math.floor(Math.log10(Math.abs(x)) / 3), m = +(x / Math.pow(1000, k)).toPrecision(10);
      if (Math.abs(m) >= 1000) { m /= 1000; k++; }
      var pre = { '-4': 'p', '-3': 'n', '-2': 'µ', '-1': 'm', 0: '', 1: 'k', 2: 'M', 3: 'G', 4: 'T' }[k];
      if (o.dec >= 0 && o.dec !== '' && o.dec != null) m = m.toFixed(o.dec);
      return pre !== undefined ? m + (pre ? ' ' + pre : '') : m + 'e' + 3 * k;
    }
    var s = parseFloat(x.toPrecision(12)), a = Math.abs(s);
    if (a >= 1e15 || (a < 1e-7 && a > 0)) return s.toExponential(o.dec >= 0 && o.dec != null ? o.dec : 8).replace(/\.?0+e/, 'e');
    return o.dec != null && o.dec >= 0 ? s.toFixed(o.dec) : String(s);
  }

  return { env: env, F: F, G: G, compile: compile, run: run, dump: dump, load: load, fmt: fmt, polyroots: polyroots, linsolve: linsolve, clean: clean, isC: isC, isM: isM, normalize: normalize };
}
if (typeof module !== 'undefined') module.exports = makeEngine;
