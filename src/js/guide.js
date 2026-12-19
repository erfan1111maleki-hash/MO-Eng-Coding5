/* voice guide: narrates the current section and demonstrates it on screen, then puts everything back */
var GD = { run: 0, snap: null, spot: null, utter: null };
var TTS = window.speechSynthesis || null;
var FEM = /zira|hazel|susan|jenny|aria|samantha|victoria|karen|moira|tessa|fiona|female|sara|catherine|heera|linda|eva|natasha|libby|sonia|emma|ava|michelle|jane|elsa|katja|hedda|zhiyu|ting|helena|paulina|maria|google uk english female|shiri|zariyah|salma|fatima|dilara|farah/i;
var MAL = /david|mark|george|guy|ryan|james|richard|alex|daniel|fred|male|farid|dariush|hamed|ravi|thomas|oliver|christopher|eric|brian|jorge|stefan|naayf|hemant|microsoft (?:ali|hamed)/i;
function gender(v) { var n = v.name; if (/female/i.test(n)) return 'f'; if (MAL.test(n) && !/female/i.test(n)) return 'm'; if (FEM.test(n)) return 'f'; return ''; }
function glang() { return S.gLang === 'auto' ? S.lang : S.gLang; }
function GL(fa, en) { return glang() === 'en' ? en : fa; }
function allVoices() { return TTS ? TTS.getVoices() : []; }
function pickVoice(lang) {
  var list = allVoices().filter(function (v) { return v.localService === true && v.lang.toLowerCase().replace('_', '-').indexOf(lang) === 0; });
  if (!list.length) return null;
  var chosen = list.find(function (v) { return v.name === S.gVoice; });
  if (chosen) return { v: chosen, pitch: 1 };
  var g = list.filter(function (v) { return gender(v) === S.gGen; });
  /* Never fake a female/male voice by pitch-shifting the other gender. */
  if (g.length) return { v: g[0], pitch: 1 };
  return null;
}

