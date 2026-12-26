(function () {
  'use strict';
  var ABOUT = {
    leftpad: 'A small helper for JavaScript. When it disappeared from npm in 2016, builds broke around the world. This is version 1.3.0 from 2018. Even with its tests and benchmarks it does not fill one row of pixels.',
    doom: 'The 1993 game, from the source code released in 1997.',
    apollo: 'The guidance code that took people to the Moon and back.',
    git: 'The tool most developers use to keep the history of their code. The yellow part, 42% of it, is tests.',
    postgres: 'One of the most used databases in the world.',
    linux: 'The system inside Android phones and most of the web\'s servers. This one takes a while.'
  };
  var FOLDERS = {
    'drivers/gpu': 'graphics chips', 'drivers/net': 'network cards and Wi-Fi', 'drivers/media': 'cameras, TV and video', 'drivers/scsi': 'storage controllers',
    'drivers/clk': 'chip clocks', 'drivers/pinctrl': 'chip pins', 'drivers/usb': 'USB', 'drivers/infiniband': 'data center networks', 'drivers/iio': 'sensors',
    'drivers/accel': 'AI accelerators', 'drivers/video': 'older displays', 'drivers/crypto': 'encryption hardware', 'drivers/platform': 'laptop features',
    'drivers/input': 'keyboards, mice and touch', 'drivers/hwmon': 'temperature and fan sensors', 'arch/arm64': '64-bit ARM chips', 'arch/arm': '32-bit ARM chips',
    'arch/powerpc': 'PowerPC chips', 'arch/x86': 'Intel and AMD processors', 'arch/mips': 'MIPS chips', 'arch/riscv': 'RISC-V chips', 'tools/testing': 'tests',
    'tools/perf': 'performance tools', 'fs/xfs': 'the XFS file system', 'fs/btrfs': 'the Btrfs file system', 'sound/soc': 'sound on phones and small boards', 'sound/pci': 'sound cards',
    'kernel': 'the core of the system', 'mm': 'memory management', 'rust': 'support for Rust', 'src/backend': 'the database server', 'src/test': 'tests', 't': 'tests'
  };
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var data, by = {}, strips = [], width = 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function chooseWidth() {
    return matchMedia('(max-width:719px)').matches ? 320 : matchMedia('(max-width:1079px)').matches ? 680 : 1000;
  }
  function bandAt(p, line) {
    var lo = 0, hi = p.bands.length - 1;
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (p.bands[m][1] <= line) lo = m; else hi = m - 1; }
    return p.bands[lo];
  }
  function band(p, name) { return p.bands.filter(function (b) { return b[0] === name; })[0]; }

  function notes(p) {
    if (p.key !== 'linux') return [];
    var gpu = band(p, 'drivers/gpu'), kernel = band(p, 'kernel'), net = band(p, 'drivers/net'), tests = band(p, 'tools/testing'), reg = p.marks['drivers/gpu/drm/amd/include/asic_reg/'];
    var drivers = p.bands.filter(function (b) { return b[0].split('/')[0] === 'drivers'; }).reduce(function (s, b) { return s + b[2]; }, 0);
    var A = by.apollo.lines;
    return [
      [0, 'Graphics chips', 'The biggest part goes first: ' + fmt(gpu[2]) + ' lines of graphics drivers. That is ' + Math.floor(gpu[2] / by.postgres.lines) + ' PostgreSQLs.'],
      [reg[0], 'A phone book for chips', fmt(reg[1]) + ' lines from here on are lists of addresses and bit masks for AMD graphics chips. ' + Math.floor(reg[1] / A) + ' Apollos of them.'],
      [net[1], 'Network cards', fmt(net[2]) + ' lines to get computers online. More than ' + ['no', 'one', 'two', 'three'][Math.floor(net[2] / by.postgres.lines)] + ' PostgreSQLs.'],
      [p.lines / 2, 'Halfway', 'Reading one line a second, day and night, you would get here after ' + Math.floor(p.lines / 2 / 86400) + ' days.'],
      [drivers, 'End of the drivers', Math.round(drivers / p.lines * 100) + '% of Linux was code for talking to hardware. Next come processors, tests, file systems and sound.'],
      [tests[1], 'Tests', fmt(tests[2]) + ' lines that check the rest. More than all of Git.'],
      [kernel[1], 'The folder named kernel', 'The core of the system. ' + fmt(kernel[2]) + ' lines, ' + (kernel[2] / p.lines * 100).toFixed(1) + '% of Linux.']
    ];
  }

  function build() {
    var box = $('programs');
    width = chooseWidth();
    box.textContent = '';
    strips = [];
    var soft = devicePixelRatio % 1 !== 0;
    data.forEach(function (p) {
      var s = el('article', 'program'), head = el('div', 'head'), left = el('div'), total = el('strong', '', fmt(p.lines));
      left.appendChild(el('h2', '', p.name));
      left.appendChild(el('p', '', ABOUT[p.key]));
      total.appendChild(document.createTextNode(' ')); total.appendChild(el('small', '', 'lines'));
      head.appendChild(left); head.appendChild(total); s.appendChild(head);
      var strip = el('div', soft ? 'strip soft' : 'strip'), rows = Math.ceil(p.lines / width);
      strip.style.height = rows + 'px';
      for (var n = 0; n * 1000 < rows; n++) {
        var img = new Image();
        img.loading = n || p.key === 'linux' ? 'lazy' : 'eager';
        img.decoding = 'async';
        img.width = width; img.height = Math.min(1000, rows - n * 1000);
        img.alt = n ? '' : p.name + ' drawn with one pixel per line, ' + fmt(p.lines) + ' lines';
        img.src = 'tiles/' + p.key + '-' + width + '-' + n + '.png';
        strip.appendChild(img);
      }
      notes(p).forEach(function (a) {
        var c = el('div', 'note'); c.appendChild(el('b', '', a[1])); c.appendChild(document.createTextNode(a[2]));
        c.style.top = Math.round(a[0] / width) + 24 + 'px'; strip.appendChild(c);
      });
      s.appendChild(strip);
      if (p.key === 'linux') s.appendChild(el('p', 'after', 'The end. That was ' + fmt(p.lines / by.apollo.lines) + ' Apollos.'));
      box.appendChild(s);
      strips.push({ p: p, e: strip });
    });
    squares();
    compare();
    hud();
  }

  function square(p, size, caption) {
    var f = el('figure'), img = new Image(), px = Math.max(1, size);
    f.appendChild(el('figcaption', '', caption || p.name));
    img.src = 'tiles/' + p.key + '-square.webp'; img.alt = ''; img.loading = 'lazy';
    img.style.width = img.style.height = px + 'px';
    f.appendChild(img);
    return f;
  }
  function squares() {
    var box = $('squares'), small = el('div', 'small'), L = by.linux, side = width === 320 ? 320 : width - 200;
    var k = side / Math.sqrt(L.lines);
    box.textContent = '';
    ['doom', 'apollo', 'git', 'postgres'].forEach(function (key) { small.appendChild(square(by[key], Math.sqrt(by[key].lines) * k)); });
    var big = square(L, side); big.className = 'big';
    box.appendChild(small); box.appendChild(big);
  }

  function parse(text) {
    var m = /^([\d.,\s'_]+)\s*(k|m|thousand|million)?$/i.exec(text.trim());
    if (!m) return NaN;
    var unit = (m[2] || '').charAt(0).toLowerCase(), raw = m[1].replace(/[\s'_]/g, '');
    if (unit) raw = raw.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'); else raw = raw.replace(/[.,](?=\d{3}(\D|$))/g, '');
    var n = /^\d+(\.\d+)?$/.test(raw) ? parseFloat(raw) : NaN;
    return Math.round(n * (unit === 'k' || unit === 't' ? 1e3 : unit === 'm' ? 1e6 : 1));
  }
  function times(x) { return x >= 10 ? fmt(x) : x.toFixed(1).replace(/\.0$/, ''); }
  function compare() {
    var text = $('lines').value, n = parse(text), box = $('compare'), out = $('answer');
    box.textContent = ''; $('copy').hidden = true;
    if (!text.trim()) { out.textContent = ''; return; }
    if (!(n >= 1 && n <= 1e10)) { out.textContent = 'Type a number, for example 400,000 or 1.2m.'; return; }
    var a = n / by.apollo.lines, l = by.linux.lines / n, first, second;
    first = a >= 0.95 ? 'That is ' + times(a) + (times(a) === '1' ? ' Apollo.' : ' Apollos.') : a >= 0.01 ? 'That is ' + Math.round(a * 100) + '% of Apollo 11.' : 'That is less than 1% of Apollo 11.';
    second = l >= 1.05 ? ' Linux is ' + times(l) + ' times that size.' : l > 0.95 ? ' About the size of Linux.' : ' Bigger than Linux.';
    out.textContent = first + second;
    $('copy').hidden = false; $('copy').textContent = 'Copy link';
    var show = ['doom', 'apollo', 'git'], gap = 22, sum = Math.sqrt(n);
    show.forEach(function (k) { sum += Math.sqrt(by[k].lines); });
    var k = Math.min((width - gap * 3 - (width === 320 ? 40 : 60)) / sum, 260 / Math.sqrt(n), 0.5);
    var f = el('figure'), you = el('div', 'you');
    you.style.width = you.style.height = Math.max(1, Math.sqrt(n) * k) + 'px';
    f.appendChild(el('figcaption', '', 'Yours')); f.appendChild(you); box.appendChild(f);
    show.forEach(function (key) { box.appendChild(square(by[key], Math.sqrt(by[key].lines) * k)); });
  }

  var waiting = false, hudOn = null, place = null;
  // Where the reader is: block number, share of its height, pixels below it. Kept for a change of width.
  function blocks() { return document.querySelectorAll('header,.head,.strip,.after,#scale,#yours,#notes'); }
  function mark() {
    var y = innerHeight / 2;
    place = null;
    blocks().forEach(function (e, i) {
      var r = e.getBoundingClientRect(), d = y - r.top;
      if (d >= 0) place = [i, Math.min(1, d / r.height), Math.max(0, d - r.height)];
    });
  }
  function hud() {
    waiting = false;
    mark();
    var y = innerHeight / 2, here = null, line = 0;
    strips.forEach(function (s) {
      var r = s.e.getBoundingClientRect();
      // Browsers fetch lazy pictures late, so ask for the ones just above and below the screen
      for (var n = Math.max(0, Math.floor((-r.top - 3000) / 1000)); n * 1000 < innerHeight + 4000 - r.top && s.e.children[n] && s.e.children[n].tagName === 'IMG'; n++) s.e.children[n].loading = 'eager';
      if (r.height > innerHeight && r.top < y && r.bottom > y) { here = s.p; line = Math.min(s.p.lines - 1, Math.floor(y - r.top) * width); }
    });
    if (!here) { if (hudOn !== false) $('hud').hidden = true; hudOn = false; return; }
    if (hudOn !== true) $('hud').hidden = false;
    hudOn = true;
    var b = bandAt(here, line), what = FOLDERS[b[0]];
    $('h-name').textContent = here.name;
    var path = b[0] === '(root)' ? 'top folder' : b[0];
    $('h-folder').textContent = !what ? path : width === 320 ? what : path + ': ' + what;
    $('h-line').textContent = 'Line ' + fmt(line);
    var a = line / by.apollo.lines;
    $('h-apollo').textContent = a >= 1 ? fmt(Math.floor(a)) + (a < 2 ? ' Apollo' : ' Apollos') + ' so far' : '';
    $('h-bar').style.transform = 'scaleX(' + line / here.lines + ')';
    $('skip').hidden = here.key !== 'linux';
  }
  function soon() { if (!waiting) { waiting = true; requestAnimationFrame(hud); } }

  function resize() {
    var w = chooseWidth();
    strips.forEach(function (s) { s.e.classList.toggle('soft', devicePixelRatio % 1 !== 0); });
    if (w === width) { soon(); return; }
    var keep = place;
    build();
    if (keep) { var r = blocks()[keep[0]].getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height * keep[1] + keep[2] - innerHeight / 2); }
    mark();
  }

  // The number after # stays in the browser: it is never sent to a server.
  function follow() {
    var hash = location.hash.slice(1), m = /^lines=(\d{1,11})$/.exec(hash);
    if (m && parse(m[1]) >= 1 && parse(m[1]) <= 1e10) { $('lines').value = fmt(parse(m[1])); compare(); hash = 'yours'; }
    if (hash && $(hash)) $(hash).scrollIntoView();
  }

  // The page is short until data.json arrives, so the browser cannot restore the place by itself.
  var nav = performance.getEntriesByType('navigation')[0], was = null;
  history.scrollRestoration = 'manual';
  try { if (nav && nav.type !== 'navigate') was = JSON.parse(sessionStorage.getItem('place')); } catch (e) { /* no storage */ }
  addEventListener('pagehide', function () {
    try { if (data) sessionStorage.setItem('place', JSON.stringify([width, scrollY, $('lines').value])); } catch (e) { /* no storage */ }
  });
  $('form').addEventListener('submit', function (e) { e.preventDefault(); });

  fetch('data.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    data = d;
    d.forEach(function (p) { by[p.key] = p; });
    if (was && was[2]) $('lines').value = was[2];
    build();
    if (was && was[0] === width) scrollTo(0, was[1]); else follow();
    history.scrollRestoration = 'auto';
    mark();
    addEventListener('hashchange', follow);
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', resize);
    $('lines').addEventListener('input', compare);
    $('skip').addEventListener('click', function () { $('scale').scrollIntoView(); $('scale').focus({ preventScroll: true }); });
    $('copy').addEventListener('click', function () {
      var url = location.origin + location.pathname + '#lines=' + parse($('lines').value), b = $('copy');
      navigator.clipboard.writeText(url).then(function () { b.textContent = 'Copied'; }, function () { prompt('Copy this link', url); });
    });
  }).catch(function (e) {
    $('programs').appendChild(el('p', 'lead', 'The drawing did not load. Please reload the page.'));
    $('scale').hidden = $('form').hidden = true;
    $('answer').textContent = 'The comparison did not load. Please reload the page.';
    throw e;
  });
})();
