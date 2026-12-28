/* ============================================================
   운명(運命) — Web Audio 엠비언트 사운드 (외부 파일 0 · 서버 0 · 오프라인 OK)
   - 낮고 묵직한 동양풍 드론 + 먼 밤바람 + 간헐적인 맑은 범종/싱잉볼 여운
   - 결과 화면 '運命' 낙관이 찍힐 때 낮은 북/종 울림("쿵—")
   - 브라우저 자동재생 정책상 첫 사용자 클릭(내 사주 보기 · 음소거 토글)에서 시작
   ============================================================ */
(function (global) {
  'use strict';
  var LS = 'unmyeong_sound_v1';
  var AC = global.AudioContext || global.webkitAudioContext;
  var ctx = null, master = null, dryBus = null, wetBus = null;
  var noiseBuf = null, bellTimer = null;
  var muted = false;
  try { muted = global.localStorage.getItem(LS) === '0'; } catch (e) {}

  function store() { try { global.localStorage.setItem(LS, muted ? '0' : '1'); } catch (e) {} }

  function makeNoise(seconds) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }
  function makeImpulse(seconds, decay) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function mod(param, freq, depth, base) {
    if (base !== undefined) param.value = base;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq; g.gain.value = depth;
    o.connect(g); g.connect(param); o.start();
    return o;
  }
  function pan(node, value) {
    if (ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = value || 0;
      node.connect(p);
      return p;
    }
    return node;
  }

  function buildBuses() {
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    dryBus = ctx.createGain(); dryBus.gain.value = 0.92; dryBus.connect(master);
    var conv = ctx.createConvolver();
    conv.buffer = makeImpulse(3.4, 3.2);
    wetBus = ctx.createGain(); wetBus.gain.value = 0.46;
    wetBus.connect(conv); conv.connect(master);
  }

  function buildDrone() {
    var out = ctx.createGain(); out.gain.value = 0.82; out.connect(dryBus);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 235; lp.Q.value = 0.6;
    lp.connect(out);
    var voices = [
      { f: 73.42,  type: 'sine',     g: 0.052, det: 0,  pan: 0 },
      { f: 110.00, type: 'sine',     g: 0.028, det: 4,  pan: -0.35 },
      { f: 146.83, type: 'triangle', g: 0.013, det: -5, pan: 0.35 },
      { f: 174.61, type: 'sine',     g: 0.009, det: 6,  pan: 0.2 },
      { f: 220.00, type: 'sine',     g: 0.005, det: -3, pan: -0.2 }
    ];
    voices.forEach(function (v) {
      var o = ctx.createOscillator(); o.type = v.type; o.frequency.value = v.f; o.detune.value = v.det;
      var g = ctx.createGain(); g.gain.value = v.g;
      o.connect(g);
      var panned = pan(g, v.pan);
      panned.connect(lp);
      mod(o.detune, 0.03 + Math.random() * 0.04, 5 + Math.random() * 4, v.det);
      o.start();
    });
    mod(lp.frequency, 0.045, 70, 240);
    mod(out.gain, 0.07, 0.14, 0.82);
  }

  function buildWind() {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 400; bp.Q.value = 0.55;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140;
    var g = ctx.createGain(); g.gain.value = 0.048;
    src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(dryBus);
    mod(bp.frequency, 0.06, 160, 400);
    mod(g.gain, 0.09, 0.02, 0.046);
    src.start();
  }

  var PENTA = [587.33, 440.0, 523.25, 349.23, 392.0, 659.25];

  function bell(freq, vol, panVal, at) {
    if (!ctx) return;
    var t = at !== undefined ? at : ctx.currentTime;
    var out = ctx.createGain(); out.gain.value = 1;
    var p = pan(out, panVal || 0);
    p.connect(dryBus); p.connect(wetBus);
    var partials = [
      { r: 1,     g: 1.0,  d: 5.6 },
      { r: 2.01,  g: 0.34, d: 3.8 },
      { r: 2.76,  g: 0.16, d: 2.6 },
      { r: 4.07,  g: 0.06, d: 1.6 }
    ];
    partials.forEach(function (pt) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * pt.r;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * pt.g), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + pt.d);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + pt.d + 0.1);
    });
  }

  function scheduleBell() {
    if (!ctx) return;
    var delay = 6500 + Math.random() * 9000;
    bellTimer = setTimeout(function () {
      if (ctx && !muted && ctx.state === 'running') {
        bell(PENTA[Math.floor(Math.random() * PENTA.length)], 0.05, Math.random() * 1.4 - 0.7);
      }
      scheduleBell();
    }, delay);
  }

  /* 낙관이 찍힐 때 — 낮은 북 + 종 여운 "쿵—" */
  function stamp() {
    if (!ctx || muted || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.01;
    var o1 = ctx.createOscillator(); o1.type = 'sine';
    o1.frequency.setValueAtTime(96, t);
    o1.frequency.exponentialRampToValueAtTime(42, t + 0.55);
    var g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.exponentialRampToValueAtTime(0.34, t + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o1.connect(g1); g1.connect(dryBus); g1.connect(wetBus);
    o1.start(t); o1.stop(t + 1.6);

    var o2 = ctx.createOscillator(); o2.type = 'triangle';
    o2.frequency.setValueAtTime(150, t);
    o2.frequency.exponentialRampToValueAtTime(78, t + 0.35);
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o2.connect(g2); g2.connect(dryBus); g2.connect(wetBus);
    o2.start(t); o2.stop(t + 0.8);

    if (noiseBuf) {
      var src = ctx.createBufferSource(); src.buffer = noiseBuf;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200;
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      src.connect(lp); lp.connect(gn); gn.connect(dryBus);
      src.start(t); src.stop(t + 0.35);
    }

    bell(196.0, 0.036, -0.08, t + 0.01);
  }

  /* v16 신당 문 열림 — 낮고 은은한 공/종 울림 + 바람 swell (음소거 시 무음) */
  function gong() {
    if (!ctx || muted || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.01;
    bell(130.81, 0.05, 0, t);
    bell(196.0, 0.028, 0.18, t + 0.09);
    bell(392.0, 0.012, -0.2, t + 0.18);
    var o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(65.4, t);
    o.frequency.exponentialRampToValueAtTime(49, t + 1.1);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(g); g.connect(dryBus); g.connect(wetBus);
    o.start(t); o.stop(t + 1.6);
    if (noiseBuf) {
      var src = ctx.createBufferSource(); src.buffer = noiseBuf;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.setValueAtTime(380, t); bp.frequency.linearRampToValueAtTime(900, t + 0.9); bp.Q.value = 0.7;
      var gn = ctx.createGain();
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.linearRampToValueAtTime(0.05, t + 0.35);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      src.connect(bp); bp.connect(gn); gn.connect(dryBus);
      src.start(t); src.stop(t + 1.2);
    }
  }

  function init() {
    if (ctx || !AC) return ctx;
    try {
      ctx = new AC();
      noiseBuf = makeNoise(4);
      buildBuses();
      buildDrone();
      buildWind();
      scheduleBell();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function ensure() {
    if (!AC) return;
    if (!ctx) init();
    if (ctx && ctx.state === 'suspended') { ctx.resume().catch(function () {}); }
  }

  function toggle() {
    muted = !muted; store();
    if (!ctx && !muted) init();
    if (ctx && ctx.state === 'suspended') { ctx.resume().catch(function () {}); }
    if (ctx && master) {
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(muted ? 0 : 1, t + 0.18);
    }
    return muted;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(function () {}); }
      else if (!muted && ctx.state === 'suspended') { ctx.resume().catch(function () {}); }
    });
  }

  global.UnmyeongSound = {
    ensure: ensure,
    toggle: toggle,
    stamp: stamp,
    gong: gong,
    isMuted: function () { return muted; },
    hasContext: function () { return !!ctx; },
    state: function () { return ctx ? ctx.state : 'none'; }
  };
})(typeof window !== 'undefined' ? window : this);
