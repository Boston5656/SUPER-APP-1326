/* =====================================================================
   quest-audio.js — ⚔️ FOCUS QUEST · BGM + เสียงเอฟเฟค (ชิปทูน สังเคราะห์สดในเบราว์เซอร์ ไม่มีไฟล์เสียง)
   ทำนองทั้งหมดแต่งใหม่สำหรับเกมนี้ · iPhone เล่นเสียงได้หลังแตะจอครั้งแรก (FQA.unlock())
   ===================================================================== */
(function (root) {
  'use strict';
  var SR = 32000, ctx = null, master = null, bgmGain = null, sfxGain = null, cur = null, curKey = '', cache = {}, muted = false;
  try { muted = localStorage.getItem('fq_mute') === '1'; } catch (e) {}
  var NT = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function m(s) { return 12 * (+s.slice(-1) + 1) + NT[s.slice(0, -1)]; }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function buf(sec) { return new Float32Array(Math.ceil(sec * SR) + 1); }
  function lp(x, k) { var a = 0, y = new Float32Array(x.length); for (var i = 0; i < x.length; i++) { a += k * (x[i] - a); y[i] = a; } return y; }
  function rnd() { return Math.random() * 2 - 1; }
  function adsr(i, n, a, d, s, r) {
    var na = SR * a, nd = SR * d, nr = SR * r, v = i < na ? i / na : i < na + nd ? 1 - (1 - s) * (i - na) / nd : s;
    if (i > n - nr) v *= Math.max(0, (n - i) / nr); return v;
  }
  function tone(tr, at, f, dur, o) {
    o = o || {}; var kind = o.kind || 'sq', duty = o.duty == null ? .5 : o.duty, vol = o.vol || .1, vib = o.vib || 0, rel = o.rel == null ? .04 : o.rel;
    var s = Math.floor(at * SR), n = Math.floor(dur * SR), ph = 0;
    for (var i = 0; i < n && s + i < tr.length; i++) {
      var t = i / SR, fr = f * (1 + vib * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, Math.max(0, t * 4 - .6)));
      ph = (ph + fr / SR) % 1;
      var w = kind === 'sq' ? (ph < duty ? 1 : -1) : kind === 'tri' ? 4 * Math.abs(ph - .5) - 1 : Math.sin(2 * Math.PI * ph);
      tr[s + i] += w * vol * adsr(i, n, o.a || .004, o.d || .06, o.s == null ? .7 : o.s, Math.min(rel, dur * .4));
    }
  }
  function seq(tr, notes, bpm, o, start) {
    var b = 60 / bpm, pos = start || 0, gate = (o && o.gate) || .92;
    notes.forEach(function (x) { if (x[0] != null) tone(tr, pos, hz(x[0]), x[1] * b * gate, o); pos += x[1] * b; });
  }
  function drum(tr, at, ch, vol) {
    var s = Math.floor(at * SR), n, i, t, x;
    vol = vol || 1;
    if (ch === 'K') { n = SR * .16; var ph = 0; for (i = 0; i < n && s + i < tr.length; i++) { t = i / SR; ph += (150 - 105 * i / n) / SR; tr[s + i] += Math.sin(2 * Math.PI * ph) * Math.exp(-t * 22) * .55 * vol; } }
    else if (ch === 'S') { n = SR * .14; var a = 0; for (i = 0; i < n && s + i < tr.length; i++) { t = i / SR; a += .55 * (rnd() - a); tr[s + i] += (a * .32 * Math.exp(-t * 26) + Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 40) * .12) * vol; } }
    else if (ch === 'h') { n = SR * .03; for (i = 0; i < n && s + i < tr.length; i++) { t = i / SR; tr[s + i] += rnd() * Math.exp(-t * 120) * .1 * vol; } }
    else if (ch === 'C') { n = SR * .6; for (i = 0; i < n && s + i < tr.length; i++) { t = i / SR; tr[s + i] += rnd() * Math.exp(-t * 6) * .11 * vol; } }
  }
  function drums(tr, pat, bpm, spb, start, vol) { var st = 60 / bpm / (spb || 4); for (var i = 0; i < pat.length; i++) if (pat[i] !== '.') drum(tr, (start || 0) + i * st, pat[i], vol); }
  function arp(tr, chords, bpm, tp, vol) {
    var b = 60 / bpm, pos = 0;
    chords.forEach(function (c) { var ns = c[0].map(function (x) { return m(x) + tp; }); for (var i = 0; i < c[1] * 4; i++) tone(tr, pos + i * b / 4, hz(ns[i % ns.length]), b / 4 * .9, { duty: .125, vol: vol || .045, d: .03, s: .4, rel: .02 }); pos += c[1] * b; });
  }
  // ⚔️ เพลงต่อสู้ (ลา ไมเนอร์ · 8 ห้อง วนได้) — tp = เปลี่ยนคีย์ตามฉาก
  function battle(tp, bpm) {
    tp = tp || 0; bpm = bpm || 150; var b = 60 / bpm, tr = buf(32 * b);
    var lead = [['A4', .5], ['C5', .5], ['E5', .5], ['A5', 1], ['G5', .5], ['E5', 1], ['F5', .75], ['E5', .25], ['D5', .5], ['C5', .5], ['D5', 1], ['E5', 1],
      ['A4', .5], ['C5', .5], ['E5', .5], ['A5', 1], ['B5', .5], ['C6', 1], ['B5', .5], ['G5', .5], ['E5', 1], ['D5', 1], ['E5', 1],
      ['F5', 1], ['A5', .5], ['G5', .5], ['F5', 1], ['E5', 1], ['D5', 1], ['F5', .5], ['E5', .5], ['D5', 1], ['C5', 1],
      ['B4', .5], ['C5', .5], ['D5', .5], ['E5', .5], ['G5', 1], ['B5', 1], ['A5', 2], ['E5', 1], ['A4', 1]].map(function (x) { return [m(x[0]) + tp, x[1]]; });
    seq(tr, lead, bpm, { duty: .25, vol: .11, vib: .006 });
    seq(tr, lead.map(function (x) { return [x[0] - 12, x[1]]; }), bpm, { duty: .5, vol: .035 }, b * .25);
    arp(tr, [[['A3', 'C4', 'E4'], 4], [['F3', 'A3', 'C4'], 4], [['A3', 'C4', 'E4'], 4], [['E3', 'G3', 'B3'], 4], [['F3', 'A3', 'C4'], 4], [['D3', 'F3', 'A3'], 4], [['G3', 'B3', 'D4'], 4], [['A3', 'C4', 'E4'], 4]], bpm, tp);
    var bass = [];
    ['A2', 'F2', 'A2', 'E2', 'F2', 'D2', 'G2', 'A2'].forEach(function (r) { var R = m(r) + tp; [0, 12, 0, 12, 0, 7, 12, 7].forEach(function (k) { bass.push([R + k, .5]); }); });
    seq(tr, bass, bpm, { kind: 'tri', vol: .22, gate: .8 });
    var bar = 'K.h.S.h.K.hKS.h.'; drums(tr, bar + bar + bar + bar + bar + bar + bar + 'K.h.S.hSK.SSS.SC', bpm);
    return tr;
  }
  // 👹 เพลงจอมมาร
  function demon(bpm) {
    bpm = bpm || 112; var b = 60 / bpm, tr = buf(16 * b), ost = [];
    ['D2', 'D2', 'Bb1', 'A1'].forEach(function (r) { var R = m(r); [0, 0, 1, 0, 6, 0, 1, 0].forEach(function (k) { ost.push([R + k, .5]); }); });
    seq(tr, ost, bpm, { duty: .5, vol: .1, gate: .7 });
    seq(tr, ost.map(function (x) { return [x[0] + 12, x[1]]; }), bpm, { kind: 'tri', vol: .16, gate: .6 });
    seq(tr, [[m('D5'), 1.5], [m('G#4'), .5], [null, 2], [m('F5'), 1.5], [m('E5'), .5], [null, 2], [m('D5'), 1], [m('C#5'), 1], [m('A#4'), 2], [m('A4'), 4]], bpm, { duty: .125, vol: .09, vib: .012, rel: .2 });
    drums(tr, 'K...S..KK...S...K...S..KK...S...K...S..KK...S...K...S..KK...S...', bpm, 4, 0, 1.1);
    return tr;
  }
  function victory() {
    var bpm = 160, tr = buf(2.6), mel = [['C5', .25], ['E5', .25], ['G5', .25], ['C6', .75], ['A5', .5], ['B5', .5], ['C6', 2]].map(function (x) { return [m(x[0]), x[1]]; });
    seq(tr, mel, bpm, { duty: .25, vol: .14, vib: .008, rel: .3 }); seq(tr, mel.map(function (x) { return [x[0] - 12, x[1]]; }), bpm, { vol: .06, rel: .3 });
    seq(tr, [[m('C3'), 1.5], [m('F3'), .5], [m('G3'), .5], [m('C3'), 2]], bpm, { kind: 'tri', vol: .22, rel: .3 });
    drums(tr, 'K.S.K.S.KKSSC', bpm); return tr;
  }
  function fanfare() {
    var bpm = 132, b = 60 / bpm, tr = buf(6.5);
    seq(tr, [['D4', .5], ['A4', .5], ['D5', 1], ['C5', .5], ['D5', .5], ['E5', 1], ['F5', .75], ['E5', .25], ['D5', .5], ['C5', .5], ['D5', 2]].map(function (x) { return [m(x[0]), x[1]]; }), bpm, { duty: .25, vol: .12, rel: .12 });
    seq(tr, [['D2', 1], ['D2', 1], ['C2', 1], ['C2', 1], ['Bb1', 1], ['C2', 1], ['D2', 2]].map(function (x) { return [m(x[0]), x[1]]; }), bpm, { kind: 'tri', vol: .22, gate: .9 });
    return tr;
  }
  // 💥 เสียงเอฟเฟค
  var SFX = {
    swing: function () { var n = SR * .18, x = buf(.18), a = 0; for (var i = 0; i < n; i++) { a += .25 * (rnd() - a); x[i] = a * Math.sin(Math.PI * i / n) * .6; } return x; },
    hit: function () { var x = buf(.22), a = 0, ph = 0; for (var i = 0; i < x.length; i++) { var t = i / SR; a += .5 * (rnd() - a); ph += (300 - 220 * t / .22) / SR; x[i] = a * Math.exp(-t * 30) * .6 + Math.sin(2 * Math.PI * ph) * Math.exp(-t * 25) * .5; } return x; },
    hit_big: function () { var x = buf(.5), a = 0, ph = 0; for (var i = 0; i < x.length; i++) { var t = i / SR; a += .45 * (rnd() - a); ph += (200 - 160 * t / .5) / SR; x[i] = a * Math.exp(-t * 14) * .8 + Math.sin(2 * Math.PI * ph) * Math.exp(-t * 8) * .8; } return x; },
    hurt: function () { var x = buf(.25), ph = 0; for (var i = 0; i < x.length; i++) { var t = i / SR; ph = (ph + (520 - 340 * t / .25) / SR) % 1; x[i] = (ph < .5 ? .25 : -.25) * Math.exp(-t * 9); } return x; },
    kill: function () { var x = buf(.6); [660, 520, 390, 260].forEach(function (f, i) { tone(x, i * .09, f, .12, { vol: .14 }); }); var a = 0; for (var i = 0; i < x.length; i++) { a += .2 * (rnd() - a); x[i] += a * Math.exp(-i / SR * 5) * .2; } return x; },
    cutin: function () { var x = buf(.55), a = 0, ph = 0; for (var i = 0; i < x.length; i++) { var t = i / SR; a += .6 * (rnd() - a); ph = (ph + (300 + 1100 * t / .55) / SR) % 1; x[i] = a * Math.exp(-t * 5) * .5 + (ph < .25 ? .12 : -.12) * Math.exp(-t * 3); } return x; },
    thunder: function () { var x = buf(1.2), a = 0; for (var i = 0; i < x.length; i++) { var t = i / SR; a += .08 * (rnd() - a); x[i] = a * (Math.exp(-t * 3) + .6 * Math.exp(-Math.pow(t - .15, 2) * 200)) * 1.2; } return x; },
    laugh: function () { var x = buf(1.2); for (var i = 0; i < 5; i++) { tone(x, i * .2, 110 - i * 6, .16, { duty: .3, vol: .15, rel: .08 }); tone(x, i * .2, (110 - i * 6) * 1.5, .16, { vol: .08, rel: .08 }); } return lp(x, .3).map(function (v) { return v * 2; }); },
    alarm: function () { var x = buf(.5); tone(x, 0, 880, .12, { vol: .1 }); tone(x, .18, 880, .12, { vol: .1 }); return x; },
    holy: function () { var x = buf(1.4); [72, 76, 79, 84, 88, 91].forEach(function (n, i) { tone(x, i * .06, hz(n), .9, { kind: 'sin', vol: .08, a: .02, rel: .6 }); }); return x; },
    join: function () { var x = buf(.5); [79, 84, 88].forEach(function (n, i) { tone(x, i * .07, hz(n), .14, { duty: .25, vol: .12 }); }); return x; },
    whoosh: function () { var x = buf(.38), a = 0; for (var i = 0; i < x.length; i++) { var k = .02 + .33 * i / x.length; a += k * (rnd() - a); x[i] = a * Math.min(1, i / (SR * .25)) * .9; } return x; },
    impact: function () { var x = buf(.9), a = 0, ph = 0; for (var i = 0; i < x.length; i++) { var t = i / SR; ph += (110 - 78 * t / .9) / SR; a += .25 * (rnd() - a); x[i] = Math.sin(2 * Math.PI * ph) * Math.exp(-t * 5) * .9 + a * Math.exp(-t * 14) * .7 + (Math.sin(2 * Math.PI * 1180 * t) * Math.exp(-t * 6) + Math.sin(2 * Math.PI * 1720 * t) * Math.exp(-t * 8)) * .12; } return x; },
    shimmer: function () { var x = buf(1.2); [74, 78, 81, 86, 90, 93, 98].forEach(function (n, i) { tone(x, i * .07, hz(n), .35, { duty: .25, vol: .08, rel: .3 }); }); return x; },
    slam: function () { var x = buf(1.2), a = 0, ph = 0; [50, 57, 62, 66].forEach(function (n) { tone(x, 0, hz(n), 1.2, { vol: .07, s: 1, rel: 1 }); }); for (var i = 0; i < x.length; i++) { var t = i / SR; ph += (160 - 120 * t / 1.2) / SR; a += .4 * (rnd() - a); x[i] = x[i] * Math.exp(-t * 1.6) + (Math.sin(2 * Math.PI * ph) * Math.exp(-t * 4) + a * Math.exp(-t * 18) * .6) * .8; } return x; },
    step: function () { var x = buf(.06), a = 0; for (var i = 0; i < x.length; i++) { a += .3 * (rnd() - a); x[i] = a * Math.exp(-i / SR * 70) * .5; } return x; },
    blip: function () { var x = buf(.07); tone(x, 0, hz(88), .07, { duty: .25, vol: .12 }); return x; },
    card: function () { var x = buf(.5); [79, 83, 86].forEach(function (n, i) { tone(x, i * .06, hz(n), .3, { vol: .1, rel: .25 }); }); return x; },
    fanfare: fanfare
  };
  // 🎵 เพลงประจำฉาก (คีย์ / ความเร็ว)
  var SCENE = { '00_forest_ruins': [0, 146], '01_village': [3, 138], '02_crystal_cave': [-3, 140], '03_castle_court': [0, 150], '04_lava_lair': [-2, 162], '05_throne_hall': [-5, 144],
    '06_sky_rune': [5, 148], '07_dark_arena': [-4, 156], '08_demon_gate': [-7, 158], '09_burning_throne': [-1, 164], '10_holy_cathedral': [2, 132] };

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
    bgmGain = ctx.createGain(); bgmGain.gain.value = .5; bgmGain.connect(master); sfxGain = ctx.createGain(); sfxGain.gain.value = .9; sfxGain.connect(master);
    return ctx;
  }
  function toBuf(key, make) {
    if (cache[key]) return cache[key];
    var x = make(), peak = 0; for (var i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
    var b = ctx.createBuffer(1, x.length, SR), d = b.getChannelData(0), k = peak > 0 ? .9 / peak : 1; for (i = 0; i < x.length; i++) d[i] = x[i] * k;
    return (cache[key] = b);
  }
  var FQA = {
    unlock: function () { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume(); },
    get muted() { return muted; },
    setMute: function (v) { muted = !!v; try { localStorage.setItem('fq_mute', muted ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .05); },
    sfx: function (name, vol) {
      if (!ensure() || muted || !SFX[name]) return;
      var src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = toBuf('s_' + name, SFX[name]); g.gain.value = vol == null ? 1 : vol; src.connect(g); g.connect(sfxGain); src.start();
    },
    // bgm('battle', scene) · bgm('demon') · bgm(null) = หยุด
    bgm: function (kind, scene) {
      if (!ensure()) return;
      var key = kind ? kind + ':' + (scene || '') : '';
      if (key === curKey) return; curKey = key;
      var t = ctx.currentTime;
      if (cur) { var o = cur; o.g.gain.setTargetAtTime(0, t, .25); setTimeout(function () { try { o.src.stop(); } catch (e) {} }, 1500); cur = null; }
      if (!kind) return;
      var make = kind === 'demon' ? function () { return demon(); } : function () { var s = SCENE[scene] || [0, 150]; return battle(s[0], s[1]); };
      var src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = toBuf('b_' + key, make); src.loop = true;
      g.gain.value = 0; g.gain.setTargetAtTime(1, t, .4); src.connect(g); g.connect(bgmGain); src.start(); cur = { src: src, g: g };
    },
    jingle: function (name) {   // 🏆 เพลงชนะ / ฟานแฟร์ — ลดเพลงพื้นหลังชั่วคราว
      if (!ensure() || muted) return;
      var src = ctx.createBufferSource(); src.buffer = toBuf('j_' + name, name === 'victory' ? victory : fanfare); src.connect(sfxGain); src.start();
      bgmGain.gain.setTargetAtTime(.12, ctx.currentTime, .05); bgmGain.gain.setTargetAtTime(.5, ctx.currentTime + src.buffer.duration, .4);
    },
    duck: function (sec) { if (!ctx) return; bgmGain.gain.setTargetAtTime(.22, ctx.currentTime, .03); bgmGain.gain.setTargetAtTime(.5, ctx.currentTime + (sec || 1), .3); },
    suspend: function () { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume: function () { if (ctx && ctx.state === 'suspended') ctx.resume(); }
  };
  root.FQA = FQA;
})(this);