/* ---- what to say, and what to show ---- */
function $q(s) { return document.querySelector(s); }
function clickId(i) { $(i).click(); }
function setIn(i, v) { $(i).value = v; }
function expr(t) { return function () { ex.value = t; live(); }; }
var GUIDES = {
  1: [
    [".card", "ماشین‌حساب. عبارت را بالا بنویسید و نتیجه همان لحظه پایین می‌آید. مثلاً سینوس سی به‌علاوه‌ی دو به توان سه می‌شود هشت و نیم.", "Calculator. Type an expression on top and the result appears instantly. For example sine of thirty plus two cubed gives eight and a half.", expr("sin(30)+2^3")],
    ["#tabs", "بالا پنج بخش داریم: محاسبه، نمودار، ابزار، کدنویسی و تنظیمات.", "At the top there are five sections: Calc, Graph, Tools, Code and Settings.", null],
    [".hb", "دکمه‌های بالا: ماشین‌حساب کوچک که همیشه روی پنجره‌های دیگر می‌ماند، تم تیره و روشن، موزیک، تنظیمات و همین راهنمای صوتی.", "The top buttons: the mini calculator that stays above other windows, dark and light theme, music, settings, and this voice guide.", null],
    ["#grid button:nth-child(-n+4)", "دکمه‌ی دی‌ای‌جی واحد زاویه را بین درجه، رادیان و گراد عوض می‌کند. بعدش سینوس، کسینوس و تانژانت.", "The DEG key switches the angle unit between degrees, radians and grads. Next come sine, cosine and tangent.", expr("cos(60)")],
    ["#grid button:nth-child(n+6):nth-child(-n+8)", "معکوس‌های مثلثاتی: آرک‌سینوس، آرک‌کسینوس و آرک‌تانژانت.", "The inverse trigonometric functions: arcsine, arccosine and arctangent.", expr("asin(0.5)")],
    ["#grid button:nth-child(9),#grid button:nth-child(10)", "ln لگاریتم طبیعی و log لگاریتم در مبنای ده است.", "ln is the natural logarithm and log is base ten.", expr("log(1000)")],
    ["#grid button:nth-child(n+11):nth-child(-n+15)", "جذر، مربع، توان دلخواه، عدد پی و عدد نپر.", "Square root, square, any power, pi and Euler's number.", expr("sqrt(144)+5^2")],
    ["#grid button:nth-child(n+16):nth-child(-n+19)", "پرانتزها، فاکتوریل و درصد. درصد مثل ماشین‌حساب‌های معمولی است: دویست به‌علاوه‌ی ده درصد می‌شود دویست و بیست.", "Brackets, factorial and percent. Percent works like a pocket calculator: two hundred plus ten percent is two hundred twenty.", expr("200+10%")],
    ["#grid button:nth-child(30),#grid button:nth-child(35),#grid button:nth-child(38),#grid button:nth-child(39)", "اِنس نتیجه‌ی قبلی است، اِن‌سی‌آر ترکیب، ضرب در ده به توان، و ویرگول برای جدا کردن ورودی‌های تابع. عددها، چهار عمل اصلی و مساوی هم که معلوم‌اند.", "Ans is the previous result, nCr is combinations, times ten to the power enters exponents, and the comma separates function inputs. Digits, the four operations and equals are as usual.", expr("nCr(5,2)")],
    [".del", "سی همه‌ی نوشته را پاک می‌کند و پاک‌کن یک نویسه؛ اگر نگه دارید پشت سر هم پاک می‌کند. دکمه‌ی ای‌سی هم همه را پاک می‌کند.", "C clears everything and the backspace deletes one character; hold it to keep deleting. AC also clears everything.", null],
    ["#mem", "حافظه: ام‌پلاس و ام‌منها نتیجه را اضافه یا کم می‌کنند، ام‌آر آن را می‌نویسد و ام‌سی پاک می‌کند. دکمه‌ی کپی نتیجه را کپی می‌کند و دکمه‌ی نمایش، شکل عدد را بین عادی، کسری و مهندسی عوض می‌کند.", "Memory: M plus and M minus add or subtract the result, MR inserts it and MC clears it. Copy copies the result, and the format button switches between normal, fraction and engineering display.", null],
    ["#grid2", "دکمه‌های بیشتر: حرف‌ها، علامت تعریف، براکت و نقطه‌ویرگول برای ماتریس، قدر مطلق، مشتق، انتگرال، و عملیات بیتی مثل and و or و xor و شیفت. اینجا دترمینان یک ماتریس را می‌بینید.", "More keys: letters, the define sign, brackets and semicolons for matrices, absolute value, derivative, integral, and bit operations like and, or, xor and shift. Here you see a matrix determinant.", function () { $("grid2").classList.remove("hide"); ex.value = "det([1,2;3,4])"; live(); }],
    ["#expr", "اعداد مختلط هم کار می‌کنند. با مساوی هم می‌شود متغیر یا تابع ساخت، مثل a مساوی پنج یا f از x مساوی x به توان دو به‌علاوه‌ی یک. بعد از اینتر ذخیره می‌شوند و در نمودار و کدنویسی هم قابل استفاده‌اند.", "Complex numbers work too. With an equals sign you can define variables or functions, like a equals five or f of x equals x squared plus one. After Enter they are saved and usable in the graph and code sections.", expr("(1+2i)*(3-i)")],
    ["#consts", "ثابت‌های فیزیکی پرکاربرد مثل سرعت نور و ثابت گرانش، با یک لمس وارد می‌شوند.", "Common physical constants, like the speed of light and gravity, are inserted with one tap.", null],
    [".histcard", "تاریخچه: هر محاسبه‌ای که با اینتر یا مساوی انجام دهید اینجا ذخیره می‌شود. هر مورد را جدا حذف کنید، همه را پاک کنید، یا به‌صورت متن یا پی‌دی‌اف ذخیره کنید. تمام شد.", "History: every calculation you confirm is saved here. Delete single items, clear all, or export as text or PDF. That is the calculator.", null]],
  2: [
    ["#f1", "نمودار. دو تابع بر حسب x بنویسید؛ هر دو همزمان رسم می‌شوند. اینجا سینوس و x تقسیم بر سه را می‌بینید. زاویه‌ها در نمودار رادیان‌اند.", "Graph. Type two functions of x and both are drawn together. Here you see sine and x over three. Graph angles are in radians.", function () { setIn("f1", "sin(x)"); setIn("f2", "x/3"); V = { x: 0, y: 0, s: 50 }; draw(); }],
    ["#cv", "نمودار را بکشید تا جابه‌جا شود. با چرخ ماوس زوم کنید، و اگر ماوس را روی منحنی ببرید یا لمس کنید، مقدار نقطه بالا نوشته می‌شود.", "Drag the graph to pan. Zoom with the mouse wheel, and hover or tap a curve to read the point value at the top.", function () { zoom(1.6); }],
    ["#zi,#zo,#zr", "دکمه‌ی مثبت زوم، منفی دور می‌کند و خانه نمودار را به حالت اول برمی‌گرداند.", "Plus zooms in, minus zooms out, and home resets the view.", null],
    ["#gan", "تحلیل منحنی ریشه‌ها، بیشینه و کمینه و نقطه‌های تلاقی دو تابع را پیدا می‌کند و روی نمودار علامت می‌زند.", "Analyze finds roots, maximums, minimums and intersections of the two functions and marks them on the graph.", function () { clickId("gan"); }],
    ["#tmk", "جدول مقادیر: بازه و گام را بنویسید و دکمه‌ی جدول را بزنید.", "Value table: enter a range and step, then press table.", function () { setIn("ta", -3); setIn("tb", 3); setIn("ts", 1); clickId("tmk"); }],
    ["#gpng", "ذخیره‌ی پی‌ان‌جی، نمودار را به‌صورت عکس ذخیره می‌کند. از بخش آمار و کدنویسی هم می‌شود مستقیم روی این نمودار رسم کرد.", "Save PNG stores the graph as a picture. The statistics and code sections can also draw directly onto this graph.", null]],
  3: {
    conv: [
      ["#cat", "تبدیل واحد. دسته را انتخاب کنید: طول، جرم، زمان، سرعت، فشار، انرژی، توان، سطح، حجم، داده یا دما.", "Unit converter. Choose a category: length, mass, time, speed, pressure, energy, power, area, volume, data or temperature.", null],
      ["#ua,#uf,#ut", "عدد را بنویسید و واحد مبدأ و مقصد را انتخاب کنید. اینجا پنج کیلومتر به مایل تبدیل شده است.", "Type a number and pick the from and to units. Here five kilometers is converted to miles.", function () { cat.selectedIndex = 0; fill(); uf.selectedIndex = 1; ut.selectedIndex = 4; setIn("ua", 5); conv(); }],
      ["#sw", "این دکمه جای دو واحد را عوض می‌کند.", "This button swaps the two units.", null],
      ["#b10,#b16,#b2,#b8", "تبدیل مبنا: عدد را در یکی از چهار کادر بنویسید تا در مبنای ده، شانزده، دو و هشت دیده شود.", "Number bases: type a number in any box to see it in decimal, hexadecimal, binary and octal.", function () { setIn("b10", 255); $("b10").dispatchEvent(new Event("input")); }]],
    eq: [
      ["#deg", "حل معادله. اول درجه را از یک تا چهار انتخاب کنید.", "Equation solver. First pick the degree, from one to four.", null],
      ["#coef", "ضریب‌ها را بنویسید و حل را بزنید. معادله‌ی نمونه دو ریشه‌ی دو و سه دارد. ریشه‌های مختلط هم نشان داده می‌شوند.", "Enter the coefficients and press solve. The sample equation has roots two and three. Complex roots are shown too.", function () { clickId("psolve"); }],
      ["#nsys,#sys", "دستگاه معادلات خطی تا شش مجهول: تعداد مجهول را بدهید و ضریب‌ها و عدد سمت راست را بنویسید.", "Linear systems up to six unknowns: set the number of unknowns and fill coefficients and right-hand sides.", null],
      ["#ssolve", "حل دستگاه جواب هر مجهول را می‌نویسد.", "Solve system prints the value of each unknown.", function () { clickId("ssolve"); }]],
    mat: [
      ["#ma,#mb", "ماتریس‌ها را بنویسید، هر ردیف در یک خط و عددها با فاصله. دو ماتریس A و B داریم.", "Write the matrices, one row per line with numbers separated by spaces. There are two matrices, A and B.", null],
      ["#mops", "با دکمه‌ها جمع، تفریق، ضرب، دترمینان هر کدام، وارون و ترانهاده را حساب می‌کنید. اینجا ضرب A در B را می‌بینید.", "The buttons compute sum, difference, product, each determinant, inverse and transpose. Here you see A times B.", function () { $("mops").children[2].click(); }]],
    stat: [
      ["#sx", "آمار. داده‌های X را با فاصله بنویسید.", "Statistics. Type the X data separated by spaces.", null],
      ["#scalc", "محاسبه، جمع، میانگین، میانه، کمینه، بیشینه، واریانس و انحراف معیار را می‌دهد.", "Calculate gives sum, mean, median, minimum, maximum, variance and standard deviation.", function () { clickId("scalc"); }],
      ["#sy,#splot", "اگر داده‌های Y را هم بنویسید، خط رگرسیون و ضریب همبستگی هم حساب می‌شود و دکمه‌ی رسم، خط را روی نمودار می‌کشد.", "If you also enter Y data, the regression line and correlation are computed, and the plot button draws the line on the graph.", null]],
    form: [
      ["#fsel", "کتابخانه‌ی فرمول: قانون اهم، مقاومت سری و موازی، کد رنگی مقاومت، تقسیم ولتاژ، مدار آر سی و آر ال، تشدید، فشار، دبی لوله، رینولدز، انرژی، گاز ایده‌آل و تنش.", "Formula library: Ohm's law, series and parallel resistors, resistor color code, voltage divider, RC and RL circuits, resonance, pressure, pipe flow, Reynolds number, energy, ideal gas and stress.", function () { $("fsel").selectedIndex = 4; drawForm(); }],
      ["#fin", "مقدارها را بنویسید تا نتیجه همان لحظه حساب شود. اینجا ثابت زمانی و فرکانس قطع مدار آر سی را می‌بینید.", "Type the values and the result updates instantly. Here you see the time constant and cutoff frequency of an RC circuit.", null],
      ["#fout", "برای کد رنگی مقاومت، رنگ‌ها را انتخاب کنید تا مقدار مقاومت و تلرانس نوشته شود.", "For the resistor color code, choose the colors to get the resistance and tolerance.", function () { $("fsel").selectedIndex = 2; drawForm(); }]],
    const: [
      ["#cq", "جدول ثابت‌های فیزیکی. در کادر جستجو بنویسید؛ مثلاً light.", "The physical constants table. Search in the box; for example light.", function () { setIn("cq", "light"); drawConsts(); }],
      ["#clist", "روی هر ثابت بزنید تا مقدارش در ماشین‌حساب نوشته شود.", "Tap any constant to insert its value in the calculator.", null]]
  },
  4: [
    [".editor", "کدنویسی با جاوااسکریپت، با شماره‌ی خط و رنگ‌بندی. متغیرها و تابع‌هایی که در ماشین‌حساب ساخته‌اید اینجا هم هستند.", "JavaScript coding with line numbers and coloring. Variables and functions you defined in the calculator are available here.", function () { code.value = "let a=0, b=1, r=[];\nfor (let i=0; i<12; i++) { r.push(a); [a,b]=[b,a+b]; }\nprint(r.join(', '));"; highlight(); }],
    ["#run", "دکمه‌ی اجرا برنامه را اجرا می‌کند و خروجی را زیرش می‌نویسد. اینجا دنباله‌ی فیبوناچی را می‌بینید.", "The run button executes the program and prints the output below. Here you see the Fibonacci sequence.", function () { runCode(); }],
    ["#stop,#clr", "توقف اجرا را قطع می‌کند و پاک‌کردن خروجی را خالی می‌کند. اجرا بعد از پنج ثانیه خودکار متوقف می‌شود، پس حلقه‌ی بی‌پایان برنامه را قفل نمی‌کند.", "Stop halts the run and clear empties the output. Execution stops automatically after five seconds, so an endless loop cannot freeze the app.", null],
    ["#mode2", "این دکمه واحد زاویه توابع مثلثاتی را عوض می‌کند.", "This button changes the angle unit for trigonometric functions.", null],
    ["#scripts,#sname", "چند اسکریپت می‌توانید نگه دارید و اسمش را عوض کنید.", "You can keep several scripts and rename them.", null],
    ["#snew,#sdel,#sopen,#ssave", "جدید، حذف، باز کردن فایل و ذخیره‌ی فایل.", "New, delete, open file and save file.", null],
    ["#ex", "این نمونه‌ها را با یک لمس اجرا کنید. با دستور plot هم می‌شود مستقیم نمودار کشید، مثل plot از x فلش x ضرب در x. تمام شد.", "Run these examples with one tap. The plot command also draws graphs directly, like plot of x arrow x times x. That is the code section.", null]],
  5: [
    ["#o-lang", "تنظیمات. زبان برنامه را فارسی یا انگلیسی کنید.", "Settings. Switch the app between Persian and English.", null],
    ["#o-color", "رنگ تم را از میان پنج رنگ انتخاب کنید.", "Pick the theme color from five colors.", null],
    ["#o-bg,#o-bgop", "عکس پس‌زمینه را روشن یا خاموش و پررنگی‌اش را تنظیم کنید.", "Turn the background picture on or off and set its strength.", null],
    ["#o-font", "اندازه‌ی نوشته‌ها را کم یا زیاد کنید.", "Make the text smaller or larger.", null],
    ["#o-angle,#o-dec", "زاویه‌ی پیش‌فرض و تعداد رقم اعشار نتیجه‌ها.", "The default angle unit and the number of decimal places.", null],
    ["#o-vib,#o-snd", "لرزش و صدای دکمه‌ها را روشن یا خاموش کنید.", "Turn vibration and key sounds on or off.", null],
    ["#o-mus,#o-track,#o-vol", "موزیک: پخش را روشن یا خاموش کنید، آهنگ را عوض کنید و بلندی صدا را تنظیم کنید.", "Music: turn playback on or off, change the track and set the volume.", null],
    ["#addm,#delm", "افزودن موزیک خودم فایل صوتی شما را اضافه می‌کند و حذف این فایل آن را برمی‌دارد. همه ذخیره می‌شوند.", "Add my music adds your audio files and delete removes the selected one. Everything is saved.", null],
    ["#o-glang,#o-ggen,#o-grate,#gnet", "راهنمای صوتی کاملاً آفلاین است. زبان را انتخاب کنید، بین صدای مریم و محمدرضا جابه‌جا شوید و سرعت صحبت را تنظیم کنید. برای شنیدن نمونه، آزمایش صدا را بزنید.", "The voice guide works fully offline. Choose the language, switch between Maryam and Mohammad Reza, and adjust speaking speed. Press Test Voice to hear a sample.", null],
    ["#p5 .help:last-child", "میان‌برها: اینتر محاسبه می‌کند، اسکیپ پاک می‌کند، کنترل و عدد یک تا پنج بین بخش‌ها می‌پرد و کنترل اینتر کد را اجرا می‌کند. تمام شد.", "Shortcuts: Enter calculates, Escape clears, Control plus one to five switches sections, and Control Enter runs code. That is the settings section.", null]]
};

