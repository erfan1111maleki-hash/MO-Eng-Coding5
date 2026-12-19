/* script editor; code runs in a Worker so that an endless loop can be stopped */
var EXAMPLES = [
  ['معادله درجه دوم', 'Quadratic', '// x² - 5x + 6 = 0\nlet a = 1, b = -5, c = 6;\nlet d = b*b - 4*a*c;\nprint("x1 =", (-b + sqrt(d)) / (2*a));\nprint("x2 =", (-b - sqrt(d)) / (2*a));'],
  ['فیبوناچی', 'Fibonacci', 'let a=0, b=1, r=[];\nfor (let i=0; i<15; i++) { r.push(a); [a,b]=[b,a+b]; }\nprint(r.join(", "));'],
  ['اعداد اول', 'Primes', 'let p=[];\nfor (let n=2; p.length<15; n++) {\n  let ok=true;\n  for (let d=2; d*d<=n; d++) if (n%d===0) { ok=false; break }\n  if (ok) p.push(n);\n}\nprint(p.join(", "));'],
  ['رسم نمودار', 'Plot', '// تابع جاوااسکریپتی را رسم کن\nplot(x => Math.exp(-x*x/8) * Math.cos(3*x));']];
var scripts = store.get('scripts', null) || [{ name: 'script1', code: EXAMPLES[0][2] }], si = Math.min(store.get('si', 0), scripts.length - 1), worker = null, timer = 0;
var code = $('code');
function highlight() {
  var src = code.value, hl = $('hl'); hl.textContent = '';
  var re = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|\b(let|const|var|function|return|if|else|for|while|do|break|continue|new|true|false|null|undefined|of|in)\b|\b(\d+(?:\.\d+)?)\b/g, m, last = 0;
  while ((m = re.exec(src))) {
    hl.append(src.slice(last, m.index), el('span', m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n', m[0])); last = re.lastIndex;
  }
  hl.append(src.slice(last) + '\n ');
  $('ln').textContent = src.split('\n').map(function (_, i) { return i + 1; }).join('\n') + '\n ';
  sync();
}
function sync() { $('hl').scrollTop = $('ln').scrollTop = code.scrollTop; $('hl').scrollLeft = code.scrollLeft; }
function persist() { store.set('scripts', scripts); store.set('si', si); }
function loadScript() {
  options($('scripts'), scripts.map(function (s) { return s.name; })); $('scripts').selectedIndex = si;
  $('sname').value = scripts[si].name; code.value = scripts[si].code; highlight(); persist();
}
function addScript(name, text) { scripts.push({ name: name, code: text }); si = scripts.length - 1; loadScript(); }
code.addEventListener('input', function () { scripts[si].code = code.value; highlight(); persist(); });
code.addEventListener('scroll', sync);
$('scripts').onchange = function () { si = this.selectedIndex; loadScript(); };
$('sname').onchange = function () { scripts[si].name = this.value.trim() || 'script'; loadScript(); };
$('snew').onclick = function () { addScript('script' + (scripts.length + 1), ''); };
$('sdel').onclick = function () {
  if (!confirm(L('این اسکریپت حذف شود؟', 'Delete this script?'))) return;
  scripts.splice(si, 1); if (!scripts.length) scripts.push({ name: 'script1', code: '' }); si = Math.max(0, si - 1); loadScript();
};
$('sopen').onclick = function () { $('sfile').click(); };
$('sfile').onchange = function () { var f = this.files[0]; if (f) f.text().then(function (t) { addScript(f.name, t.replace(/\r/g, '')); }); this.value = ''; };
$('ssave').onclick = function () { var n = scripts[si].name; download(/\.(js|txt)$/.test(n) ? n : n + '.js', code.value); };

function workerMain() {
  onmessage = function (ev) {
    var E = makeEngine(), d = ev.data, out = [], plots = [], exprs = null;
    E.load(d.env);
    var sc = Object.assign({}, E.F, E.env.vars, { pi: Math.PI, e: Math.E, ans: E.env.ans, M: E.env.M });
    Object.keys(E.env.funcs).forEach(function (k) { sc[k] = function () { var a = [].slice.call(arguments), l = {}; E.env.funcs[k].params.forEach(function (p, i) { l[p] = a[i]; }); return E.env.funcs[k].body(l); }; });
    function f(v) { return E.fmt(v, d.opts); }
    sc.print = function () { if (out.length < 2000) out.push([].map.call(arguments, f).join(' ')); };
    sc.console = { log: sc.print };
    sc.calc = function (s) { return E.run(s).value; };
    sc.plot = function () {
      var a = [].slice.call(arguments);
      if (typeof a[0] === 'string') { exprs = a.slice(0, 2); return; }
      a.forEach(function (fn) { var pts = []; for (var i = 0; i <= 1000; i++) { var x = -10 + i / 50; pts.push([x, Number(fn(x))]); } plots.push(pts); });
    };
    var names = Object.keys(sc).filter(function (n) { return !/^(var|new|if|do|in|for)$/.test(n); }), args = names.map(function (n) { return sc[n]; }), fn;
    try {
      try { fn = Function.apply(null, names.concat('return (' + d.src + '\n)')); } catch (e) { fn = Function.apply(null, names.concat('return (function () {\n' + d.src + '\n})()')); }
      var res = fn.apply(null, args);
      if (res !== undefined && typeof res !== 'function') out.push('⟵ ' + f(res));
    } catch (err) { out.push('⚠ ' + (d.en && err.en ? err.en : err.message)); }
    postMessage({ out: out.join('\n'), plots: plots, exprs: exprs });
  };
}
var workerUrl = URL.createObjectURL(new Blob([makeEngine.toString() + '\n(' + workerMain.toString() + ')()'], { type: 'text/javascript' }));
function stop(msg) { if (worker) { worker.terminate(); worker = null; clearTimeout(timer); if (msg) $('out').textContent = msg; } }
function runCode() {
  stop(); $('out').textContent = '…';
  worker = new Worker(workerUrl);
  worker.onmessage = function (ev) {
    var r = ev.data; stop();
    $('out').textContent = r.out || L('(بدون خروجی)', '(no output)');
    if (r.exprs || r.plots.length) {
      $('f1').value = r.exprs ? r.exprs[0] : ''; $('f2').value = r.exprs && r.exprs[1] || '';
      series = r.plots; marks = []; tab(2);
    }
  };
  worker.onerror = function (e) { stop('⚠ ' + e.message); };
  worker.postMessage({ src: code.value, env: E.dump(), opts: { mode: S.mode, dec: S.dec < 0 ? null : S.dec }, en: S.lang === 'en' });
  timer = setTimeout(function () { stop(L('⚠ اجرا بیش از ۵ ثانیه طول کشید و متوقف شد', '⚠ Stopped after 5 seconds')); }, 5000);
}
$('run').onclick = runCode;
$('stop').onclick = function () { stop(L('متوقف شد', 'Stopped')); };
$('clr').onclick = function () { $('out').textContent = ''; };
$('mode2').onclick = function () { setMode(ANG[(ANG.indexOf(E.env.angle) + 1) % 3]); };
code.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runCode(); }
  else if (e.key === 'Tab') { e.preventDefault(); code.setRangeText('  ', code.selectionStart, code.selectionEnd, 'end'); code.dispatchEvent(new Event('input')); }
});
onLang.push(function () { $('ex').textContent = ''; EXAMPLES.forEach(function (x) { chip($('ex'), L(x[0], x[1]), function () { addScript(L(x[0], x[1]), x[2]); runCode(); }); }); });
loadScript();
