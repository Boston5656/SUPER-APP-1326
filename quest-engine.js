/* =====================================================================
   quest-engine.js — ⚔️ FOCUS QUEST · ตัวแปลง "บิลจริง → เหตุการณ์ในเกม"
   ใช้ข้อมูลชุดเดียวกับแอป NOW (getNowData) · ไม่เขียนอะไรกลับ · ไม่มีข้อมูลลูกค้า

   กติกา (ตกลงกับบอสตัน 12 ธ.ค. 2026)
   • หัวหน้า (บอสรอง) = งานโฟกัส KPI · เลือดผูกยอดจริงทั้งเดือน · ตายเมื่อ % เดือน ≥ เป้า (ผ่าน) · ยอดตกต่ำกว่าเป้า = ฟื้น
   • ทะลุเป้า +5 ขึ้นไป = 🔥 ทีมเชียร์ฉลอง (crush)
   • ลูกน้อง = โควตางานโฟกัส "วันนี้" ที่ยังไม่ครบ (สูตรโควตาเดียวกับหน้า NOW)
   • บิลมีงานโฟกัส 1 งาน = ท่าพิเศษ · 2 งาน = FOCUS CRITICAL · 3+ งาน = ไม้ตาย (กวาดทั้งฉาก)
   • ตีลูกน้องของงานนั้นก่อน · โควตาวันนี้ครบแล้ว → ตีหัวหน้าของงานนั้น
   • มีคนช่วยเชียร์ (SaleData คอลัมน์ L) = ท่าคู่ duo · RAGE ขึ้นทั้งคู่
   • บิลเครื่องเปล่า = ศัตรูตีทั้งทีม −10 · เปล่าติดกัน 3 บิล = จอมมารโผล่ CRITICAL ทั้งทีม −30
   • ขายงานโฟกัสได้ = ตัวนับเครื่องเปล่ากลับ 0 + จอมมารถอย
   • RAGE: ขายงานโฟกัส +20 · โดนตีจากเครื่องเปล่า +15 · เต็ม 100 = ไม้ตายอัตโนมัติ แล้วกลับ 0
   • เลือดฮีโร่หมด = สลบ · ฟื้นเมื่อคนนั้นขายงานโฟกัสได้ · เลือด / RAGE เริ่มใหม่ทุกวัน
   • รางวัลทีม นับหัวตอน "ปิดเดือน" เท่านั้น: 6 น้ำอัดลม · 7 +ขนม · 8–9 KFC · 10–11 พิซซ่า
     ระหว่างเดือนโชว์ "ตอนนี้" + "Forecast ปิดเดือน"
   ===================================================================== */