/* Index English narration against the bilingual offline clip catalogue.
   The catalogue's canonical keys are Persian, while say() receives the
   selected-language sentence. Without this reverse index English narration
   misses its bundled clip and incorrectly falls back to the PC's default voice. */
var OFFLINE_VOICE_EN_MAP = Object.create(null);
(function indexEnglishVoiceClips() {
  function visit(node) {
    if (!Array.isArray(node)) {
      if (node && typeof node === 'object') Object.keys(node).forEach(function (k) { visit(node[k]); });
      return;
    }
    if (typeof node[0] === 'string' && typeof node[1] === 'string' && typeof node[2] === 'string') {
      var pair = window.OFFLINE_VOICE_MAP && window.OFFLINE_VOICE_MAP[node[1]];
      if (pair) OFFLINE_VOICE_EN_MAP[node[2]] = pair;
      return;
    }
    node.forEach(visit);
  }
  visit(GUIDES);
  /* The Test Voice sample is invoked directly rather than stored in GUIDES. */
  var testPair = window.OFFLINE_VOICE_MAP && window.OFFLINE_VOICE_MAP['سلام! این صدای راهنمای برنامه است.'];
  if (testPair) OFFLINE_VOICE_EN_MAP['Hello! This is the voice of the app guide.'] = testPair;
})();

