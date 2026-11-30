/* ============================================================
   신화 랜덤 디펜스 · MYTHIC RANDOM DEFENSE
   웹 프로토타입 엔진 (Canvas 2D + WebAudio)
   ============================================================ */
(function () {
  'use strict';

  const W = 1600, H = 900;
  const FIELD = { x: 280, y: 238, w: 1040, h: 478 };
  const TRACK = { x0: 176, y0: 222, x1: 1424, y1: 756, r: 150 };
  const COLS = 7, ROWS = 3;
  const ALIVE_CAP = 40;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });

  /* ------------------------------------------------------------
     assets
     ------------------------------------------------------------ */
  const ASSETS = { arena: 'assets/arena.webp', skeleton: 'assets/enemy_skeleton.webp', brute: 'assets/enemy_skeleton_brute.webp' };
  const SPRITES = (window.spriteList ? window.spriteList() : []);
  SPRITES.forEach(k => { ASSETS[k] = 'assets/art/' + k + '.webp'; });

  const IMG = {};
  let assetsReady = false;
  let assetsFailed = false;
  let loadProgress = 0;

  function loadAssets() {
    const keys = Object.keys(ASSETS);
    let left = keys.length;
    const total = keys.length;
    keys.forEach(k => {
      const img = new Image();
      img.onload = () => {
        IMG[k] = img;
        loadProgress = Math.round((total - left + 1) / total * 100);
        if (--left === 0) { assetsReady = true; buildBackdrop(); }
      };
      img.onerror = () => {
        assetsFailed = true;
        loadProgress = Math.round((total - left + 1) / total * 100);
        if (--left === 0) { assetsReady = true; buildBackdrop(); }
      };
      img.src = ASSETS[k];
    });
  }
  function progress() { return loadProgress; }

  /* ---- attack frames (4~6단계 전용 3프레임 시트) : 필요할 때만 내려받는다 ---- */
  const FRAME_KEYS = {};
  function preloadFrames(family, level) {
    const keys = window.atkFrames ? window.atkFrames(family, level) : null;
    if (!keys) return null;
    keys.forEach(k => {
      if (IMG[k] || FRAME_KEYS[k]) return;
      FRAME_KEYS[k] = true;
      const img = new Image();
      img.onload = () => { IMG[k] = img; };
      img.onerror = () => {};
      img.src = 'assets/art/' + k + '.webp';
    });
    return keys;
  }
  function framesReady(keys) {
    if (!keys) return false;
    for (const k of keys) if (!IMG[k]) return false;
    return true;
  }

  /* ------------------------------------------------------------
     hero / enemy data
     ------------------------------------------------------------ */
  const GODS = window.GODS || {};
  const FAMILIES = window.FAMILIES || [];
  const STAGE_MUL = window.STAGE_MUL || [0, 1, 1.7, 2.9, 5, 8.5, 14];
  const TIER_LABEL = ['', '1단계', '2단계', '3단계', '4단계', '5단계', '6단계'];

  const ENEMIES = {
    skeleton: { img: 'skeleton', hpMul: 1, speed: 46, gold: 3, h: 72, w: 46, dmgShake: 1 },
    brute: { img: 'brute', hpMul: 2.9, speed: 36, gold: 7, h: 88, w: 56, dmgShake: 2 },
  };
  (window.BOSSES || []).forEach((b, i) => {
    ENEMIES[b.key] = {
      img: 'boss_' + b.key, hpMul: 15 + i * 0.9, speed: 25 + (i % 4) * 2,
      gold: 90 + i * 5, h: 168 + (i % 3) * 12, w: 112, boss: true, name: b.name
    };
  });

  /* ------------------------------------------------------------
     path
     ------------------------------------------------------------ */
  function buildPath() {
    const { x0, y0, x1, y1, r } = TRACK;
    const pts = [];
    const step = 3;
    const push = (x, y) => pts.push({ x, y });
    const line = (ax, ay, bx, by) => {
      const d = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.round(d / step));
      for (let i = 0; i < n; i++) push(ax + (bx - ax) * i / n, ay + (by - ay) * i / n);
    };
    const arc = (cx, cy, rad, a0, a1) => {
      const d = Math.abs(a1 - a0) * rad;
      const n = Math.max(2, Math.round(d / step));
      for (let i = 0; i < n; i++) {
        const a = a0 + (a1 - a0) * i / n;
        push(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
    };
    line(x0 + r, y0, x1 - r, y0);
    arc(x1 - r, y0 + r, r, -Math.PI / 2, 0);
    line(x1, y0 + r, x1, y1 - r);
    arc(x1 - r, y1 - r, r, 0, Math.PI / 2);
    line(x1 - r, y1, x0 + r, y1);
    arc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI);
    line(x0, y1 - r, x0, y0 + r);
    arc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);

    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      pts[i].d = total;
    }
    // rotate so the spawn portal (and t=0) sits clear of the top-left info card
    const startIdx = Math.round(pts.length * 0.055);
    const rotated = pts.slice(startIdx).concat(pts.slice(0, startIdx));
    let acc = 0;
    for (let i = 0; i < rotated.length; i++) {
      if (i > 0) acc += Math.hypot(rotated[i].x - rotated[i - 1].x, rotated[i].y - rotated[i - 1].y);
      rotated[i].d = acc;
    }
    return { pts: rotated, total: acc };
  }
  const PATH = buildPath();

  function pathAt(t) {
    // t in [0,1) -> point + tangent angle
    let d = ((t % 1) + 1) % 1 * PATH.total;
    const pts = PATH.pts;
    let lo = 0, hi = pts.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].d < d) lo = mid; else hi = mid;
    }
    const a = pts[lo], b = pts[hi];
    const seg = Math.max(0.0001, b.d - a.d);
    const f = (d - a.d) / seg;
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      ang: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }

  /* ------------------------------------------------------------
     slots
     ------------------------------------------------------------ */
  const SLOT_W = (FIELD.w - 56) / COLS;
  const SLOT_H = (FIELD.h - 48) / ROWS;
  const SLOTS = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      SLOTS.push({
        i: r * COLS + c, c, r,
        x: FIELD.x + 28 + SLOT_W * (c + 0.5),
        y: FIELD.y + 30 + SLOT_H * (r + 0.78),
        unit: null
      });
    }
  }

  /* ------------------------------------------------------------
     state
     ------------------------------------------------------------ */
  const game = {
    phase: 'idle',          // idle | playing | paused | result
    time: 0,
    gold: 520,
    chapter: 1,
    wave: 1,
    waveState: 'countdown', // countdown | spawning | clearing
    countdown: 9,
    waveElapsed: 0,
    spawnQueue: [],
    spawnIdx: 0,
    enemies: [], units: [], projectiles: [], effects: [], particles: [], floaters: [],
    alive: 0, cap: ALIVE_CAP,
    kills: 0, bestLevel: 1,
    speed: 1,
    oddsLvl: 1, summonCost: 100, oddsCost: 320,
    selected: null, drag: null, hoverSlot: null,
    shake: 0, flashRed: 0,
    boss: null, bossMax: 1,
    summonAnim: 0, summonCooldown: 0,
    result: null,
    paused: false,
    passiveAcc: 0
  };

  const CHAPTERS = [
    { num: 'I', name: '올림포스 신전' },
    { num: 'II', name: '망자의 성소' },
    { num: 'III', name: '타르타로스 심연' },
    { num: 'IV', name: '아스가르드 성역' },
    { num: 'V', name: '별의 신전' }
  ];
  function chapterBossKey() {
    const list = window.BOSSES || [{ key: 'minotaur' }];
    return list[(game.chapter - 1) % list.length].key;
  }

  /* ------------------------------------------------------------
     helpers
     ------------------------------------------------------------ */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

  let idc = 1;
  const nextId = () => idc++;

  function fmt(n) { return n.toLocaleString('en-US'); }

  /* ------------------------------------------------------------
     audio shims
     ------------------------------------------------------------ */
  const A = window.AudioEngine || { init() {}, resume() {}, setMuted() {}, click() {}, summon() {}, merge() {}, mythic() {}, slash() {}, arrow() {}, spear() {}, thunder() {}, hit() {}, death() {}, coin() {}, boss() {}, wave() {}, victory() {}, defeat() {}, upgrade() {} };

  /* ------------------------------------------------------------
     UI bridge
     ------------------------------------------------------------ */
  const UI = () => window.UI || {};
  function toast(msg) { const u = UI(); if (u.toast) u.toast(msg); }
  function banner(txt) { const u = UI(); if (u.banner) u.banner(txt); }

  /* ------------------------------------------------------------
     floating text & particles
     ------------------------------------------------------------ */
  function floater(x, y, text, color, size, crit) {
    game.floaters.push({ x, y, text, color: color || '#ffe9b0', size: size || 26, life: 0.95, max: 0.95, vy: -78, crit: !!crit });
  }

  function burst(x, y, n, color, speed, opts) {
    opts = opts || {};
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.35, speed);
      game.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - (opts.lift || 0),
        life: rand(0.28, 0.62) * (opts.lifeMul || 1),
        max: 0.7,
        size: rand(2, 5) * (opts.sizeMul || 1),
        color,
        grav: opts.grav == null ? 380 : opts.grav,
        glow: opts.glow !== false
      });
    }
  }

  function ring(x, y, color, r0, r1, life, w) {
    game.effects.push({ kind: 'ring', x, y, color, r0, r1, life, max: life, w: w || 4 });
  }

  /* ------------------------------------------------------------
     summoning
     ------------------------------------------------------------ */
  function odds() {
    const l = game.oddsLvl - 1;
    return [0.78 - 0.055 * l, 0.20 + 0.03 * l, 0.02 + 0.025 * l]; // [1단계, 2단계, 3단계]
  }

  function rollLevel() {
    const o = odds();
    const r = Math.random();
    if (r < o[2]) return 3;
    if (r < o[2] + o[1]) return 2;
    return 1;
  }

  function freeSlotNear(x, y) {
    let best = null, bestD = Infinity;
    for (const s of SLOTS) {
      if (s.unit) continue;
      const d = dist2(s.x, s.y, x == null ? W / 2 : x, y == null ? H / 2 : y) + rand(0, 22000);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function makeUnit(family, level, slot) {
    const def = window.buildDef(family, level);
    return {
      id: nextId(), family, level, def, slot,
      x: slot.x, y: slot.y, tx: slot.x, ty: slot.y,
      cd: rand(0.05, 0.4),
      bob: rand(0, Math.PI * 2),
      facing: 1,
      attack: 0, flash: 0, spawnT: 0.45,
      atk: null, atkDur: 0,
      frames: preloadFrames(family, level),
      kills: 0, merging: 0
    };
  }

  /* 공격 모션 타임라인: 준비 → 방출 → 복귀 */
  const ATK_PREP = 0.30, ATK_REL = 0.54;
  function atkPhase(u) {
    if (!u.atk) return null;
    const p = u.atk.t / u.atk.dur;
    return {
      p,
      stage: p < ATK_PREP ? 'prepare' : p < ATK_REL ? 'release' : 'recover',
      k: p < ATK_PREP ? p / ATK_PREP
        : p < ATK_REL ? (p - ATK_PREP) / (ATK_REL - ATK_PREP)
          : (p - ATK_REL) / (1 - ATK_REL)
    };
  }

  function summon(type) {
    if (game.phase !== 'playing') return false;
    if (game.gold < game.summonCost) { toast('골드가 부족합니다'); return false; }
    const slot = freeSlotNear();
    if (!slot) { toast('필드에 자리가 없습니다'); return false; }
    game.gold -= game.summonCost;
    const lvl = rollLevel();
    const fam = type || pick(FAMILIES);
    const u = makeUnit(fam, lvl, slot);
    slot.unit = u;
    game.units.push(u);
    game.bestLevel = Math.max(game.bestLevel, lvl);
    game.summonAnim = 0.5;
    A.summon();
    ring(slot.x, slot.y - 10, lvl >= 3 ? '#ffd98a' : '#8fd8ff', 10, lvl >= 3 ? 108 : 82, 0.6, 5);
    burst(slot.x, slot.y - 40, lvl >= 3 ? 26 : 16, lvl >= 3 ? '#ffe3a0' : '#bfeaff', 300, { grav: -40 });
    if (lvl >= 3) {
      banner('영웅 소환');
      game.shake = Math.min(game.shake + 6, 14);
    }
    UI().flashSummon && UI().flashSummon(lvl);
    return true;
  }

  function mergeUnits(a, b) {
    // a is dragged onto b
    if (!a || !b || a === b) return false;
    if (a.family !== b.family) { toast('같은 신의 인연끼리만 합성됩니다'); return false; }
    if (a.level !== b.level) { toast('같은 단계끼리만 합성됩니다'); return false; }
    if (b.level >= 6) { toast('이미 최종 진화 단계입니다'); return false; }

    const newLevel = b.level + 1;
    b.level = newLevel;
    b.def = window.buildDef(b.family, newLevel);
    b.frames = preloadFrames(b.family, newLevel);
    b.cd = Math.min(b.cd, 0.2);
    b.merging = 0.55;
    b.flash = 1;
    a.slot.unit = null;
    game.units = game.units.filter(u => u !== a);
    game.bestLevel = Math.max(game.bestLevel, newLevel);

    const big = newLevel >= 5;
    ring(b.x, b.y - 20, big ? '#fff2c0' : '#ffe08a', 20, big ? 240 : 130, 0.75, big ? 10 : 6);
    burst(b.x, b.y - 70, big ? 64 : 24, big ? '#ffe9a8' : '#ffd98a', big ? 560 : 320, { grav: -60, lifeMul: 1.3 });

    if (newLevel >= 5) {
      banner(newLevel === 6 ? '최종 진화' : '신격 각성');
      game.shake = 22;
      A.mythic();
      floater(b.x, b.y - 160, b.def.stageTitle, '#fff4c0', 40, true);
    } else {
      A.merge();
      floater(b.x, b.y - 130, newLevel + '단계', '#ffe6a0', 34, true);
      game.shake = Math.min(game.shake + 8, 16);
    }
    game.effects.push({ kind: 'pillar', x: b.x, y: b.y, life: 0.65, max: 0.65, color: big ? '#ffe9a8' : '#ffd98a' });
    game.selected = b;
    UI().showUnit && UI().showUnit(b);
    return true;
  }

  function sellUnit(u) {
    if (!u) return;
    const val = Math.round(100 * Math.pow(2, u.level - 1) * 0.6);
    game.gold += val;
    u.slot.unit = null;
    game.units = game.units.filter(x => x !== u);
    if (game.selected === u) { game.selected = null; UI().hideUnit && UI().hideUnit(); }
    A.coin();
    floater(u.x, u.y - 90, '+' + fmt(val), '#ffd98a', 30, true);
    ring(u.x, u.y - 20, '#ffd98a', 8, 70, 0.4, 3);
    toast('영웅을 판매했습니다 (+' + fmt(val) + 'G)');
  }

  /* ------------------------------------------------------------
     재료 조합 (레시피 패널)
     ------------------------------------------------------------ */
  function inventory() {
    const inv = {};
    for (const f of FAMILIES) inv[f] = [0, 0, 0, 0, 0, 0, 0];
    for (const u of game.units) {
      if (!inv[u.family]) inv[u.family] = [0, 0, 0, 0, 0, 0, 0];
      inv[u.family][u.level] = (inv[u.family][u.level] || 0) + 1;
    }
    return inv;
  }

  function craftInfo(family, level) {
    const rc = window.recipeOf ? window.recipeOf(family, level) : null;
    if (!rc) return null;
    const inv = inventory()[family] || [0, 0, 0, 0, 0, 0, 0];
    const parts = rc.parts.map(p => ({
      level: p.level, count: p.count, note: p.note, name: p.name,
      have: inv[p.level] || 0, need: p.count,
      ok: (inv[p.level] || 0) >= p.count
    }));
    const free = SLOTS.some(s => !s.unit);
    return {
      family, level, name: rc.name, cards: rc.cards, parts, free,
      ok: parts.every(p => p.ok) && free
    };
  }

  function craft(family, level) {
    if (game.phase !== 'playing') { toast('전투 중에만 조합할 수 있습니다'); return false; }
    const info = craftInfo(family, level);
    if (!info) return false;
    const missing = info.parts.filter(p => !p.ok);
    if (missing.length) {
      toast('재료 부족 · ' + missing.map(p => p.note + ' ' + p.have + '/' + p.need).join(' · '));
      return false;
    }
    const slot = SLOTS.find(s => !s.unit);
    if (!slot) { toast('필드에 자리가 없습니다'); return false; }

    for (const p of info.parts) {
      let need = p.count;
      for (let i = game.units.length - 1; i >= 0 && need > 0; i--) {
        const u = game.units[i];
        if (u.family !== family || u.level !== p.level) continue;
        if (u.slot) u.slot.unit = null;
        game.units.splice(i, 1);
        if (game.selected === u) { game.selected = null; UI().hideUnit && UI().hideUnit(); }
        need--;
      }
    }

    const nu = makeUnit(family, level, slot);
    nu.spawnT = 0;
    nu.merging = 0.55;
    nu.flash = 1;
    slot.unit = nu;
    game.units.push(nu);
    game.bestLevel = Math.max(game.bestLevel, level);

    const big = level >= 5;
    ring(slot.x, slot.y - 20, big ? '#fff2c0' : '#ffe08a', 20, big ? 240 : 140, 0.75, big ? 10 : 6);
    burst(slot.x, slot.y - 70, big ? 64 : 28, big ? '#ffe9a8' : '#ffd98a', big ? 560 : 340, { grav: -60, lifeMul: 1.3 });
    game.effects.push({ kind: 'pillar', x: slot.x, y: slot.y, life: 0.65, max: 0.65, color: big ? '#ffe9a8' : '#ffd98a' });
    if (big) {
      banner(level === 6 ? '최종 진화' : '신격 각성');
      game.shake = 22;
      A.mythic();
    } else {
      A.merge();
      game.shake = Math.min(game.shake + 8, 16);
    }
    floater(slot.x, slot.y - 150, nu.def.stageTitle, big ? '#fff4c0' : '#ffe6a0', big ? 40 : 32, true);
    game.selected = nu;
    UI().showUnit && UI().showUnit(nu);
    toast(nu.def.stageTitle + ' 조합 완료');
    UI().recipeRefresh && UI().recipeRefresh();
    return true;
  }

  // 가능한 한 가장 높은 단계까지 반복 조합
  function autoCraft(family) {
    let made = 0;
    for (let guard = 0; guard < 40; guard++) {
      let picked = 0;
      for (let lv = 6; lv >= 2; lv--) {
        const info = craftInfo(family, lv);
        if (info && info.ok) { picked = lv; break; }
      }
      if (!picked) break;
      if (!craft(family, picked)) break;
      made++;
    }
    return made;
  }

  /* ------------------------------------------------------------
     waves
     ------------------------------------------------------------ */
  function chapterInfo() { return CHAPTERS[(game.chapter - 1) % CHAPTERS.length]; }
  function chapterBossDef() { return ENEMIES[chapterBossKey()] || ENEMIES.skeleton; }

  function buildWave(wave) {
    const ch = chapterInfo();
    const isBoss = wave % 5 === 0;
    const chapterMul = 1 + (game.chapter - 1) * 2.4;
    const baseHp = 62 * Math.pow(1.185, wave - 1) * chapterMul;
    const count = Math.min(10 + Math.floor(wave * 1.8), 34);
    const interval = Math.max(0.42, 1.12 - wave * 0.032);
    const queue = [];
    for (let i = 0; i < count; i++) {
      const isBrute = wave >= 3 && i % 4 === 3;
      queue.push({ type: isBrute ? 'brute' : 'skeleton', t: i * interval, hp: baseHp * (isBrute ? 2.9 : 1) });
    }
    if (isBoss) {
      const bk = chapterBossKey();
      const bdef = ENEMIES[bk];
      queue.push({ type: bk, t: count * interval * 0.6, hp: baseHp * (bdef ? bdef.hpMul : 17), boss: true });
    }
    queue.sort((a, b) => a.t - b.t);
    return queue;
  }

  function startWave() {
    game.waveState = 'spawning';
    game.waveElapsed = 0;
    game.spawnQueue = buildWave(game.wave);
    game.spawnIdx = 0;
    const isBoss = game.wave % 5 === 0;
    A.wave();
    banner('WAVE ' + game.wave);
    if (isBoss) {
      setTimeout(() => { if (game.phase === 'playing') { banner('BOSS'); A.boss(); game.shake = 16; } }, 1200);
    }
  }

  function spawnEnemy(item) {
    const def = ENEMIES[item.type];
    const e = {
      id: nextId(), type: item.type, def,
      maxHp: item.hp, hp: item.hp,
      t: 0, speed: def.speed * rand(0.94, 1.06),
      x: 0, y: 0, ang: 0,
      h: def.h, w: def.w,
      flash: 0, boss: !!def.boss, born: 0.35,
      slow: 0
    };
    const p = pathAt(0);
    e.x = p.x; e.y = p.y; e.ang = p.ang;
    game.enemies.push(e);
    if (e.boss) {
      game.boss = e; game.bossMax = e.maxHp;
      ring(e.x, e.y - 40, '#ff8a6a', 20, 220, 0.9, 8);
      burst(e.x, e.y - 60, 40, '#ff9a6a', 380, { grav: -80 });
    } else {
      ring(e.x, e.y - 20, '#9d7bff', 8, 52, 0.45, 3);
    }
  }

  function waveTick(dt) {
    if (game.waveState === 'countdown') {
      game.countdown -= dt;
      if (game.countdown <= 0) startWave();
      return;
    }
    if (game.waveState === 'spawning') {
      game.waveElapsed += dt;
      while (game.spawnIdx < game.spawnQueue.length && game.spawnQueue[game.spawnIdx].t <= game.waveElapsed) {
        spawnEnemy(game.spawnQueue[game.spawnIdx]);
        game.spawnIdx++;
      }
      if (game.spawnIdx >= game.spawnQueue.length) game.waveState = 'clearing';
    }
    if (game.waveState === 'clearing' && game.enemies.length === 0) {
      const wasBoss = game.wave % 5 === 0;
      game.gold += 24 + game.wave * 6;
      if (wasBoss) {
        victory();
      } else {
        game.wave++;
        game.waveState = 'countdown';
        game.countdown = 6;
        toast('웨이브 클리어 · 골드 +' + fmt(24 + (game.wave - 1) * 6));
      }
    }
  }

  function victory() {
    game.phase = 'result';
    game.result = 'victory';
    A.victory();
    game.gold += 400;
    UI().showResult && UI().showResult({
      win: true, chapter: game.chapter, wave: game.wave,
      kills: game.kills, best: game.bestLevel
    });
  }

  function defeat() {
    if (game.phase !== 'playing') return;
    game.phase = 'result';
    game.result = 'defeat';
    A.defeat();
    UI().showResult && UI().showResult({
      win: false, chapter: game.chapter, wave: game.wave,
      kills: game.kills, best: game.bestLevel
    });
  }

  function nextChapter() {
    game.chapter++;
    game.wave = 1;
    game.waveState = 'countdown';
    game.countdown = 10;
    game.enemies.length = 0;
    game.projectiles.length = 0;
    game.effects.length = 0;
    game.particles.length = 0;
    game.floaters.length = 0;
    game.boss = null;
    game.gold += 300;
    game.phase = 'playing';
    UI().hideResult && UI().hideResult();
    banner('CHAPTER ' + chapterInfo().num);
  }

  function restart() {
    game.phase = 'playing';
    game.gold = 520;
    game.chapter = 1;
    game.wave = 1;
    game.waveState = 'countdown';
    game.countdown = 9;
    game.enemies.length = 0;
    game.units.length = 0;
    game.projectiles.length = 0;
    game.effects.length = 0;
    game.particles.length = 0;
    game.floaters.length = 0;
    game.kills = 0; game.bestLevel = 1; game.boss = null;
    game.oddsLvl = 1; game.oddsCost = 320;
    game.selected = null;
    SLOTS.forEach(s => s.unit = null);
    UI().hideUnit && UI().hideUnit();
    UI().hideResult && UI().hideResult();
  }

  /* ------------------------------------------------------------
     combat
     ------------------------------------------------------------ */
  function enemiesInRange(u, range) {
    const out = [];
    const r2 = range * range;
    for (const e of game.enemies) {
      if (dist2(u.x, u.y - 30, e.x, e.y - e.h * 0.3) <= r2) out.push(e);
    }
    return out;
  }

  function pickTarget(u) {
    const list = enemiesInRange(u, u.def.range[u.level]);
    if (!list.length) return null;
    let best = null, bt = -1;
    for (const e of list) {
      // furthest along the track first
      if (e.t > bt) { bt = e.t; best = e; }
    }
    return best;
  }

  function heroDmg(u) {
    return u.def.dmg[u.level];
  }

  function dealDamage(e, dmg, u, crit) {
    if (!e || e.hp <= 0) return;
    e.hp -= dmg;
    e.flash = 0.14;
    const hy = e.y - e.h * 0.72;
    floater(e.x + rand(-12, 12), hy, String(Math.round(dmg)), crit ? '#fff3b0' : '#ffffff', crit ? 34 : 24, crit);
    burst(e.x, hy + 8, crit ? 12 : 6, '#ffe4a0', 220, { grav: 260, sizeMul: crit ? 1.3 : 0.9 });
    if (u) u.kills++;
    if (e.hp <= 0) killEnemy(e, u);
  }

  function killEnemy(e, u) {
    const i = game.enemies.indexOf(e);
    if (i < 0) return;
    game.enemies.splice(i, 1);
    game.kills++;
    const g = Math.round(e.def.gold * (e.boss ? 1 : 1));
    game.gold += g;
    if (e.boss) {
      game.boss = null;
      game.shake = 26;
      ring(e.x, e.y - 40, '#ffcf7a', 20, 320, 1.0, 10);
      burst(e.x, e.y - 70, 70, '#ffc46a', 520, { grav: 160, lifeMul: 1.5 });
      A.death();
      A.coin();
      floater(e.x, e.y - 140, '+' + fmt(g), '#ffe08a', 40, true);
      banner('BOSS DOWN');
      // clear remaining adds after boss falls
      setTimeout(() => {
        if (game.phase === 'playing') {
          game.enemies.forEach(en => { if (!en.boss) { en.hp = 0; } });
          game.enemies = game.enemies.filter(en => en.hp > 0);
        }
      }, 350);
    } else {
      A.death();
      if (Math.random() < 0.45) A.coin();
      burst(e.x, e.y - e.h * 0.45, 14, e.type === 'brute' ? '#9ef0c0' : '#a8d8ff', 240, { grav: 300 });
      floater(e.x + rand(-8, 8), e.y - e.h * 0.8, '+' + g, '#ffd98a', 20);
      game.effects.push({ kind: 'soul', x: e.x, y: e.y - e.h * 0.5, life: 0.55, max: 0.55, color: '#cfe9ff' });
    }
    if (game.selected && !game.units.includes(game.selected)) { game.selected = null; UI().hideUnit && UI().hideUnit(); }
  }

  function fireUnit(u) {
    const tgt = pickTarget(u);
    if (!tgt) return false;
    const crit = Math.random() < 0.16;
    const dmg = heroDmg(u) * (crit ? 1.85 : 1);
    const rate = u.def.rate[u.level];
    u.cd = rate;
    u.atkDur = clamp(rate * 0.95, 0.24, 0.62);
    u.atk = { t: 0, dur: u.atkDur };
    u.flash = 0.9;
    u.facing = tgt.x >= u.x ? 1 : -1;

    if (u.def.atk === 'beam') {
      const my = u.y - 78;
      const ty = tgt.y - tgt.h * 0.55;
      game.effects.push({ kind: 'beam', x1: u.x + 34 * u.facing, y1: my, x2: tgt.x, y2: ty, life: 0.2, max: 0.2, color: '#fff2c0' });
      game.effects.push({ kind: 'slash', x: tgt.x, y: ty, life: 0.26, max: 0.26, ang: rand(-0.6, 0.6) });
      dealDamage(tgt, dmg, u, crit);
      game.shake = Math.min(game.shake + (crit ? 5 : 3), 16);
      A.slash(); A.hit(true);
    } else if (u.def.atk === 'thrust') {
      const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x);
      const reach = u.def.range[u.level] * 0.9;
      const ex = u.x + Math.cos(ang) * reach, ey = u.y - 20 + Math.sin(ang) * reach * 0.5;
      game.effects.push({ kind: 'spear', x1: u.x, y1: u.y - 44, x2: ex, y2: ey, life: 0.18, max: 0.18, ang });
      const hits = [];
      for (const e of enemiesInRange(u, u.def.range[u.level] + 40)) {
        // distance from the thrust line
        const dx = e.x - u.x, dy = (e.y - e.h * 0.3) - (u.y - 20);
        const along = dx * Math.cos(ang) + dy * Math.sin(ang);
        const perp = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
        if (along > 0 && perp < 52) hits.push(e);
      }
      hits.sort((a, b) => a.t - b.t);
      hits.slice(0, 3).forEach((e, i) => dealDamage(e, dmg * (i === 0 ? 1 : 0.72), u, crit && i === 0));
      A.spear(); A.hit(false);
    } else if (u.def.atk === 'arrow') {
      game.projectiles.push({
        kind: 'arrow', x: u.x + 22 * u.facing, y: u.y - 74,
        target: tgt, tx: tgt.x, ty: tgt.y - tgt.h * 0.55,
        speed: 1500, dmg, crit, life: 1.4, u
      });
      A.arrow();
    } else if (u.def.atk === 'chain') {
      const targets = [tgt];
      let cur = tgt;
      for (let i = 0; i < 2; i++) {
        let best = null, bd = 190 * 190;
        for (const e of game.enemies) {
          if (targets.includes(e)) continue;
          const d = dist2(cur.x, cur.y, e.x, e.y);
          if (d < bd) { bd = d; best = e; }
        }
        if (!best) break;
        targets.push(best); cur = best;
      }
      const pts = [{ x: u.x + 10 * u.facing, y: u.y - 96 }];
      targets.forEach(e => pts.push({ x: e.x, y: e.y - e.h * 0.55 }));
      game.effects.push({ kind: 'lightning', pts, life: 0.28, max: 0.28, seed: Math.random() * 999 });
      targets.forEach((e, i) => dealDamage(e, dmg * [1, 0.8, 0.62][i], u, crit && i === 0));
      game.shake = Math.min(game.shake + 4, 14);
      A.thunder(); A.hit(true);
    }
    return true;
  }

  /* ------------------------------------------------------------
     update
     ------------------------------------------------------------ */
  function update(dt) {
    game.time += dt;

    if (game.phase !== 'playing') {
      updateParticles(dt);
      return;
    }

    // economy
    game.passiveAcc += dt;
    while (game.passiveAcc >= 1) { game.gold += 3; game.passiveAcc -= 1; }

    game.summonAnim = Math.max(0, game.summonAnim - dt);
    game.shake *= Math.pow(0.0025, dt);
    game.flashRed = Math.max(0, game.flashRed - dt * 1.4);

    waveTick(dt);

    // enemies
    for (const e of game.enemies) {
      e.born = Math.max(0, e.born - dt);
      e.flash = Math.max(0, e.flash - dt);
      const sp = e.speed * (e.slow > 0 ? 0.6 : 1);
      e.slow = Math.max(0, e.slow - dt);
      e.t += (sp * dt) / PATH.total;
      if (e.t >= 1) e.t -= 1;
      const p = pathAt(e.t);
      e.x = p.x; e.y = p.y; e.ang = p.ang;
    }

    // units attack
    for (const u of game.units) {
      u.bob += dt;
      u.attack = Math.max(0, u.attack - dt);
      u.flash = Math.max(0, u.flash - dt);
      u.spawnT = Math.max(0, u.spawnT - dt);
      u.merging = Math.max(0, u.merging - dt);
      if (u.atk) {
        u.atk.t += dt;
        if (u.atk.t >= u.atk.dur) u.atk = null;
      }
      // ease toward target slot
      u.x += (u.tx - u.x) * Math.min(1, dt * 14);
      u.y += (u.ty - u.y) * Math.min(1, dt * 14);
      if (u.spawnT > 0) continue;
      u.cd -= dt;
      if (u.cd <= 0) fireUnit(u);
    }

    // projectiles
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      const p = game.projectiles[i];
      p.life -= dt;
      if (p.target && game.enemies.includes(p.target)) {
        p.tx = p.target.x;
        p.ty = p.target.y - p.target.h * 0.55;
      }
      const dx = p.tx - p.x, dy = p.ty - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 20 || p.life <= 0 || !p.target) {
        if (p.target && game.enemies.includes(p.target)) {
          dealDamage(p.target, p.dmg, p.u, p.crit);
          burst(p.tx, p.ty, 8, '#ffe7b0', 200, { grav: 120 });
        }
        game.projectiles.splice(i, 1);
        continue;
      }
      const step = p.speed * dt;
      p.x += dx / d * step;
      p.y += dy / d * step;
      p.ang = Math.atan2(dy, dx);
      if (Math.random() < 0.55) {
        game.particles.push({ x: p.x, y: p.y, vx: rand(-14, 14), vy: rand(-30, -6), life: 0.22, max: 0.22, size: rand(1.5, 3), color: '#fff0c0', grav: 0, glow: true });
      }
    }

    // alive count + defeat
    game.alive = game.enemies.length;
    if (game.alive > game.cap) {
      game.flashRed = 1;
      defeat();
    }

    // boss bar
    if (game.boss && !game.enemies.includes(game.boss)) game.boss = null;

    updateEffects(dt);
    updateParticles(dt);
    updateFloaters(dt);
  }

  function updateEffects(dt) {
    for (let i = game.effects.length - 1; i >= 0; i--) {
      const e = game.effects[i];
      e.life -= dt;
      if (e.life <= 0) game.effects.splice(i, 1);
    }
  }

  function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.life -= dt;
      if (p.life <= 0) { game.particles.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function updateFloaters(dt) {
    for (let i = game.floaters.length - 1; i >= 0; i--) {
      const f = game.floaters[i];
      f.life -= dt;
      if (f.life <= 0) { game.floaters.splice(i, 1); continue; }
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }
  }

  /* ------------------------------------------------------------
     render
     ------------------------------------------------------------ */
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  ctx.scale(DPR, DPR);

  /* ---- pre-rendered caches (software renderers hate per-frame scaling) ---- */
  const spriteCache = new Map();
  let backdrop = null;
  let shadowSprite = null;

  function makeShadowSprite() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, 'rgba(0,0,0,0.75)');
    grd.addColorStop(0.45, 'rgba(0,0,0,0.42)');
    grd.addColorStop(0.72, 'rgba(0,0,0,0.14)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function sprite(key, h, white) {
    const k = key + '|' + h + '|' + (white ? 'w' : '');
    let c = spriteCache.get(k);
    if (c) return c;
    const img = IMG[key];
    if (!img) return null;
    const w = Math.max(1, h * img.width / img.height);
    c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * DPR));
    c.height = Math.max(1, Math.round(h * DPR));
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    if (white) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,255,255,0.62)';
      g.fillRect(0, 0, c.width, c.height);
    }
    spriteCache.set(k, c);
    return c;
  }

  const pipCache = new Map();
  function pipSprite(color) {
    let c = pipCache.get(color);
    if (c) return c;
    const s = 22;
    c = document.createElement('canvas');
    c.width = s * DPR; c.height = s * DPR;
    const g = c.getContext('2d');
    g.scale(DPR, DPR);
    g.fillStyle = color;
    g.shadowColor = color;
    g.shadowBlur = 7;
    g.beginPath();
    g.moveTo(s / 2, 3);
    g.lineTo(s - 4, s / 2);
    g.lineTo(s / 2, s - 3);
    g.lineTo(4, s / 2);
    g.closePath();
    g.fill();
    pipCache.set(color, c);
    return c;
  }

  function buildBackdrop() {
    const c = document.createElement('canvas');
    c.width = W * DPR; c.height = H * DPR;
    const g = c.getContext('2d');
    g.scale(DPR, DPR);
    if (IMG.arena) g.drawImage(IMG.arena, 0, 0, W, H);
    else { g.fillStyle = '#0d1a2b'; g.fillRect(0, 0, W, H); }

    const lg = g.createRadialGradient(W / 2, 60, 20, W / 2, 120, 900);
    lg.addColorStop(0, 'rgba(255,225,170,0.13)');
    lg.addColorStop(0.5, 'rgba(120,170,255,0.04)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);

    const vg = g.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 980);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,4,10,0.62)');
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);
    backdrop = c;
  }

  function shadowEllipse(x, y, rx, ry, alpha) {
    if (!shadowSprite) shadowSprite = makeShadowSprite();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(shadowSprite, x - rx, y - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  function drawSprite(key, x, yFeet, h, opts) {
    opts = opts || {};
    const c = sprite(key, h, opts.white);
    if (!c) return;
    let w = c.width / DPR;
    let dh = h;
    if (opts.maxW && w > opts.maxW) { dh = h * opts.maxW / w; w = opts.maxW; }
    ctx.save();
    ctx.translate(x, yFeet);
    if (opts.flip) ctx.scale(-1, 1);
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.scale) ctx.scale(opts.scale, opts.scale);
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    const sy = opts.sy || 1;
    ctx.drawImage(c, -w / 2, -dh, w, dh * sy);
    ctx.restore();
  }

  function drawArena() {
    if (backdrop) { ctx.drawImage(backdrop, 0, 0, W, H); return; }
    if (IMG.arena) ctx.drawImage(IMG.arena, 0, 0, W, H);
    else { ctx.fillStyle = '#0d1a2b'; ctx.fillRect(0, 0, W, H); }
  }

  function drawTrackFx() {
    // marching chevrons glow along the track (subtle moving light)
    const t = game.time;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const p = pathAt((i / 26 + t * 0.012) % 1);
      const a = 0.10 + 0.06 * Math.sin(t * 2 + i);
      ctx.fillStyle = 'rgba(120,200,255,' + a + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // spawn portal
    const sp = pathAt(0);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, 60 + pulse * 14);
    g.addColorStop(0, 'rgba(180,140,255,0.55)');
    g.addColorStop(0.5, 'rgba(120,80,220,0.22)');
    g.addColorStop(1, 'rgba(60,20,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, 56 + pulse * 10, 24 + pulse * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,160,255,' + (0.35 + pulse * 0.3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, 34 + pulse * 8, 14 + pulse * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawRangeCircle(u) {
    const r = u.def.range[u.level];
    ctx.save();
    ctx.translate(u.x, u.y - 24);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.62, 0, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    g.addColorStop(0, 'rgba(120,225,255,0.05)');
    g.addColorStop(0.8, 'rgba(120,225,255,0.10)');
    g.addColorStop(1, 'rgba(120,225,255,0.02)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = -game.time * 26;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(150,240,255,0.92)';
    ctx.shadowColor = 'rgba(110,220,255,0.9)';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();
  }

  function drawEnemy(e) {
    const def = e.def;
    const h = e.h;
    const flip = Math.cos(e.ang) < 0;
    shadowEllipse(e.x, e.y + 2, def.boss ? 78 : 31, def.boss ? 22 : 10, 0.52);

    if (e.boss) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(e.x, e.y - 30, 10, e.x, e.y - 30, 120);
      g.addColorStop(0, 'rgba(255,110,60,0.22)');
      g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(e.x, e.y - 20, 120, 60, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const bob = Math.sin(game.time * 7 + e.id) * (def.boss ? 2.5 : 3.2);
    let alpha = 1;
    if (e.born > 0) alpha = 1 - e.born / 0.35;
    drawSprite(def.img, e.x, e.y + bob, h, {
      flip,
      alpha,
      white: e.flash > 0,
      maxW: def.boss ? 250 : 90
    });

    // hp bar
    if (!def.boss && e.hp < e.maxHp) {
      const w = def.w * 0.9;
      const y = e.y - h - 12;
      ctx.save();
      ctx.fillStyle = 'rgba(4,8,14,0.85)';
      ctx.beginPath();
      ctx.roundRect(e.x - w / 2, y, w, 6, 3);
      ctx.fill();
      const f = clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = f > 0.5 ? '#7ddc8a' : f > 0.22 ? '#ffcc66' : '#ff6b52';
      ctx.beginPath();
      ctx.roundRect(e.x - w / 2 + 0.8, y + 0.8, Math.max(1, (w - 1.6) * f), 4.4, 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEffects() {
    for (const e of game.effects) {
      const k = 1 - e.life / e.max;
      ctx.save();
      if (e.kind === 'ring') {
        const r = e.r0 + (e.r1 - e.r0) * Math.sqrt(k);
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = e.w * (1 - k * 0.6);
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, r, r * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.kind === 'beam') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        const g = ctx.createLinearGradient(e.x1, e.y1, e.x2, e.y2);
        g.addColorStop(0, 'rgba(255,255,230,0.15)');
        g.addColorStop(0.5, 'rgba(255,240,190,0.9)');
        g.addColorStop(1, 'rgba(255,255,255,1)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 16 * a + 2;
        ctx.shadowColor = '#ffe9a8';
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.moveTo(e.x1, e.y1);
        ctx.lineTo(e.x2, e.y2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + a + ')';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(e.x1, e.y1);
        ctx.lineTo(e.x2, e.y2);
        ctx.stroke();
      } else if (e.kind === 'slash') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.translate(e.x, e.y);
        ctx.rotate(-0.7 + e.ang);
        const g = ctx.createLinearGradient(-90, 0, 90, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,250,220,0.95)');
        g.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 9 * a + 2;
        ctx.shadowColor = '#ffe6a0';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(0, 0, 58, -1.1, 1.1);
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,' + a + ')';
        ctx.beginPath();
        ctx.arc(0, 0, 52, -1.0, 1.0);
        ctx.stroke();
      } else if (e.kind === 'spear') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.translate(e.x1, e.y1);
        ctx.rotate(e.ang);
        const len = Math.hypot(e.x2 - e.x1, e.y2 - e.y1) * 0.9;
        const tail = len * 0.18;
        ctx.shadowColor = '#bfe8ff';
        ctx.shadowBlur = 22;
        const g = ctx.createLinearGradient(tail, 0, len, 0);
        g.addColorStop(0, 'rgba(180,220,255,0)');
        g.addColorStop(0.55, 'rgba(225,245,255,0.75)');
        g.addColorStop(1, 'rgba(255,255,255,1)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(tail, -5);
        ctx.lineTo(len - 26, -4);
        ctx.lineTo(len, 0);
        ctx.lineTo(len - 26, 4);
        ctx.lineTo(tail, 5);
        ctx.closePath();
        ctx.fill();
        // tip flare
        const rg = ctx.createRadialGradient(len, 0, 0, len, 0, 34);
        rg.addColorStop(0, 'rgba(255,255,255,0.95)');
        rg.addColorStop(0.4, 'rgba(170,225,255,0.5)');
        rg.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(len, 0, 34, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'lightning') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        let seed = e.seed;
        const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
        const drawBolt = (w, color, blur) => {
          ctx.globalAlpha = a;
          ctx.strokeStyle = color;
          ctx.shadowColor = '#5fc4ff';
          ctx.shadowBlur = blur;
          ctx.lineWidth = w;
          ctx.beginPath();
          for (let i = 0; i < e.pts.length - 1; i++) {
            const p1 = e.pts[i], p2 = e.pts[i + 1];
            ctx.moveTo(p1.x, p1.y);
            const segs = 6;
            for (let s = 1; s <= segs; s++) {
              const f = s / segs;
              const jx = (rnd() - 0.5) * 34 * (s === segs ? 0 : 1);
              const jy = (rnd() - 0.5) * 34 * (s === segs ? 0 : 1);
              ctx.lineTo(p1.x + (p2.x - p1.x) * f + jx, p1.y + (p2.y - p1.y) * f + jy);
            }
          }
          ctx.stroke();
        };
        drawBolt(16, 'rgba(80,180,255,0.55)', 34);
        drawBolt(7, 'rgba(190,235,255,0.95)', 22);
        drawBolt(2.4, 'rgba(255,255,255,1)', 10);
        // impact flares
        for (let i = 1; i < e.pts.length; i++) {
          const pt = e.pts[i];
          const rg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 46);
          rg.addColorStop(0, 'rgba(255,255,255,' + (0.9 * a) + ')');
          rg.addColorStop(0.35, 'rgba(120,215,255,' + (0.5 * a) + ')');
          rg.addColorStop(1, 'rgba(60,160,255,0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 46, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.kind === 'pillar') {
        const a = 1 - k;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.85;
        const g = ctx.createLinearGradient(e.x, e.y, e.x, e.y - 320);
        g.addColorStop(0, 'rgba(255,235,170,0.65)');
        g.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = g;
        ctx.fillRect(e.x - 26 * (1 - k * 0.4), e.y - 320 * (1 - k * 0.2), 52 * (1 - k * 0.4), 320);
      } else if (e.kind === 'soul') {
        const a = 1 - k;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.8;
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y - k * 46, 6 + k * 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of game.particles) {
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.glow) { ctx.shadowColor = p.color; ctx.shadowBlur = 10; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFloaters() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of game.floaters) {
      const a = clamp(f.life / f.max, 0, 1);
      const pop = 1 + (1 - a) * 0.25;
      ctx.globalAlpha = a;
      ctx.font = '900 ' + (f.size * pop) + 'px "Noto Sans KR", system-ui, sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(6,10,18,0.95)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function drawProjectiles() {
    for (const p of game.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.ang || 0);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(-46, 0, 8, 0);
      g.addColorStop(0, 'rgba(255,220,140,0)');
      g.addColorStop(1, 'rgba(255,245,210,0.95)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 4;
      ctx.shadowColor = '#ffe6a8';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(-46, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(0, -5);
      ctx.lineTo(2, 0);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,210,120,0.95)';
      ctx.beginPath();
      ctx.moveTo(-4, -5); ctx.lineTo(-12, -9); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, 5); ctx.lineTo(-12, 9); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function drawAmbient() {
    // floating gold dust
    const t = game.time;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const seed = i * 137.5;
      const x = (seed * 7 + t * (8 + i % 5)) % W;
      const y = 260 + Math.sin(t * 0.6 + i) * 120 + (i * 53) % 380;
      const a = 0.10 + 0.10 * Math.sin(t * 1.4 + i * 2);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffe0a0';
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    const P = window.__prof || (window.__prof = {});
    let t0 = performance.now();
    ctx.save();
    const sh = game.shake;
    if (sh > 0.4) ctx.translate(rand(-sh, sh) * 0.5, rand(-sh, sh) * 0.5);

    drawArena();
    P.arena = performance.now() - t0; t0 = performance.now();
    drawTrackFx();
    P.track = performance.now() - t0; t0 = performance.now();
    drawAmbient();
    P.ambient = performance.now() - t0; t0 = performance.now();

    // depth sort all actors
    const actors = [];
    for (const e of game.enemies) actors.push({ y: e.y, e });
    for (const u of game.units) actors.push({ y: (game.drag && game.drag.unit === u) ? 9999 : u.y, u });
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      if (a.e) drawEnemy(a.e);
      else drawUnitsOne(a.u);
    }
    P.actors = performance.now() - t0; t0 = performance.now();

    drawProjectiles();
    drawEffects();
    drawParticles();
    drawFloaters();
    P.fx = performance.now() - t0; t0 = performance.now();

    ctx.restore();

    if (game.flashRed > 0.01) {
      ctx.save();
      ctx.globalAlpha = game.flashRed * 0.5;
      const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 900);
      g.addColorStop(0, 'rgba(255,40,20,0)');
      g.addColorStop(1, 'rgba(220,30,10,0.9)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // single unit draw (used by depth sorting)
  function drawUnitsOne(u) {
    const h = 112 + Math.min(u.level, 6) * 9;
    const bob = Math.sin(u.bob * 2.1) * 2.0;
    const ph = atkPhase(u);
    let lung = 0, sy = 1, imgKey = u.def.img, atkFrame = false;
    if (ph) {
      if (ph.stage === 'prepare') {
        lung = -8 * ph.k;
        sy = 1 - 0.05 * ph.k;
      } else if (ph.stage === 'release') {
        lung = -8 + 26 * Math.min(1, ph.k * 1.7);
        sy = 1.05;
      } else {
        lung = 18 * (1 - ph.k);
        sy = 1 - 0.035 * Math.sin(ph.k * Math.PI);
      }
      if (u.frames && framesReady(u.frames)) {
        imgKey = u.frames[ph.stage === 'prepare' ? 0 : ph.stage === 'release' ? 1 : 2];
        atkFrame = true;
      }
    }
    let sx = u.x, sy0 = u.y;
    if (game.drag && game.drag.unit === u) { sx = game.drag.x; sy0 = game.drag.y; }

    if (game.drag && game.drag.unit === u && game.hoverSlot) {
      const s = game.hoverSlot;
      const ok = !s.unit || (s.unit !== u && s.unit.family === u.family && s.unit.level === u.level && s.unit.level < 6);
      ctx.save();
      ctx.strokeStyle = ok ? 'rgba(255,216,130,0.95)' : 'rgba(120,170,255,0.6)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 2, 54, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (ok && s.unit && s.unit !== u) {
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.25 + 0.2 * Math.sin(game.time * 8);
        ctx.fillStyle = '#ffd98a';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y + 2, 54, 19, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const PP = window.__prof || (window.__prof = {});
    let _t = performance.now();
    shadowEllipse(sx, sy0 + 2, 44 + u.level * 3, 12 + u.level, 0.55);
    PP.p_shadow = (PP.p_shadow || 0) + performance.now() - _t; _t = performance.now();

    if (u.level >= 5) {
      ctx.save();
      ctx.translate(sx, sy0 - 6);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 92);
      g.addColorStop(0, 'rgba(255,220,140,0.30)');
      g.addColorStop(1, 'rgba(255,170,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, 92, 42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,225,150,' + (0.5 + 0.3 * Math.sin(game.time * 3)) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 62, 27, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    if (u.spawnT > 0) {
      ctx.save();
      ctx.globalAlpha = 1 - u.spawnT / 0.45;
      ctx.strokeStyle = 'rgba(180,230,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sx, sy0, 20 + (1 - u.spawnT / 0.45) * 70, 9 + (1 - u.spawnT / 0.45) * 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawSprite(imgKey, sx + u.facing * lung, sy0 + bob, atkFrame ? h * 1.12 : h, {
      alpha: u.spawnT > 0 ? 0.35 + (1 - u.spawnT / 0.45) * 0.65 : 1,
      white: !atkFrame && u.flash > 0.4,
      flip: u.facing < 0,
      sy,
      maxW: 120
    });
    PP.p_sprite = (PP.p_sprite || 0) + performance.now() - _t; _t = performance.now();

    const pips = u.level;
    const pw = 9, gap = 4;
    const totalW = pips * pw + (pips - 1) * gap;
    const pip = pipSprite(u.level >= 5 ? '#fff6cf' : u.level >= 3 ? '#ffd98a' : '#9fd8ff');
    for (let i = 0; i < pips; i++) {
      const px = sx - totalW / 2 + i * (pw + gap);
      ctx.drawImage(pip, px - 0.5, sy0 - 6, pw + 1, pw + 1);
    }
    PP.p_pips = (PP.p_pips || 0) + performance.now() - _t; _t = performance.now();

    if (game.selected === u && !(game.drag && game.drag.unit === u)) {
      drawRangeCircle(u);
      ctx.save();
      ctx.strokeStyle = 'rgba(150,240,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy0 + 2, 48, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------
     HUD bridge snapshot
     ------------------------------------------------------------ */
  function hudState() {
    let timerTxt, timerPct;
    if (game.waveState === 'countdown') {
      timerTxt = '다음 웨이브 ' + Math.max(0, Math.ceil(game.countdown)).toString().padStart(2, '0') + '초';
      timerPct = 1 - game.countdown / 6;
    } else if (game.waveState === 'spawning') {
      const left = game.spawnQueue.length - game.spawnIdx;
      timerTxt = '적 출현 중 · ' + left + '기 남음';
      timerPct = game.spawnIdx / Math.max(1, game.spawnQueue.length);
    } else {
      timerTxt = '정화 중 · ' + game.enemies.length + '기';
      timerPct = 1;
    }
    return {
      phase: game.phase,
      gold: game.gold,
      wave: game.wave,
      chapter: chapterInfo(),
      timerTxt, timerPct,
      alive: game.enemies.length,
      cap: game.cap,
      summonCost: game.summonCost,
      canSummon: game.gold >= game.summonCost && game.units.length < SLOTS.length,
      oddsLvl: game.oddsLvl,
      oddsCost: game.oddsCost,
      speed: game.speed,
      boss: game.boss ? { name: game.boss.def.name, hp: Math.max(0, game.boss.hp), max: game.bossMax } : null,
      selected: game.selected ? {
        family: game.selected.family,
        level: game.selected.level,
        name: game.selected.def.name,
        title: game.selected.def.stageTitle,
        role: game.selected.def.role,
        desc: game.selected.def.desc,
        dmg: Math.round(heroDmg(game.selected)),
        range: game.selected.def.range[game.selected.level],
        img: game.selected.def.file,
        sell: Math.round(100 * Math.pow(2, game.selected.level - 1) * 0.6)
      } : null
    };
  }

  /* ------------------------------------------------------------
     input
     ------------------------------------------------------------ */
  let stageEl = null;
  function toWorld(clientX, clientY) {
    const rect = stageEl.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / rect.width * W,
      y: (clientY - rect.top) / rect.height * H
    };
  }

  function hitUnit(p) {
    let best = null, bd = 1e9;
    for (const u of game.units) {
      const h = 112 + Math.min(u.level, 6) * 9;
      if (p.x > u.x - 56 && p.x < u.x + 56 && p.y > u.y - h * 0.95 && p.y < u.y + 14) {
        const d = Math.hypot(p.x - u.x, p.y - (u.y - h * 0.45));
        if (d < bd) { bd = d; best = u; }
      }
    }
    return best;
  }

  function nearestSlot(p) {
    let best = null, bd = 1e9;
    for (const s of SLOTS) {
      const d = dist2(s.x, s.y, p.x, p.y);
      if (d < bd) { bd = d; best = s; }
    }
    return bd < 130 * 130 ? best : null;
  }

  function bindInput() {
    stageEl = document.getElementById('stage');
    stageEl.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function onDown(ev) {
    if (game.phase !== 'playing') return;
    const p = toWorld(ev.clientX, ev.clientY);
    const u = hitUnit(p);
    if (u) {
      A.resume();
      // tap-merge when another unit is already selected
      if (game.selected && game.selected !== u) {
        const s = game.selected;
        if (s.family === u.family && s.level === u.level && s.level < 6) {
          mergeUnits(s, u);
          return;
        }
      }
      game.selected = u;
      UI().showUnit && UI().showUnit(u);
      game.drag = { unit: u, x: u.x, y: u.y, startX: p.x, startY: p.y, moved: false, ox: p.x - u.x, oy: p.y - u.y };
      if (stageEl.setPointerCapture) { try { stageEl.setPointerCapture(ev.pointerId); } catch (e) {} }
    } else {
      game.selected = null;
      UI().hideUnit && UI().hideUnit();
    }
  }

  function onMove(ev) {
    if (!game.drag) return;
    const p = toWorld(ev.clientX, ev.clientY);
    const d = game.drag;
    if (!d.moved && Math.hypot(p.x - d.startX, p.y - d.startY) > 9) d.moved = true;
    if (d.moved) {
      d.x = clamp(p.x, FIELD.x, FIELD.x + FIELD.w);
      d.y = clamp(p.y, FIELD.y + 40, FIELD.y + FIELD.h + 10);
      game.hoverSlot = nearestSlot({ x: p.x, y: p.y });
      const s = game.hoverSlot;
      const ok = s && (!s.unit || (s.unit !== d.unit && s.unit.family === d.unit.family && s.unit.level === d.unit.level && s.unit.level < 6));
      UI().dragHint && UI().dragHint(!!(s && s.unit && ok));
    }
  }

  function onUp(ev) {
    if (!game.drag) return;
    const d = game.drag;
    game.drag = null;
    game.hoverSlot = null;
    UI().dragHint && UI().dragHint(false);
    if (!d.moved) return;

    const p = toWorld(ev.clientX, ev.clientY);
    const s = nearestSlot(p);
    const u = d.unit;
    if (s) {
      if (!s.unit) {
        u.slot.unit = null;
        s.unit = u;
        u.slot = s;
        u.tx = s.x; u.ty = s.y;
        A.click();
      } else if (s.unit !== u && s.unit.family === u.family && s.unit.level === u.level && s.unit.level < 6) {
        mergeUnits(u, s.unit);
      } else {
        u.tx = u.slot.x; u.ty = u.slot.y;
        if (s.unit !== u) toast(s.unit.family === u.family ? '단계가 달라 합성할 수 없습니다' : '같은 신의 인연끼리만 합성됩니다');
      }
    } else {
      u.tx = u.slot.x; u.ty = u.slot.y;
    }
    u.x = u.tx; u.y = u.ty;
  }

  /* ------------------------------------------------------------
     main loop
     ------------------------------------------------------------ */
  let last = 0;
  let hudAcc = 0;

  function frame(ts) {
    const P = window.__prof || (window.__prof = {});
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    P.gap = ts - P._lastTs || 0;
    P._lastTs = ts;
    last = ts;
    dt = Math.min(dt, 0.05);

    const tu = performance.now();
    if (game.paused) {
      // 레시피 패널을 열면 전투만; 그림은 계속 그림
    } else if (game.phase === 'playing') {
      const steps = game.speed;
      update(dt * steps);
    } else {
      update(dt * 0.6);
    }
    P.update = performance.now() - tu;

    const tr = performance.now();
    render();
    P.renderTotal = performance.now() - tr;
    P.frames = (P.frames || 0) + 1;

    hudAcc += dt;
    if (hudAcc > 0.08) {
      hudAcc = 0;
      UI().update && UI().update(hudState());
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------
     public API
     ------------------------------------------------------------ */
  const api = {
    state: () => game,
    hud: hudState,
    summon: (type) => summon(type),
    start() {
      game.phase = 'playing';
      game.waveState = 'countdown';
      game.countdown = 9;
      A.resume();
      banner('CHAPTER ' + chapterInfo().num);
    },
    restart,
    nextChapter,
    sell: () => sellUnit(game.selected),
    selectSlot: (i) => { const s = SLOTS[i]; if (s && s.unit) { game.selected = s.unit; UI().showUnit(s.unit); } },
    moveUnit: (fromIdx, toIdx) => {
      const a = SLOTS[fromIdx], b = SLOTS[toIdx];
      if (!a || !b || !a.unit) return false;
      if (b.unit) return mergeUnits(a.unit, b.unit);
      const u = a.unit;
      a.unit = null; b.unit = u; u.slot = b; u.tx = b.x; u.ty = b.y;
      return true;
    },
    upgradeOdds() {
      if (game.oddsLvl >= 5) return false;
      if (game.gold < game.oddsCost) { toast('골드가 부족합니다'); return false; }
      game.gold -= game.oddsCost;
      game.oddsLvl++;
      game.oddsCost = Math.round(320 * Math.pow(1.75, game.oddsLvl - 1));
      A.upgrade();
      UI().oddsFlash && UI().oddsFlash();
      toast('소환 확률 강화 Lv.' + game.oddsLvl);
      return true;
    },
    setSpeed(s) { game.speed = s; },
    setPaused(v) { game.paused = !!v; },
    addGold(n) { game.gold += n; },
    skipToBossWave() {
      // test helper: jump straight to a clean boss wave
      game.wave = 5;
      game.enemies.length = 0;
      game.projectiles.length = 0;
      game.boss = null;
      game.spawnQueue = [];
      game.spawnIdx = 0;
      game.waveState = 'countdown';
      game.countdown = 0.4;
    },
    forceBoss() {
      const bk = chapterBossKey();
      const bd = ENEMIES[bk];
      const hp = 62 * Math.pow(1.185, 4) * (1 + (game.chapter - 1) * 2.4) * (bd ? bd.hpMul : 17);
      game.wave = 5;
      game.enemies.length = 0;
      game.spawnQueue = [];
      game.spawnIdx = 0;
      game.waveState = 'clearing';
      spawnEnemy({ type: bk, hp, boss: true });
    },
    spawnTest(type) { spawnEnemy({ type: type || 'skeleton', hp: 100 }); },
    debugSpawn(type, t, hp) {
      spawnEnemy({ type: type || 'skeleton', hp: hp || 500 });
      const e = game.enemies[game.enemies.length - 1];
      e.t = t == null ? 0 : t;
      e.maxHp = e.hp;
      const p = pathAt(e.t); e.x = p.x; e.y = p.y; e.ang = p.ang;
      return e;
    },
    unitCount: () => game.units.length,
    inventory,
    craftInfo,
    craft,
    autoCraft,
    recipeOf: (f, l) => (window.recipeOf ? window.recipeOf(f, l) : null),
    atkProbe() {
      return game.units.filter(u => u.atk).map(u => {
        const ph = atkPhase(u);
        const idx = ph ? (ph.stage === 'prepare' ? 0 : ph.stage === 'release' ? 1 : 2) : -1;
        return {
          family: u.family, level: u.level, stage: ph ? ph.stage : null,
          frame: idx, frameKey: (u.frames && idx >= 0) ? u.frames[idx] : null,
          hasFrames: !!(u.frames && framesReady(u.frames))
        };
      });
    },
    debugSetLevel(i, lv) {
      const s = SLOTS[i];
      if (s && s.unit) {
        s.unit.level = Math.max(1, Math.min(6, lv));
        s.unit.def = window.buildDef(s.unit.family, s.unit.level);
        game.bestLevel = Math.max(game.bestLevel, s.unit.level);
        if (game.selected === s.unit) UI().showUnit(s.unit);
      }
    },
    debugTick(seconds) {
      const step = 1 / 60;
      let left = seconds;
      while (left > 0) { update(Math.min(step, left) * 1); left -= step; }
    },
    debugKillBoss() {
      if (game.boss) { game.boss.hp = 1; killEnemy(game.boss, null); }
    },
    debugDefeat() { game.flashRed = 1; defeat(); },
    slots: SLOTS,
    pathAt,
    ready: () => assetsReady,
    progress: () => (typeof progress === 'function' ? progress() : 0),
    failed: () => assetsFailed
  };
  window.Mythic = api;

  loadAssets();
  bindInput();
  requestAnimationFrame(frame);
})();