(function (root) {
  'use strict';
  var R = {
    bareHit: 10, demonHit: 30, rageSale: 20, rageHit: 15, crushPlus: 5, demonAfter: 3, heroHp: 100,
    rewards: [{ n: 6, t: 'น้ำอัดลม' }, { n: 7, t: 'น้ำอัดลม + ขนม' }, { n: 8, t: 'KFC' }, { n: 10, t: 'พิซซ่า' }],
    bigBoss: 7, demonKing: 10
  };
  // 🗺️ งานโฟกัส → หัวหน้า + ฉาก (ชื่องานจับด้วยคำสำคัญ ตัวแรกที่ตรงชนะ)
  var BOSS = [
    { re: /STUDENT/, en: null, scene: '08_demon_gate', place: 'ประตูจอมมาร' },
    { re: /PVL.*PRODUCT|PRODUCT.*PVL/, en: null, scene: '01_village', place: 'หมู่บ้าน' },
    { re: /UFUND.*(IPHONE|APPLE)|IPHONE.*UFUND/, en: '08_SubBoss_Werewolf_Warlord', scene: '00_forest_ruins', place: 'ซากป่า' },
    { re: /UFUND/, en: '07_SubBoss_Vampire_Countess', scene: '05_throne_hall', place: 'ท้องพระโรง' },
    { re: /7CARE/, en: '04_SubBoss_Spider_Queen', scene: '02_crystal_cave', place: 'ถ้ำคริสตัล' },
    { re: /ULTRA/, en: '03_SubBoss_Lich_Necromancer', scene: '07_dark_arena', place: 'สังเวียนมืด' },
    { re: /SOCIAL/, en: '05_SubBoss_Blood_Shadow_Swordsman', scene: '09_burning_throne', place: 'ท้องพระโรงไฟลุก' },
    { re: /BRIGHT/, en: '09_SubBoss_Steam_Mecha_Golem', scene: '06_sky_rune', place: 'ลานเวทกลางฟ้า' },
    { re: /PVL/, en: '11_SubBoss_Fallen_Archangel', scene: '10_holy_cathedral', place: 'วิหารศักดิ์สิทธิ์' },
    { re: /SANDISK/, en: '02_SubBoss_Inferno_Dragon', scene: '04_lava_lair', place: 'ถ้ำลาวา' },
    { re: /SIM/, en: '01_SubBoss_Dark_General', scene: '03_castle_court', place: 'ลานปราสาท' }
  ];
  var MINION = ['01_Minion_Spiked_Slime', '02_Minion_Goblin_Scout', '04_Minion_Vampire_Bat', '09_Minion_Little_Imp', '08_Minion_Evil_Eyeball',
                '05_Minion_Shadow_Wolf', '03_Minion_Skeleton_Warrior', '10_Minion_Orc_Grunt', '11_Minion_Stone_Pebble_Golem', '07_Minion_Carnivorous_Plant'];
  var CLASSES = [['01_Warrior_Knight', 'อัศวิน'], ['02_Cleric_White_Mage', 'นักบวช'], ['03_Ninja_Thief', 'นินจา'], ['04_Mage_Elementalist', 'จอมเวท'],
                 ['05_Dragoon_Spearman', 'นักหอก'], ['06_Ranger_Archer', 'พราน'], ['07_Monk_Brawler', 'นักมวย'], ['08_Summoner', 'ผู้อัญเชิญ']];

  var norm = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9ก-๙]/g, ''); };
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // ชื่องานโฟกัสในบิล → งาน KPI ที่ตรงที่สุด (ตรงเป๊ะก่อน แล้วค่อยแบบมีคำซ้อน ยาวสุดชนะ)
  function matchJob(jobs, item, brand, kind) {
    var k = norm(item); if (!k) return null;
    var hit = jobs.filter(function (j) { return j.key === k; })[0]; if (hit) return hit;
    var bl = 0, C = [];
    jobs.forEach(function (j) { if (j.key.indexOf(k) !== -1 || k.indexOf(j.key) !== -1) { var l = Math.min(j.key.length, k.length); if (l > bl) { bl = l; C = [j]; } else if (l === bl) C.push(j); } });
    // ชื่อสลับคำ เช่น "GADGET CARE" (Check List) = "ULTRA CARE+ FOR GADGET" (งานโฟกัส) → คำในบิลอยู่ครบในชื่องาน
    if (!C.length) { var it = toks(item); if (it.length >= 2) C = jobs.filter(function (j) { var jt = toks(j.name); return it.every(function (w) { return jt.indexOf(w) !== -1; }); }); }
    if (C.length > 1) {   // เช่น "U-FUND" ตรงทั้ง UFUND SMARTPHONE / UFUND IPHONE / UFUND STUDENT → ดูแบรนด์เครื่องในบิล
      var apple = /APPLE|IPHONE|IPAD/.test(norm(brand)), stu = k.indexOf('STUDENT') !== -1;
      var D = C.filter(function (j) { return (j.key.indexOf('STUDENT') !== -1) === stu; }); if (D.length) C = D;
      D = C.filter(function (j) { return /IPHONE|APPLE/.test(j.key) === apple; }); if (D.length) C = D;
      // ULTRA CARE+ → ใบ Order Gadget = FOR GADGET · มือถือ = FOR ANDROID
      D = C.filter(function (j) { return (j.key.indexOf('GADGET') !== -1) === (kind === 'gadget'); }); if (D.length) C = D;
    }
    return C[0] || null;
  }
  // 🪪 คนเดียวกันหลายชื่อ (ชื่อ Check List / ชื่อเล่นในแอป / ชื่อตารางกะ) → รวมเป็นคนเดียว
  //   ใช้การจับคู่ที่ตั้งไว้ในแอป NOW (nowMap) + ชื่อเล่นบัญชี · ชื่อที่ขึ้นต้นเหมือนกันและยาวกว่ากัน 3 ตัวขึ้นไป (วุฒิ / วุฒิสุดเท่) = คนเดียวกัน
  function aliasBook(d) {
    var groups = [], cm = d.codeNick || {}, nm = d.nowMap || {}, people = (d.shift && d.shift.people) || [];
    (d.staffs || []).forEach(function (st) {
      var mp = nm[st.id] || {}, names = [st.nickname, cm[st.id], mp.emp].filter(Boolean);
      var P = mp.shift ? people.filter(function (p) { return String(p.header).toUpperCase() === String(mp.shift).toUpperCase(); })[0] : null;
      if (P) names = names.concat([P.name, P.header], P.keys || []);
      if (names.length) groups.push({ main: mp.emp || st.nickname || names[0], keys: names.map(norm).filter(Boolean) });
    });
    return groups;
  }
  function toks(s) { return String(s || '').toUpperCase().split(/[^A-Z0-9ก-๙]+/).filter(function (w) { return w.length >= 2 && w !== 'FOR'; }); }
  function prefixSame(a, b) { var x = norm(a), y = norm(b); if (!x || !y) return false; if (x === y) return true; var s = x.length < y.length ? x : y, l = s === x ? y : x; return s.length >= 2 && l.indexOf(s) === 0 && l.length - s.length >= 3; }
  function sameName(a, b) { var x = norm(a), y = norm(b); return !!x && !!y && (x === y || (x.length > 1 && y.length > 1 && (x.indexOf(y) !== -1 || y.indexOf(x) !== -1))); }

  // ⚖️ ปฏิทิน + น้ำหนักวัน (สูตรเดียวกับหน้า NOW)
  function calendar(d, now) {
    var h = d.header || {}, dt = h.date || {};
    var D = Number(dt.daysInMonth) || new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), dataDay = Number(dt.day) || now.getDate(), td = now.getDate();
    var Wr = Number((d.weights || {}).r) || 1.5, HOL = {}; (d.holidays || []).forEach(function (k) { HOL[k] = 1; });
    var Y = now.getFullYear(), Mo = now.getMonth();
    var wOf = function (i) { var x = new Date(Y, Mo, i), k = Y + '-' + ('0' + (Mo + 1)).slice(-2) + '-' + ('0' + i).slice(-2); return HOL[k] || x.getDay() === 0 || x.getDay() === 6 ? Wr : 1; };
    var Wleft = 0; for (var i = td; i <= D; i++) Wleft += wOf(i);
    return { D: D, dataDay: dataDay, td: td, wT: wOf(td), Wleft: Math.max(1e-9, Wleft), monthEnd: td >= D };
  }

  function build(d, opt) {
    opt = opt || {};
    var now = opt.now ? new Date(opt.now) : (d.now ? new Date(d.now) : new Date());
    var C = calendar(d, now);
    var feed = d.feed && d.feed.status === 'success' ? d.feed : { store: { ft: {} }, bills: [], list: [] };
    var daily = (d.daily || {}).focus || {};

    // ---------- 👑 หัวหน้า = งานโฟกัส KPI ----------
    var jobs = (d.focus || []).filter(function (f) { return f.kpi !== false && Number(f.target) > 0; }).map(function (f, i) {
      var t = Number(f.target) || 0, mon = Number(f.currentPer) || 0, cnt = Number(f.count) || 0, base = Number(f.base) || 0;
      var killAt = t, crushAt = t + R.crushPlus, projB = C.dataDay ? base / C.dataDay * C.D : base;
      var rem = Math.max(0, Math.ceil(t / 100 * projB - cnt - 1e-9)), per = rem ? Math.ceil(rem * C.wT / C.Wleft - 1e-9) : 0;
      // 🔮 Forecast: อัตรา 7 วันล่าสุด (ชิ้น ÷ ฐาน) × ฐานที่จะเข้ามาอีก
      var fd = daily[f.name] || {}, cc = (fd.c || []).slice(0, C.dataDay), bb = (fd.b || []).slice(0, C.dataDay), sc = 0, sb = 0;
      for (var k = Math.max(0, cc.length - 7); k < cc.length; k++) { sc += Number(cc[k]) || 0; sb += Number(bb[k]) || 0; }
      var rate = sb > 0 ? sc / sb : (base > 0 ? cnt / base : 0), fc = projB > 0 ? (cnt + rate * Math.max(0, projB - base)) / projB * 100 : mon;
      if (C.monthEnd) fc = mon;
      var map = BOSS.filter(function (b) { return b.re.test(norm(f.name)); })[0] || { en: null, scene: '01_village', place: 'ทุ่งกว้าง' };
      var dead = base > 0 && mon >= killAt;
      return { name: f.name, key: norm(f.name), target: t, killAt: killAt, crushAt: crushAt, crush: dead && mon >= crushAt, pct: Math.round(mon * 10) / 10, fc: Math.round(fc * 10) / 10, count: cnt, base: base,
        hp: dead ? 0 : clamp((killAt - mon) / killAt, 0.03, 1), dead: dead, fcDead: base > 0 && fc >= killAt,
        need: Math.max(0, Math.ceil(killAt / 100 * base - cnt - 1e-9)),   // ต้องทำเพิ่มอีกกี่ชิ้น หัวหน้าถึงจะตาย (นับจากฐานตอนนี้)
        quota: per, doneToday: 0, sprite: map.en, scene: map.scene, place: map.place, order: i };
    });
    var J = {}; jobs.forEach(function (j) { J[j.name] = j; });

    // ---------- ⚔️ ด่านปัจจุบัน = หัวหน้าที่ยังไม่ตาย และห่างจากจุดตายมากที่สุด ----------
    var alive = jobs.filter(function (j) { return !j.dead && j.base > 0; }).sort(function (a, b) { return b.hp - a.hp || a.order - b.order; });
    var stage = alive[0] || null;

    // ---------- 🧙 ฮีโร่ / คลาส ----------
    var classOf = function (name) {
      var o = (HC || {})[name]; if (o) return o;
      var hsh = hash(norm(name)), c = CLASSES[hsh % CLASSES.length];
      return { cls: c[0], job: c[1], sex: (hsh >> 8) % 2 ? 'female' : 'male' };
    };
    var heroes = {}, order = [], fresh = [], HC = null;
    function hero(name) {
      if (heroes[name]) return heroes[name];
      var c = classOf(name);
      order.push(name); fresh.push(name);
      return (heroes[name] = { name: name, cls: c.cls, job: c.job, sex: c.sex, hp: R.heroHp, rage: 0, ko: false, dmg: 0, bills: 0, focus: 0, assists: 0, bare: 0 });
    }

    // ---------- 🪪 ชื่อเดียวกันหลายแบบ → ชื่อเดียว (ชื่อที่ใช้บันทึกขายเป็นหลัก) ----------
    var book = aliasBook(d), emps = []; (feed.bills || []).forEach(function (b) { [b.emp, b.opener].forEach(function (n) { if (n && emps.indexOf(n) === -1) emps.push(n); }); });
    function canon(n) {
      n = String(n || '').trim(); if (!n) return n; var k = norm(n);
      for (var i = 0; i < book.length; i++) if (book[i].keys.indexOf(k) !== -1) return book[i].main;
      for (var e = 0; e < emps.length; e++) if (prefixSame(emps[e], n)) return emps[e];
      return n;
    }
    // ตัวละครที่ตั้งไว้ใต้ชื่อเล่นอื่น ก็ใช้ได้ (ชื่อตรงตัวมาก่อน)
    HC = {}; Object.keys(opt.heroClass || {}).forEach(function (k) { var c = canon(k); if (!HC[c] || k === c) HC[c] = opt.heroClass[k]; });
    // ---------- 📜 เล่นบิลวันนี้ตามเวลา (คนขาย = คนเปิด Order · ไม่มีใบ Order → พนักงานขายใน Check List) ----------
    var bills = (feed.bills || []).map(function (b) { return Object.assign({}, b, { emp: canon(b.opener || b.emp), rcv: canon(b.rcv), cheer: (b.cheer || []).map(canon) }); }), events = [], streak = 0, demon = false;
    // บันทึกเหตุการณ์ + คนที่เพิ่งเข้าร่วม + สถานะฮีโร่หลังเหตุการณ์ (ให้หน้าเกมเล่นย้อนหลังได้ตรง)
    function pushEv(ev) {
      if (fresh.length) { ev.join = fresh.slice(); fresh = []; }
      ev.after = {}; order.forEach(function (n) { var h = heroes[n]; ev.after[n] = { hp: h.hp, rage: h.rage, ko: h.ko }; });
      events.push(ev);
    }
    var quotaLeft = {}; jobs.forEach(function (j) { quotaLeft[j.name] = j.quota; });
    var dmgOf = function (b, k, mult) { return Math.round((800 + hash(b.id + ':' + k) % 700) * mult / 10) * 10; };
    var party = function () { return order.map(function (n) { return heroes[n]; }).filter(function (h) { return !h.ko; }); };
    function hitParty(amount, ev) {
      ev.hits = party().map(function (h) {
        h.hp = Math.max(0, h.hp - amount); h.rage = Math.min(100, h.rage + R.rageHit);
        if (h.hp === 0) h.ko = true;
        return { name: h.name, dmg: amount, ko: h.ko };
      });
    }
    function ultimate(h, b, why) {
      var targets = [];
      jobs.forEach(function (j) { if (quotaLeft[j.name] > 0) targets.push({ job: j.name, unit: 'minion' }); });
      if (stage) targets.push({ job: stage.name, unit: 'sub' });
      var dmg = dmgOf(b, 'ult' + h.name, 4.5); h.dmg += dmg; h.rage = 0;
      pushEv({ t: b.t, kind: 'ultimate', why: why, hero: h.name, targets: targets, dmg: dmg, bill: b.id });
    }
    bills.forEach(function (b) {
      var items = (b.items || []).filter(function (x) { return x && x.name; });
      var h = hero(b.emp); h.bills++;
      // 🙋 คนรับเคส (SaleData H) = มาช่วยทีมด้วย · บิลโฟกัส = ท่าคู่ · บิลเปล่า = ยืนรับดาเมจด้วยกัน
      var rcv = b.rcv && b.rcv !== b.emp && !/^(-|ไม่มี)$/.test(b.rcv) ? b.rcv : '';
      if (rcv) { var rh = hero(rcv); rh.cases = (rh.cases || 0) + 1; }
      if (!items.length) {
        // 💀 เครื่องเปล่า
        h.bare++; streak++;
        var ev = { t: b.t, kind: 'bare', hero: h.name, rcv: rcv, model: b.model, brand: b.brand, streak: streak, bill: b.id };
        hitParty(R.bareHit, ev); pushEv(ev);
        if (streak >= R.demonAfter) {
          demon = true; streak = 0;
          var dv = { t: b.t, kind: 'demon', bill: b.id }; hitParty(R.demonHit, dv); pushEv(dv);
        }
        return;
      }
      // ✨ ขายติดงานโฟกัส
      var revive = h.ko; if (h.ko) { h.ko = false; h.hp = Math.round(R.heroHp / 2); }
      var hitJobs = [], seen = {};
      items.forEach(function (x) {
        var j = matchJob(jobs, x.name, b.brand, b.kind), key = j ? j.name : x.name;
        if (seen[key]) { seen[key].qty += x.qty || 1; return; }
        seen[key] = { job: j ? j.name : null, item: x.name, qty: x.qty || 1 }; hitJobs.push(seen[key]);
      });
      var n = hitJobs.length, kind = n >= 3 ? 'ultimate' : n === 2 ? 'critical' : 'special';
      var targets = hitJobs.map(function (x) {
        if (!x.job) return { item: x.item, job: null, unit: stage ? 'sub' : 'none', on: stage ? stage.name : null, qty: x.qty };
        var unit = quotaLeft[x.job] > 0 ? 'minion' : 'sub';
        quotaLeft[x.job] = Math.max(0, quotaLeft[x.job] - x.qty); J[x.job].doneToday += x.qty;
        return { item: x.item, job: x.job, unit: unit, on: x.job, qty: x.qty, minionDown: unit === 'minion' && quotaLeft[x.job] === 0 };
      });
      var cheer = (b.cheer || []).filter(function (c, i, a) { return c && c !== b.emp && a.indexOf(c) === i; });
      if (rcv && cheer.indexOf(rcv) === -1) cheer.push(rcv);
      var helpers = cheer.map(function (c) { var hh = hero(c); hh.assists++; hh.rage = Math.min(100, hh.rage + R.rageSale); if (hh.ko) { hh.ko = false; hh.hp = Math.round(R.heroHp / 2); } return hh.name; });
      var mult = kind === 'ultimate' ? 4 : kind === 'critical' ? 2.2 : 1, dmg = dmgOf(b, 'hit', mult) * (helpers.length ? 1.3 : 1);
      dmg = Math.round(dmg / 10) * 10;
      h.focus += n; h.rage = Math.min(100, h.rage + R.rageSale);
      if (helpers.length) { var share = Math.round(dmg / (helpers.length + 1) / 10) * 10; h.dmg += dmg - share * helpers.length; helpers.forEach(function (n2) { heroes[n2].dmg += share; }); }
      else h.dmg += dmg;
      var ev2 = { t: b.t, kind: kind, hero: h.name, duo: helpers, rcv: rcv, revive: revive, targets: targets, dmg: dmg, model: b.model, brand: b.brand, bill: b.id };
      if (demon) { ev2.demonFlee = true; demon = false; }
      streak = 0; pushEv(ev2);
      // 🔥 RAGE เต็ม → ไม้ตายอัตโนมัติ (คนขาย แล้วค่อยคนช่วยเชียร์)
      [h.name].concat(helpers).forEach(function (nm) { var x = heroes[nm]; if (x.rage >= 100 && !x.ko) ultimate(x, b, 'rage'); });
    });
    // โดนตีจากเครื่องเปล่าจน RAGE เต็ม → ปล่อยตอนบิลโฟกัสถัดไปของคนนั้น (สลบอยู่ปล่อยไม่ได้) · ค้างไว้โชว์เกจเต็ม

    // ---------- 👹 ลูกน้องวันนี้ (โควตาที่ยังไม่ครบ) ----------
    var minions = jobs.filter(function (j) { return j.quota > 0; }).map(function (j, i) {
      var left = quotaLeft[j.name];
      return { job: j.name, sprite: MINION[(hash(j.key) % MINION.length)], quota: j.quota, done: j.quota - left, left: left, hp: j.quota ? left / j.quota : 0, dead: left === 0 };
    });

    // ---------- ⏳ รอสมทบ = เข้ากะวันนี้ แต่ยังไม่มีบิล ----------
    var waiting = [];
    try {
      var sh = d.shift; if (sh && sh.people) sh.people.forEach(function (p) {
        if ((p.duty || [])[C.td - 1] !== 1) return;
        var nm = canon(p.name), keys = [p.name, p.header].concat(p.keys || []).map(canon);
        if (order.some(function (h) { return h === nm || keys.indexOf(h) !== -1; })) return;
        if (waiting.some(function (w) { return w.name === nm; })) return;
        waiting.push({ name: nm, group: p.group, brand: p.brand || '' });
      });
    } catch (e) {}

    // ---------- 🎁 รางวัลทีม (จ่ายจริงตอนปิดเดือน) ----------
    var nowDead = jobs.filter(function (j) { return j.dead; }).length, fcDead = jobs.filter(function (j) { return j.fcDead; }).length;
    var tier = function (n) { var r = null; R.rewards.forEach(function (x) { if (n >= x.n) r = x; }); return r; };
    var nextT = function (n) { return R.rewards.filter(function (x) { return x.n > n; })[0] || null; };

    return {
      at: now.toISOString(), day: C.td, daysInMonth: C.D, monthEnd: C.monthEnd,
      heads: { total: jobs.length, dead: nowDead, forecast: fcDead, bigBossDead: nowDead >= R.bigBoss, demonKingDead: nowDead >= R.demonKing },
      reward: { now: tier(nowDead), forecast: tier(fcDead), next: nextT(nowDead), paidAt: 'ปิดเดือน', ladder: R.rewards },
      stage: stage ? { job: stage.name, sprite: stage.sprite, scene: stage.scene, place: stage.place } : null,
      bosses: jobs, minions: minions, demon: { present: demon, streak: streak, at: R.demonAfter },
      heroes: order.map(function (n) { return heroes[n]; }), waiting: waiting, events: events, rules: R
    };
  }

  var FQ = { build: build, rules: R, BOSS: BOSS, CLASSES: CLASSES, norm: norm, prefixSame: prefixSame };
  if (typeof module !== 'undefined' && module.exports) module.exports = FQ; else root.FQ = FQ;
})(this);