/* ---- state snapshot, so the screen returns exactly as it was ---- */
var FIELDS = ['f1', 'f2', 'ta', 'tb', 'ts', 'ua', 'b10', 'b16', 'b2', 'b8', 'cq'], TEXTS = ['gout', 'tbl', 'pout', 'sout', 'mout', 'stout', 'fout', 'out', 'sub', 'res'];
function snapshot() {
  var s = { tab: curTab, sub: sub, expr: ex.value, V: Object.assign({}, V), series: series, marks: marks, code: code.value, cat: cat.selectedIndex, uf: uf.selectedIndex, ut: ut.selectedIndex, fsel: $('fsel').selectedIndex, fields: {}, texts: {}, goutHidden: $('gout').classList.contains('hide'), fin: Array.from($('fin').querySelectorAll('input,select'), function (i) { return i.value; }), music: player.volume, more: $('grid2').classList.contains('hide') };
  FIELDS.forEach(function (i) { s.fields[i] = $(i).value; }); TEXTS.forEach(function (i) { s.texts[i] = $(i).innerHTML; });
  return s;
}
function restore(s) {
  cat.selectedIndex = s.cat; fill(); uf.selectedIndex = s.uf; ut.selectedIndex = s.ut;
  if ($('fsel').selectedIndex !== s.fsel) { $('fsel').selectedIndex = s.fsel; drawForm(); }
  Array.from($('fin').querySelectorAll('input,select')).forEach(function (i, k) { if (s.fin[k] !== undefined) i.value = s.fin[k]; });
  FIELDS.forEach(function (i) { $(i).value = s.fields[i]; });
  TEXTS.forEach(function (i) { $(i).innerHTML = s.texts[i]; });
  V = s.V; series = s.series; marks = s.marks; $('gout').classList.toggle('hide', s.goutHidden);
  conv(); drawConsts(); code.value = s.code; highlight(); ex.value = s.expr; live(); $('res').innerHTML = s.texts.res; $('sub').innerHTML = s.texts.sub;
  $('grid2').classList.toggle('hide', s.more);
  sub = s.sub; drawSubs(); tab(s.tab); if (s.tab === 2) draw();
}

