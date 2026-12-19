/* the user's own music files, key sounds, settings screen, start-up */
var ac = null, player = new Audio(), myMusic = [], db = null;
player.loop = true;
function ctx() {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(midi, at, dur, gain, wave, out) {
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = wave; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + Math.min(1.5, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g); g.connect(out); o.start(at); o.stop(at + dur);
}
function current() { return myMusic.find(function (m) { return 'u' + m.id === S.track; }) || myMusic[0]; }
function playMusic() {
  var m = current();
  player.pause(); $('mbtn').classList.toggle('on', S.music && !!m); $('delm').classList.toggle('hide', !m);
  if (!S.music || !m) return;
  if (S.track !== 'u' + m.id) { S.track = 'u' + m.id; save(); fillTracks(); }
  URL.revokeObjectURL(player.src); player.src = URL.createObjectURL(m.blob); player.volume = S.vol / 100; player.play().catch(function () { });
}
window.click_ = function () { if (!S.snd) return; ctx(); var g = ac.createGain(); g.connect(ac.destination); tone(96, ac.currentTime, .05, .08, 'sine', g); };
function fillTracks() {
  var s = $('o-track'); s.textContent = '';
  if (!myMusic.length) { var none = el('option', '', L('هنوز موزیکی اضافه نکرده‌اید', 'No music added yet')); none.value = ''; s.appendChild(none); }
  myMusic.forEach(function (m) { var o = el('option', '', '♫ ' + m.name); o.value = 'u' + m.id; s.appendChild(o); });
  var m = current(); s.value = m ? 'u' + m.id : '';
}
function tx(mode) { return db.transaction('music', mode).objectStore('music'); }
function loadMine(done) {
  try {
    var open = indexedDB.open('mo-music', 1);
    open.onupgradeneeded = function () { open.result.createObjectStore('music', { keyPath: 'id', autoIncrement: true }); };
    open.onsuccess = function () { db = open.result; var q = tx('readonly').getAll(); q.onsuccess = function () { myMusic = q.result; done(); }; };
    open.onerror = done;
  } catch (e) { done(); }
}
$('addm').onclick = function () { $('mfile').click(); };
$('mfile').onchange = function () {
  var files = Array.from(this.files); this.value = ''; if (!db || !files.length) return;
  files.forEach(function (f) {
    var item = { name: f.name, blob: f }, q = tx('readwrite').add(item);
    q.onsuccess = function () { item.id = q.result; myMusic.push(item); S.track = 'u' + item.id; S.music = true; $('o-mus').checked = true; save(); fillTracks(); playMusic(); };
    q.onerror = function () { toast(L('ذخیره‌ی فایل ممکن نشد', 'Could not save the file')); };
  });
};
$('delm').onclick = function () {
  var m = current(); if (!m || !db) return; var id = m.id;
  tx('readwrite').delete(id); myMusic = myMusic.filter(function (m) { return m.id !== id; }); S.track = ''; save(); fillTracks(); playMusic();
};
function toggleMusic() { S.music = !S.music; $('o-mus').checked = S.music; save(); playMusic(); }
$('mbtn').onclick = function () { if (myMusic.length) return toggleMusic(); tab(5); toast(L('اول موزیک خودتان را اضافه کنید', 'Add your own music first')); };

/* ---- settings screen ---- */
var COLORS = [['#38bdf8', '#2563eb'], ['#34d399', '#059669'], ['#c084fc', '#7c3aed'], ['#fb7185', '#e11d48'], ['#fbbf24', '#ea580c']];
function applyLook() {
  var r = document.documentElement; r.dataset.theme = S.theme;
  r.style.setProperty('--a1', COLORS[S.color][0]); r.style.setProperty('--a2', COLORS[S.color][1]);
  r.style.setProperty('--fs', S.font / 100);
  $('o-color').querySelectorAll('.sw').forEach(function (b, i) { b.classList.toggle('on', i === S.color); });
  $('bg').classList.toggle('hide', !S.bg); $('bg').style.opacity = S.bgop / 100; document.body.classList.toggle('hasbg', S.bg);
  moveInd(); draw();
}
COLORS.forEach(function (c, i) { var b = el('button', 'sw'); b.style.background = 'linear-gradient(135deg,' + c[0] + ',' + c[1] + ')'; b.onclick = function () { S.color = i; save(); applyLook(); }; $('o-color').appendChild(b); });
function fillDec() { var s = $('o-dec'); s.textContent = ''; for (var i = -1; i <= 10; i++) { var o = el('option', '', i < 0 ? L('خودکار', 'Auto') : i); o.value = i; s.appendChild(o); } s.value = S.dec; }
function bind(id, key, after) {
  var e = $(id), check = e.type === 'checkbox';
  if (check) e.checked = S[key]; else e.value = S[key];
  e.addEventListener(e.type === 'range' ? 'input' : 'change', function () { S[key] = check ? e.checked : typeof S[key] === 'number' ? +e.value : e.value; save(); if (after) after(); });
}
onLang.push(fillDec, fillTracks);
bind('o-lang', 'lang', function () { applyLang(); live(); });
bind('o-font', 'font', applyLook);
bind('o-bg', 'bg', applyLook); bind('o-bgop', 'bgop', applyLook);
bind('o-angle', 'angle', function () { setMode(S.angle); });
fillDec(); bind('o-dec', 'dec', function () { live(); drawVars(); conv(); });
bind('o-vib', 'vib'); bind('o-snd', 'snd'); bind('o-mus', 'music', playMusic);
$('o-track').onchange = function () { S.track = this.value; save(); playMusic(); };
$('o-vol').value = S.vol;
$('o-vol').oninput = function () { S.vol = +this.value; save(); player.volume = S.vol / 100; };
$('theme').onclick = function () { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); applyLook(); };
$('gear').onclick = function () { tab(5); };
$('mini').onclick = function () { var on = !document.body.classList.contains('mini'); tab(1); document.body.classList.toggle('mini', on); if (window.mo) window.mo.mini(on); };

/* ---- start ---- */
applyLook(); applyLang(); setMode(S.angle); ex.focus();
loadMine(function () { fillTracks(); playMusic(); });
document.addEventListener('pointerdown', function () { if (!S.music) return; if (ac && ac.state === 'suspended') ac.resume(); if (myMusic.length && player.paused) player.play().catch(function () { }); });
setTimeout(function () { var s = $('splash'); s.style.opacity = 0; setTimeout(function () { s.remove(); }, 650); }, 1100);
