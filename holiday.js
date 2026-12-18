/* CTCellos — holiday edition interactions */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLORS = ['#e2443f', '#f3d48a', '#4fbf6f', '#6cc4ee', '#f08bd0', '#ff9f43'];

  /* ---------------- Audio: a soft bowed/plucked cello-ish voice ---------------- */
  var ctx = null;
  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function note(freq, when, dur, vol) {
    var ac = audio(); if (!ac) return;
    var t = ac.currentTime + (when || 0);
    dur = dur || 0.6; vol = vol || 0.18;
    var osc = ac.createOscillator(), osc2 = ac.createOscillator();
    var filt = ac.createBiquadFilter(), gain = ac.createGain();
    var lfo = ac.createOscillator(), lfoGain = ac.createGain();
    osc.type = 'sawtooth'; osc2.type = 'triangle';
    osc.frequency.value = freq; osc2.frequency.value = freq * 2.002;
    lfo.frequency.value = 5.2; lfoGain.gain.value = freq * 0.006; // vibrato
    lfo.connect(lfoGain); lfoGain.connect(osc.frequency); lfoGain.connect(osc2.frequency);
    filt.type = 'lowpass'; filt.frequency.setValueAtTime(freq * 6, t); filt.frequency.exponentialRampToValueAtTime(freq * 2.2, t + dur); filt.Q.value = 1.4;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(vol * 0.55, t + dur * 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    osc.connect(filt); osc2.connect(filt); filt.connect(gain); gain.connect(ac.destination);
    [osc, osc2, lfo].forEach(function (o) { o.start(t); o.stop(t + dur + 0.4); });
  }
  function bell(when) {
    var ac = audio(); if (!ac) return;
    var t = ac.currentTime + (when || 0);
    [1, 2.76, 5.4].forEach(function (m, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = 1318.5 * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06 / (i + 1), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 1);
    });
  }
  // C major, cello range (C3 .. E5)
  var SCALE = [130.81, 146.83, 164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];

  /* ---------------- Sparkle burst ---------------- */
  function sparkle(x, y, n) {
    if (reduceMotion) return;
    n = n || 16;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      var a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      var r = 40 + Math.random() * 70;
      s.className = 'spark';
      s.style.left = x - 4 + 'px'; s.style.top = y - 4 + 'px';
      s.style.setProperty('--dx', Math.cos(a) * r + 'px');
      s.style.setProperty('--dy', Math.sin(a) * r + 'px');
      s.style.setProperty('--sc', COLORS[i % COLORS.length]);
      document.body.appendChild(s);
      setTimeout(s.remove.bind(s), 950);
    }
  }

  /* ---------------- Snow ---------------- */
  var canvas = document.getElementById('snow');
  var snowOn = localStorage.getItem('ctc-snow') !== 'off' && !reduceMotion;
  var flakes = [], puffs = [], wind = 0, targetWind = 0, W = 0, H = 0, dpr = 1, rafId = null;
  var snowColor = (document.body.dataset.snow || '255,255,255');
  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.round(Math.min(160, W / 9));
    while (flakes.length < want) flakes.push(makeFlake(true));
    flakes.length = want;
  }
  function makeFlake(anywhere) {
    var r = Math.random() * 2.6 + 0.8;
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, r: r, vy: r * 0.35 + Math.random() * 0.4, ph: Math.random() * 6.28, o: Math.random() * 0.5 + 0.35 };
  }
  function tick() {
    var g = canvas.getContext('2d');
    g.clearRect(0, 0, W, H);
    wind += (targetWind - wind) * 0.02;
    var all = flakes.concat(puffs);
    for (var i = 0; i < all.length; i++) {
      var f = all[i];
      f.ph += 0.01;
      f.y += f.vy;
      f.x += Math.sin(f.ph) * 0.35 + wind * f.r * 0.25 + (f.vx || 0);
      if (f.vx) f.vx *= 0.96;
      if (f.life !== undefined) { f.life -= 1; f.o = Math.max(0, f.life / 120); }
      g.beginPath();
      g.fillStyle = 'rgba(' + snowColor + ',' + f.o + ')';
      g.arc(f.x, f.y, f.r, 0, 6.283);
      g.fill();
      if (f.life === undefined && (f.y > H + 10 || f.x < -20 || f.x > W + 20)) {
        var nf = makeFlake(false); f.x = nf.x; f.y = nf.y; f.ph = nf.ph;
      }
    }
    puffs = puffs.filter(function (p) { return p.life > 0 && p.y < H + 10; });
    rafId = requestAnimationFrame(tick);
  }
  function startSnow() { if (canvas && !rafId) { resize(); tick(); } }
  function stopSnow() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (canvas) canvas.getContext('2d').clearRect(0, 0, W, H);
  }
  if (canvas) {
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', function (e) { targetWind = (e.clientX / W - 0.5) * 2; });
    document.addEventListener('click', function (e) {
      if (!snowOn || e.target.closest('a,button,input,iframe,.no-puff')) return;
      for (var i = 0; i < 22; i++) {
        var a = Math.random() * 6.283, sp = Math.random() * 3 + 1;
        puffs.push({ x: e.clientX, y: e.clientY, r: Math.random() * 2.4 + 1, vy: Math.sin(a) * sp * 0.5 + 0.6, vx: Math.cos(a) * sp, ph: Math.random() * 6, o: 1, life: 120 });
      }
    });
    if (snowOn) startSnow();
  }
  var toggle = document.querySelector('.snow-toggle');
  function paintToggle() { if (toggle) { toggle.textContent = snowOn ? '❄ Snow: on' : '❄ Snow: off'; toggle.setAttribute('aria-pressed', String(snowOn)); } }
  if (toggle) {
    paintToggle();
    toggle.addEventListener('click', function () {
      snowOn = !snowOn;
      localStorage.setItem('ctc-snow', snowOn ? 'on' : 'off');
      snowOn ? startSnow() : stopSnow();
      paintToggle();
    });
  }

  /* ---------------- String lights (playable) ---------------- */
  var bulbs = [];
  var lights = document.querySelector('.lights');
  function buildLights() {
    if (!lights) return;
    lights.innerHTML = '';
    bulbs = [];
    var w = lights.clientWidth, h = 70;
    var n = Math.max(9, Math.min(SCALE.length, Math.floor(w / 70)));
    var sag = 26, swags = Math.max(3, Math.round(n / 4));
    // wire path made of swags
    var d = 'M0 8', segW = w / swags;
    for (var s = 0; s < swags; s++) {
      var x0 = s * segW, x1 = x0 + segW;
      d += ' Q' + (x0 + segW / 2) + ' ' + (8 + sag * 2) + ' ' + x1 + ' 8';
    }
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'wire'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); svg.setAttribute('preserveAspectRatio', 'none');
    var path = document.createElementNS(svgNS, 'path'); path.setAttribute('d', d);
    svg.appendChild(path); lights.appendChild(svg);
    var len = path.getTotalLength();
    for (var i = 0; i < n; i++) {
      var p = path.getPointAtLength(((i + 0.5) / n) * len);
      var p2 = path.getPointAtLength(Math.min(len, ((i + 0.5) / n) * len + 2));
      var tilt = Math.atan2(p2.y - p.y, p2.x - p.x) * 57.3;
      var b = document.createElement('button');
      b.className = 'bulb';
      b.type = 'button';
      b.setAttribute('aria-label', 'Christmas light ' + (i + 1) + ', plays a note');
      b.style.left = p.x + 'px'; b.style.top = p.y - 1 + 'px';
      b.style.setProperty('--c', COLORS[i % COLORS.length]);
      b.style.setProperty('--tilt', tilt.toFixed(1) + 'deg');
      b.style.setProperty('--delay', (Math.random() * 2).toFixed(2) + 's');
      b.style.setProperty('--dur', (2 + Math.random() * 1.8).toFixed(2) + 's');
      (function (idx, el) {
        el.addEventListener('click', function () { flash(idx); note(SCALE[idx % SCALE.length], 0, 0.7); });
        el.addEventListener('pointerenter', function (e) { if (e.buttons) { flash(idx); note(SCALE[idx % SCALE.length], 0, 0.5); } });
      })(i, b);
      lights.appendChild(b); bulbs.push(b);
    }
  }
  function flash(i) {
    var b = bulbs[i % bulbs.length]; if (!b) return;
    b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit');
    clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('lit'); }, 380);
  }
  buildLights();
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(buildLights, 200); });

  /* "Play a tune": Jingle Bells (public domain, J. L. Pierpont 1857) on the lights */
  var TUNE = [ // [scale index, beats]
    [9, 1], [9, 1], [9, 2], [9, 1], [9, 1], [9, 2], [9, 1], [11, 1], [7, 1.5], [8, .5], [9, 4],
    [10, 1], [10, 1], [10, 1.5], [10, .5], [10, 1], [9, 1], [9, 1], [9, .5], [9, .5], [9, 1], [8, 1], [8, 1], [9, 1], [8, 2], [11, 2]
  ];
  var playing = false;
  function playTune(btn) {
    if (playing) return; playing = true;
    if (btn) btn.setAttribute('aria-busy', 'true');
    var beat = 0.27, t = 0;
    var lo = Math.max(0, Math.min(...TUNE.map(function (n) { return n[0]; })) - 2);
    TUNE.forEach(function (n) {
      var at = t;
      note(SCALE[n[0]], at, n[1] * beat * 0.95, 0.16);
      if (n[0] === 9 && n[1] >= 2) bell(at);
      setTimeout(function () { flash((n[0] - lo) % Math.max(1, bulbs.length)); }, at * 1000);
      t += n[1] * beat;
    });
    setTimeout(function () { playing = false; if (btn) btn.removeAttribute('aria-busy'); }, t * 1000 + 300);
  }
  document.querySelectorAll('[data-play-tune]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = b.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 18);
      if (lights) lights.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      playTune(b);
    });
  });

  /* ---------------- Ornaments ---------------- */
  document.querySelectorAll('.ornament').forEach(function (o, i) {
    o.addEventListener('click', function () {
      o.classList.remove('spin'); void o.offsetWidth; o.classList.add('spin');
      setTimeout(function () { o.classList.remove('spin'); }, 500);
      bell(0); note(SCALE[(i * 2 + 7) % SCALE.length], 0.02, 0.5, 0.12);
      var r = o.querySelector('.ball').getBoundingClientRect();
      sparkle(r.left + r.width / 2, r.top + r.height / 2, 14);
    });
  });

  /* ---------------- Countdown ---------------- */
  var cd = document.querySelector('[data-countdown]');
  if (cd) {
    var cap = document.querySelector('.countdown-caption');
    var units = { d: cd.querySelector('[data-u="d"]'), h: cd.querySelector('[data-u="h"]'), m: cd.querySelector('[data-u="m"]'), s: cd.querySelector('[data-u="s"]') };
    var update = function () {
      var now = new Date();
      var y = now.getFullYear();
      var xmas = new Date(y, 11, 25);
      if (now >= new Date(y, 11, 26)) xmas = new Date(y + 1, 11, 25);
      var diff = xmas - now;
      if (diff <= 0) {
        cd.hidden = true;
        if (cap) cap.textContent = 'Merry Christmas! Still booking New Year’s and winter events.';
        return;
      }
      var s = Math.floor(diff / 1000);
      units.d.textContent = Math.floor(s / 86400);
      units.h.textContent = String(Math.floor(s / 3600) % 24).padStart(2, '0');
      units.m.textContent = String(Math.floor(s / 60) % 60).padStart(2, '0');
      units.s.textContent = String(s % 60).padStart(2, '0');
      if (cap && Math.floor(s / 86400) < 10) cap.textContent = 'Last-minute dates still open — get in touch today.';
    };
    update(); setInterval(update, 1000);
  }

  /* ---------------- Setlist: filters, wish list, surprise ---------------- */
  var songs = Array.prototype.slice.call(document.querySelectorAll('.song'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  chips.forEach(function (c) {
    var cat = c.dataset.filter;
    var count = cat === 'all' ? songs.length : songs.filter(function (s) { return s.dataset.cat === cat; }).length;
    var span = document.createElement('span'); span.className = 'count'; span.textContent = count; c.appendChild(span);
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === c)); });
      songs.forEach(function (s) { s.classList.toggle('hide', cat !== 'all' && s.dataset.cat !== cat); });
    });
  });

  var tray = document.querySelector('.tray');
  var wish = [];
  try { wish = JSON.parse(localStorage.getItem('ctc-wish') || '[]'); } catch (e) { wish = []; }
  function saveWish() { localStorage.setItem('ctc-wish', JSON.stringify(wish)); renderTray(); }
  function renderTray() {
    if (!tray) return;
    songs.forEach(function (s) {
      var on = wish.indexOf(s.dataset.title) > -1;
      s.setAttribute('aria-pressed', String(on));
      var tg = s.querySelector('.tag'); if (tg) tg.textContent = on ? '✓' : '+';
    });
    tray.classList.toggle('show', wish.length > 0);
    var n = tray.querySelector('[data-n]'); if (n) n.textContent = wish.length + (wish.length === 1 ? ' song' : ' songs');
    var send = tray.querySelector('[data-send]');
    if (send) {
      var body = 'Hi Tim & Charles,\n\nWe\'d love to book CTCellos for a holiday event.\n\nDate:\nTime:\nLocation:\nType of event:\n\nSongs we\'d love to hear:\n' +
        wish.map(function (t) { return '  • ' + t; }).join('\n') + '\n\nThanks!';
      send.href = 'mailto:ConnecticutCellos@gmail.com?subject=' + encodeURIComponent('Holiday booking request') + '&body=' + encodeURIComponent(body);
    }
  }
  songs.forEach(function (s, i) {
    s.insertAdjacentHTML('beforeend', '<span class="tag" aria-hidden="true">+</span><span class="ribbon" aria-hidden="true"></span>');
    s.addEventListener('click', function (e) {
      var t = s.dataset.title, k = wish.indexOf(t);
      if (k > -1) wish.splice(k, 1); else { wish.push(t); sparkle(e.clientX || 0, e.clientY || 0, 10); note(SCALE[7 + (i % 8)], 0, 0.35, 0.12); }
      saveWish();
    });
  });
  if (tray) {
    var clear = tray.querySelector('.clear');
    if (clear) clear.addEventListener('click', function () { wish = []; saveWish(); });
    renderTray();
  }

  var surprise = document.querySelector('[data-surprise]');
  if (surprise) surprise.addEventListener('click', function () {
    var vis = songs.filter(function (s) { return !s.classList.contains('hide'); });
    if (!vis.length) return;
    var pick = vis[Math.floor(Math.random() * vis.length)];
    songs.forEach(function (s) { s.classList.remove('picked'); });
    pick.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    setTimeout(function () {
      void pick.offsetWidth; pick.classList.add('picked');
      var r = pick.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 24);
      [7, 9, 11, 14].forEach(function (k, j) { note(SCALE[k], j * 0.11, 0.4, 0.12); });
      bell(0.45);
      setTimeout(function () { pick.classList.remove('picked'); }, 2600);
    }, reduceMotion ? 0 : 450);
  });

  /* ---------------- Reveal on scroll ---------------- */
  var rev = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('in'); });
})();