/* ---- running ---- */
function caption(t) { var c = $('subtitle'); c.textContent = t || ''; c.classList.toggle('on', !!t); }
function mark(sel) {
  (GD.spots || []).forEach(function (e) { e.classList.remove('spot'); });
  GD.spots = sel ? Array.from(document.querySelectorAll(sel)) : [];
  GD.spots.forEach(function (e) { e.classList.add('spot'); });
  if (GD.spots[0]) GD.spots[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function speakSystem(text, pv) {
  return new Promise(function (done) {
    if (!TTS || !pv || !pv.v) return done(false);
    var u = new SpeechSynthesisUtterance(text); GD.utter = u;
    u.voice = pv.v; u.lang = pv.v.lang; u.pitch = pv.pitch; u.rate = S.gSpeed / 100;
    var finished = false, finish = function (ok) { if (!finished) { finished = true; clearTimeout(t); done(ok); } }, t = setTimeout(function () { finish(false); }, Math.max(10000, text.length * 220 + 5000));
    u.onend = function () { finish(true); }; u.onerror = function () { finish(false); }; TTS.speak(u);
  });
}
/* Built-in voice clips: all guide narration is stored inside the app. */
function speakOffline(text) {
  var entry = (window.OFFLINE_VOICE_MAP && window.OFFLINE_VOICE_MAP[text]) || OFFLINE_VOICE_EN_MAP[text];
  var lang = glang() === 'en' ? 'en' : 'fa';
  var genderKey = S.gGen === 'm' ? 'm' : 'f';
  var file = entry && entry[lang] && entry[lang][genderKey];
  if (!file) return Promise.resolve(false);

  return new Promise(function (resolve) {
    var a = new Audio();
    var finished = false;
    try {
      a.src = new URL('./voice/' + file, document.baseURI).href;
      a.preload = 'auto';
      a.volume = 1;
      a.muted = false;
      a.playbackRate = Math.max(0.75, Math.min(1.35, Number(S.gSpeed || 120) / 120));
    } catch (e) {
      resolve(false);
      return;
    }
    GD.audio = a;

    var timer = setTimeout(function () { finish(false); }, 30000);
    function finish(ok) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      a.onended = a.onerror = a.onabort = null;
      if (GD.audio === a) GD.audio = null;
      GD.audioDone = null;
      resolve(ok);
    }

    GD.audioDone = function () { finish(false); };
    a.onended = function () { finish(true); };
    a.onerror = function () { finish(false); };
    a.onabort = function () { finish(false); };
    a.load();
    var playResult;
    try { playResult = a.play(); }
    catch (e) { finish(false); return; }
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(function () { finish(false); });
    }
  });
}

function waitForSystemVoices() {
  if (!TTS) return Promise.resolve([]);
  var now = allVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise(function (resolve) {
    var settled = false;
    var timer = setTimeout(done, 1200);
    function done() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (TTS) TTS.removeEventListener('voiceschanged', done);
      resolve(allVoices());
    }
    TTS.addEventListener('voiceschanged', done);
  });
}

async function say(text) {
  caption(text);
  /* First use the bundled local MP3, with no network or remote service. */
  if (await speakOffline(text)) return;
  if (!GD.run) return;

  /* Offline fallback: use a voice already installed on this computer. */
  await waitForSystemVoices();
  if (!GD.run) return;
  var pv = TTS ? pickVoice(glang()) : null;
  if (pv && await speakSystem(text, pv)) return;
  if (!GD.run) return;

  toast(GL('فایل صوتی این جمله پیدا نشد؛ زیرنویس نمایش داده می‌شود.',
           'This audio clip is missing; the caption is shown instead.'));
  await sleep(Math.max(1400, text.length * 42 * 100 / Math.max(70, Number(S.gSpeed || 120))));
}
function stopGuide() {
  if (!GD.run) return;
  GD.run = 0; if (TTS) TTS.cancel(); GD.utter = null; if (GD.audio) { var activeAudio = GD.audio; if (GD.audioDone) GD.audioDone(); activeAudio.pause(); GD.audio = null; }
  mark(null); caption(''); if (GD.snap) { try { restore(GD.snap); } catch (e) { } GD.snap = null; }
  player.volume = S.vol / 100; $('gbtn').classList.remove('on'); $('gico').textContent = '🔊';
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
async function startGuide() {
  if (GD.run) return stopGuide();
  if (document.body.classList.contains('mini')) return;
  var steps = curTab === 3 ? GUIDES[3][sub] : GUIDES[curTab], id = ++GD.run;
  GD.snap = snapshot(); $('gbtn').classList.add('on'); $('gico').textContent = '■'; player.volume = S.vol / 100 * 0.25;
  for (var i = 0; i < steps.length && GD.run === id; i++) {
    var st = steps[i]; mark(st[0]);
    if (st[3]) { try { st[3](); } catch (e) { } }
    await say(GL(st[1], st[2])); if (GD.run === id) await sleep(200);
  }
  if (GD.run === id) stopGuide();
}
$('gbtn').onclick = startGuide;
document.addEventListener('pointerdown', function (e) { if (GD.run && !e.target.closest('#gbtn')) stopGuide(); }, true);
document.addEventListener('keydown', function (e) { if (GD.run && e.key === 'Escape') stopGuide(); }, true);
window.addEventListener('beforeunload', function () { if (TTS) TTS.cancel(); });

/* ---- guide settings ---- */
function fillGuideOpts() {
  function fillSel(id, items, cur) { var s = $(id); s.textContent = ''; items.forEach(function (o) { var e = el('option', '', o[1]); e.value = o[0]; s.appendChild(e); }); s.value = cur; }
  fillSel('o-glang', [['auto', L('مثل زبان برنامه', 'Same as the app')], ['fa', 'فارسی'], ['en', 'English']], S.gLang);
  fillSel('o-ggen', [['f', L('مریم', 'Maryam')], ['m', L('محمد رضا', 'Mohammad Reza')]], S.gGen);
  $('gbtn').title = L('راهنمای صوتی این بخش', 'Voice guide for this section');
}
bind('o-glang', 'gLang', function () { fillGuideOpts(); }); bind('o-ggen', 'gGen');
bind('o-grate', 'gSpeed');
$('gtest').onclick = function () { GD.run = -1; say(GL('سلام! این صدای راهنمای برنامه است.', 'Hello! This is the voice of the app guide.')).then(function () { caption(''); if (GD.run === -1) GD.run = 0; }); };
onLang.push(fillGuideOpts); fillGuideOpts();

/* ---- bundled local voice files: no internet status or connection checks ---- */
function checkVoiceFiles() {
  var count = window.OFFLINE_VOICE_MAP ? Object.keys(window.OFFLINE_VOICE_MAP).length : 0;
  $('gnet').className = 'chip ' + (count ? 'on' : 'off');
  $('gnet').textContent = count
    ? L('صدای داخلی آماده', 'Built-in voices ready')
    : L('فایل‌های صدا پیدا نشدند', 'Voice files missing');
  if (!count) toast(L('فایل‌های صدای داخلی پیدا نشدند', 'Built-in voice files were not found'));
  else toast(L('فایل‌های صوتی داخلی موجود است', 'Built-in voice files are available'));
}
$('gchk').onclick = checkVoiceFiles;
onLang.push(checkVoiceFiles);
checkVoiceFiles();
