/* ============================================================
   신화 랜덤 디펜스 v3 · MYTHIC RANDOM DEFENSE
   M70 정식 사양: 하위 재료 30 → 3단계 인연 27 → 최고신 14(4~6단계)
   Canvas 2D + WebAudio · 순수 JS
   ============================================================ */
(function () {
  'use strict';

  const W = 1600, H = 900;
  const FIELD = { x: 280, y: 238, w: 1040, h: 478 };
  const TRACK = { x0: 176, y0: 222, x1: 1424, y1: 756, r: 150 };
  const COLS = 7, ROWS = 3;
  const ALIVE_CAP = 55;
  const D = 60;                           // M70 1D = 60px
  const WAVES = 30;

  const M70 = window.M70 || {};
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });

  /* ------------------------------------------------------------
     assets
     ------------------------------------------------------------ */
  const ASSETS = { arena: 'assets/arena.webp', skeleton: 'assets/enemy_skeleton.webp', brute: 'assets/enemy_skeleton_brute.webp' };
  const SPRITES = (window.M70 ? window.M70.spriteList() : []);
  SPRITES.forEach(k => { ASSETS[k] = 'assets/art/' + k + '.webp'; });

  const IMG = {};
  let assetsReady = false, assetsFailed = false, loadProgress = 0;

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

  /* ---- 최고신 4~6단계 공격 3프레임 (필요할 때만) ---- */
  const FRAME_KEYS = {};
  function preloadFrames(def) {
    if (!def || def.tier < 4) return null;
    const keys = window.motionFrames ? window.motionFrames(def) : null;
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
     enemies
     ------------------------------------------------------------ */
  const BOSSES = [
    { key: 'minotaur', name: '미노타우로스 · 미궁의 왕' },
    { key: 'chimera', name: '키메라 · 불꽃의 아가리' },
    { key: 'hydra', name: '히드라 · 독니의 군주' },
    { key: 'nidhogg', name: '니드호그 · 부패의 숨결' },
    { key: 'fafnir', name: '파프니르 · 탐욕의 비늘' },
    { key: 'talos', name: '탈로스 · 청동 거인' },
    { key: 'orthrus', name: '오르트로스 · 쌍두의 수호견' },
    { key: 'surtr', name: '수르트 · 화염의 단죄' },
    { key: 'python', name: '피톤 · 대지의 뱀' },
    { key: 'hrungnir', name: '흐룽그니르 · 서리 거인' }
  ];
  const NAMED_NAMES = [
    '가르간투아 · 전위', '스킬라 · 절벽의 포식자', '엠푸사 · 밤의 추격자',
    '라미아 · 상층의 독니', '케르베로스 그림자 · 문지기', '발키리 · 전장의 시녀',
    '흐림팍시 · 서리 송곳니', '아라크네 · 그물의 직조자', '타나토스 · 검은 날개',
    '아이아코스 · 명계의 재판관'
  ];

  const ENEMIES = {
    skeleton: { img: 'skeleton', speed: 46, gold: 5, h: 72, w: 46 },
    brute: { img: 'brute', speed: 36, gold: 12, h: 88, w: 56 }
  };
  /* 보스 3포즈 (01 준비 → 02 공격 → 03 회복) — 첫 등장 때 지연 로드 */
  const BOSS_FRAME = {};
  function preloadBossPoses(key) {
    if (!key) return null;
    if (BOSS_FRAME[key]) return BOSS_FRAME[key];
    const keys = [1, 2, 3].map(i => 'bosspose_' + key + '_' + i);
    keys.forEach(k => {
      if (IMG[k]) return;
      const img = new Image();
      img.onload = () => { IMG[k] = img; };
      img.onerror = () => {};
      img.src = 'assets/art/' + k + '.webp';
    });
    BOSS_FRAME[key] = keys;
    return keys;
  }

  BOSSES.forEach((b, i) => {
    ASSETS['boss_' + b.key] = 'assets/art/boss_' + b.key + '.webp';
    ENEMIES['boss:' + b.key] = {
      img: 'boss_' + b.key, speed: 25 + (i % 4) * 2, gold: 140 + i * 10,
      h: 168 + (i % 3) * 12, w: 112, boss: true, name: b.name, key: b.key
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
    phase: 'idle',
    time: 0,
    gold: 700,
    chapter: 1,
    wave: 1,
    waveState: 'countdown',
    countdown: 9,
    waveElapsed: 0,
    spawnQueue: [],
    spawnIdx: 0,
    enemies: [], units: [], projectiles: [], effects: [], particles: [], floaters: [],
    stock: {},                     // nodeId -> count (보관함)
    alive: 0, cap: ALIVE_CAP,
    kills: 0, bestLevel: 1,
    speed: 1,
    oddsLvl: 1, summonCost: 70, oddsCost: 260, oracleCost: 700,
    selected: null, drag: null, hoverSlot: null,
    shake: 0, flashRed: 0,
    boss: null, bossMax: 1, named: null,
    summonAnim: 0, summonCooldown: 0,
    result: null,
    paused: false,
    passiveAcc: 0,
    lineage: null,                 // 'greek' | 'norse' | null
    skillLog: [],
    pending: [],
    motionFx: true,
    skillStats: {},
    autoDeployAcc: 0,
    totalCasts: 0
  };

  const CHAPTERS = [
    { num: 'I', name: '올림포스 신전' },
    { num: 'II', name: '망자의 성소' },
    { num: 'III', name: '타르타르스 심연' },
    { num: 'IV', name: '아스가르드 성역' },
    { num: 'V', name: '별의 신전' }
  ];

  /* ------------------------------------------------------------
     helpers
     ------------------------------------------------------------ */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

  let idc = 1;
  const nextId = () => idc++;
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  const A = window.AudioEngine || { init() {}, resume() {}, setMuted() {}, muted: false, click() {}, summon() {}, merge() {}, mythic() {}, slash() {}, arrow() {}, spear() {}, thunder() {}, hit() {}, death() {}, coin() {}, boss() {}, wave() {}, victory() {}, defeat() {}, upgrade() {} };

  const UI = () => window.UI || {};
  function toast(msg) { const u = UI(); if (u.toast) u.toast(msg); }
  function banner(txt) { const u = UI(); if (u.banner) u.banner(txt); }

  /* ------------------------------------------------------------
     floater / particles / effects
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
     노드 인벤토리
     ------------------------------------------------------------ */
  function stockOf(id) { return game.stock[id] || 0; }
  function addStock(id, n) {
    game.stock[id] = (game.stock[id] || 0) + n;
    if (game.stock[id] <= 0) delete game.stock[id];
  }
  function fieldOf(id) { return game.units.filter(u => u.nodeId === id).length; }
  function owned(id) { return stockOf(id) + fieldOf(id); }

  function totalUnits() { return game.units.length + Object.keys(game.stock).reduce((s, k) => s + game.stock[k], 0); }

  /* ------------------------------------------------------------
     summon
     ------------------------------------------------------------ */
  function odds() {
    // [1단계, 2단계] — M70: 소환은 하위 재료 1~2단계만 (3단계는 정식 조합/신탁 경로)
    const l = game.oddsLvl - 1;
    return [Math.max(0.42, 0.80 - 0.08 * l), 0.20 + 0.08 * l];
  }
  function rollMaterialTier() {
    const o = odds();
    return Math.random() < o[1] ? 2 : 1;
  }
  function materialPool(tier) {
    let list = (M70.MATERIALS || []).filter(m => m.t === tier);
    if (game.lineage) list = list.filter(m => (M70.GODS[m.fam] || {}).pantheon === game.lineage);
    if (!list.length) list = (M70.MATERIALS || []).filter(m => m.t === tier);
    return list;
  }
  function summonMaterial() {
    const tier = rollMaterialTier();
    const pool = materialPool(tier);
    if (!pool.length) return null;
    // 보유가 적은 재료가 더 잘 나오게 (특정 재료 drought 완화)
    let total = 0;
    const w = pool.map(m => { const ww = 1 / (1 + owned(m.id)); total += ww; return ww; });
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i].id; }
    return pool[pool.length - 1].id;
  }
  function summonOracle(free) {
    if (!free) {
      if (game.gold < game.oracleCost) { toast('골드가 부족합니다'); return false; }
      game.gold -= game.oracleCost;
    }
    // 3단계 인연 27종 중 아직 없는 것 우선 (정식 생산식이 없는 7종 포함 · 임시 경로)
    const all = (M70.RELATIONS || []).map(r => r.id);
    const missing = all.filter(id => owned(id) === 0);
    const id = pick(missing.length && Math.random() < 0.65 ? missing : all);
    addStock(id, 1);
    game.summonAnim = 0.5;
    A.summon();
    if (!free) toast((M70.nodeDef(id) || {}).name + ' 인연 등장 · 임시 획득 경로');
    autoDeploy(id);
    UI().flashSummon && UI().flashSummon(3);
    return true;
  }

  function placeOrStock(u, id) {
    if (u) { addStock(id, 1); return; }
    autoDeploy(id);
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

  function makeUnit(nodeId, slot) {
    const def = M70.nodeDef(nodeId);
    if (!def) return null;
    return {
      id: nextId(), nodeId, def, tier: def.tier, family: def.family,
      slot, x: slot.x, y: slot.y, tx: slot.x, ty: slot.y,
      cd: rand(0.05, 0.4), bob: rand(0, Math.PI * 2), facing: 1,
      attack: 0, flash: 0, spawnT: 0.4, atk: null, atkDur: 0,
      frames: preloadFrames(def),
      fx: (window.MOTION ? window.MOTION.spec(def) : null),
      kills: 0, merging: 0, buff: null,
      skillCd: [rand(1, 2.2), rand(2, 3.4), rand(3, 4.6), rand(4, 6)],
      st: {
        hits: 0, streak: 0, lastTarget: null, charge: 0, rage: 0,
        markSelf: 0, prep: 0, stackAspd: 0, stackAspdT: 0, supportT: 0, nextMark: 0
      }
    };
  }

  /** 보관함에서 필드로 배치 */
  function autoDeploy(id) {
    const slot = freeSlotNear();
    if (!slot) return false;
    if (stockOf(id) <= 0) return false;
    addStock(id, -1);
    const u = makeUnit(id, slot);
    if (!u) return false;
    slot.unit = u;
    game.units.push(u);
    game.bestLevel = Math.max(game.bestLevel, u.tier);
    ring(slot.x, slot.y - 10, u.tier >= 4 ? '#ffd98a' : u.tier === 3 ? '#c9a6ff' : '#8fd8ff', 10, 70, 0.5, 4);
    return true;
  }

  /** 보관함 → 필드로 가장 좋은 유닛 자동 배치 */
  function autoDeployBest() {
    const ids = Object.keys(game.stock).filter(id => game.stock[id] > 0);
    if (!ids.length) return false;
    ids.sort((a, b) => {
      const da = M70.nodeDef(a), db = M70.nodeDef(b);
      return (db ? db.tier : 0) - (da ? da.tier : 0);
    });
    const topTier = (M70.nodeDef(ids[0]) || {}).tier || 1;
    const fieldCount = game.units.length;
    // 필드가 비어 있으면 재료도 배치, 아니면 3단계 이상만
    if (topTier < 3 && fieldCount >= 6) return false;
    if (!SLOTS.some(s => !s.unit)) {
      // 자리가 없으면 더 낮은 단계(1~2단계) 재료를 정리해 자리를 만든다
      if (topTier < 3) return false;
      let weakest = null;
      for (const u of game.units) {
        if (u.tier > 2) continue;
        if (!weakest || u.tier < weakest.tier) weakest = u;
      }
      if (!weakest) return false;
      const refund = Math.round(28 * Math.pow(1.9, weakest.tier - 1) * 0.5);
      game.gold += refund;
      if (weakest.slot) weakest.slot.unit = null;
      game.units = game.units.filter(x => x !== weakest);
      if (game.selected === weakest) { game.selected = null; UI().hideUnit && UI().hideUnit(); }
    }
    return autoDeploy(ids[0]);
  }

  function summon() {
    if (game.phase !== 'playing') return false;
    if (game.gold < game.summonCost) { toast('골드가 부족합니다'); return false; }
    const id = summonMaterial();
    if (!id) return false;
    game.gold -= game.summonCost;
    game.summonAnim = 0.5;
    const tier = (M70.nodeDef(id) || {}).tier || 1;
    if (game.units.length < 11 && SLOTS.some(s => !s.unit)) {
      const slot = freeSlotNear();
      const u = makeUnit(id, slot);
      slot.unit = u; game.units.push(u);
      ring(slot.x, slot.y - 10, tier === 2 ? '#8ff0d8' : '#8fd8ff', 10, 80, 0.55, 5);
      burst(slot.x, slot.y - 40, 14, tier === 2 ? '#b8fff0' : '#bfeaff', 280, { grav: -40 });
    } else {
      addStock(id, 1);
    }
    A.summon();
    UI().flashSummon && UI().flashSummon(tier);
    return true;
  }

  /* ------------------------------------------------------------
     조합 (인연 조합식 · 최고신 4/5/6단계)
     ------------------------------------------------------------ */
  function craftInfo(id) {
    const rc = M70.recipeFor ? M70.recipeFor(id) : null;
    if (!rc) return null;
    const parts = rc.parts.map(p => {
      const have = owned(p.id);
      return { id: p.id, name: p.name, tier: p.tier, count: p.count, have, ok: have >= p.count };
    });
    const free = SLOTS.some(s => !s.unit);
    const def = M70.nodeDef(id) || {};
    return { id, kind: rc.kind, parts, free, def, ok: parts.every(p => p.ok) && (free || stockOf(id) >= 0) };
  }

  function consume(id, n) {
    let need = n;
    // 보관함 먼저
    const s = stockOf(id);
    if (s > 0) { const take = Math.min(s, need); addStock(id, -take); need -= take; }
    if (need <= 0) return true;
    for (let i = game.units.length - 1; i >= 0 && need > 0; i--) {
      const u = game.units[i];
      if (u.nodeId !== id) continue;
      if (u.slot) u.slot.unit = null;
      game.units.splice(i, 1);
      if (game.selected === u) { game.selected = null; UI().hideUnit && UI().hideUnit(); }
      need--;
    }
    return need <= 0;
  }

  function craft(id) {
    if (game.phase !== 'playing') { toast('전투 중에만 조합할 수 있습니다'); return false; }
    const info = craftInfo(id);
    if (!info) { toast('조합식을 찾을 수 없습니다'); return false; }
    const missing = info.parts.filter(p => !p.ok);
    if (missing.length) {
      toast('재료 부족 · ' + missing.map(p => p.name + ' ' + p.have + '/' + p.count).join(' · '));
      return false;
    }
    // 전부 검증 후 한 번에 소비
    for (const p of info.parts) consume(p.id, p.count);

    const def = info.def;
    const slot = SLOTS.find(s => !s.unit);
    let placed = null;
    if (slot) {
      placed = makeUnit(id, slot);
      placed.spawnT = 0; placed.merging = 0.55; placed.flash = 1;
      slot.unit = placed;
      game.units.push(placed);
      game.selected = placed;
      UI().showUnit && UI().showUnit(placed);
    } else {
      addStock(id, 1);
    }
    game.bestLevel = Math.max(game.bestLevel, def.tier);

    const big = def.tier >= 5;
    const px = placed ? placed.x : W / 2, py = placed ? placed.y : H / 2;
    ring(px, py - 20, big ? '#fff2c0' : def.tier >= 4 ? '#ffe08a' : def.tier === 3 ? '#c9a6ff' : '#8fd8ff', 20, big ? 240 : 130, 0.75, big ? 10 : 6);
    burst(px, py - 70, big ? 64 : 24, big ? '#ffe9a8' : '#ffd98a', big ? 560 : 320, { grav: -60, lifeMul: 1.3 });
    game.effects.push({ kind: 'pillar', x: px, y: py, life: 0.65, max: 0.65, color: big ? '#ffe9a8' : '#ffd98a' });
    if (def.tier >= 6) { banner('최종 진화 · ' + def.title); game.shake = 24; A.mythic(); }
    else if (def.tier === 5) { banner('신격 각성 · ' + def.title); game.shake = 18; A.mythic(); }
    else if (def.tier === 4) { banner('최고신 강림 · ' + def.name); game.shake = 14; A.merge(); }
    else A.merge();
    floater(px, py - 150, def.title, big ? '#fff4c0' : '#ffe6a0', big ? 40 : 30, true);
    toast(def.title + ' 조합 완료');
    UI().recipeRefresh && UI().recipeRefresh();
    return true;
  }

  // 아래 단계부터 가능한 만큼 반복 조합
  function craftAll() {
    let made = 0;
    for (let guard = 0; guard < 300; guard++) {
      let did = 0;
      const ids = Object.keys(M70.RECIPES || {}).sort((a, b) => {
        const da = M70.nodeDef(a), db = M70.nodeDef(b);
        return (da ? da.tier : 9) - (db ? db.tier : 9);
      });
      for (const id of ids) {
        const info = craftInfo(id);
        if (info && info.ok) { if (craft(id)) { did++; made++; } }
      }
      if (!did) break;
    }
    if (!made) toast('조합할 수 있는 재료가 없습니다');
    else toast('자동 조합 ' + made + '회 완료');
    return made;
  }

  function sellUnit(u) {
    if (!u) return;
    const val = Math.round(28 * Math.pow(1.9, u.tier - 1));
    game.gold += val;
    if (u.slot) u.slot.unit = null;
    game.units = game.units.filter(x => x !== u);
    if (game.selected === u) { game.selected = null; UI().hideUnit && UI().hideUnit(); }
    A.coin();
    floater(u.x, u.y - 90, '+' + fmt(val), '#ffd98a', 30, true);
    ring(u.x, u.y - 20, '#ffd98a', 8, 70, 0.4, 3);
    toast('판매 +' + fmt(val) + 'G');
  }

  /* ------------------------------------------------------------
     전투 스탯 계산
     ------------------------------------------------------------ */
  function uAtk(u) {
    let v = u.def.dmg;
    if (u.buff && u.buff.atk) v *= (1 + u.buff.atk);
    if (u.st && u.st.rage) v *= (1 + Math.min(0.15, u.st.rage * 0.01));
    return v;
  }
  function uRate(u) {
    let mul = 1;
    if (u.buff && u.buff.aspd) mul += u.buff.aspd;
    if (u.st && u.st.stackAspd) mul += u.st.stackAspd;
    return u.def.rate / mul;
  }
  function uRange(u) {
    let v = u.def.range;
    if (u.buff && u.buff.range) v *= (1 + u.buff.range);
    return v;
  }

  /* ------------------------------------------------------------
     타겟팅
     ------------------------------------------------------------ */
  function enemiesInRange(u, range) {
    const out = [];
    const r2 = range * range;
    for (const e of game.enemies) {
      if (dist2(u.x, u.y - 30, e.x, e.y - e.h * 0.3) <= r2) out.push(e);
    }
    return out;
  }

  function pickTarget(u, range, mode) {
    const list = enemiesInRange(u, range == null ? uRange(u) : range);
    if (!list.length) return null;
    if (mode === 'highest') {
      let best = list[0];
      for (const e of list) if (e.hp > best.hp) best = e;
      return best;
    }
    if (mode === 'lowest') {
      let best = list[0];
      for (const e of list) if (e.hp / e.maxHp < best.hp / best.maxHp) best = e;
      return best;
    }
    let best = null, bt = -1;
    for (const e of list) if (e.t > bt) { bt = e.t; best = e; }
    return best;
  }

  function lineTargets(u, ang, width, range, max) {
    const out = [];
    const cx = u.x, cy = u.y - 30;
    for (const e of game.enemies) {
      const dx = e.x - cx, dy = (e.y - e.h * 0.3) - cy;
      const along = dx * Math.cos(ang) + dy * Math.sin(ang);
      if (along < 0 || along > range) continue;
      const perp = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
      if (perp > width) continue;
      out.push({ e, along });
    }
    out.sort((a, b) => a.along - b.along);
    return (max ? out.slice(0, max) : out).map(o => o.e);
  }

  function coneTargets(u, ang, deg, range, max) {
    const out = [];
    const half = deg * Math.PI / 360;
    const cx = u.x, cy = u.y - 30;
    for (const e of game.enemies) {
      const dx = e.x - cx, dy = (e.y - e.h * 0.3) - cy;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      let da = Math.abs(Math.atan2(dy, dx) - ang);
      if (da > Math.PI) da = Math.PI * 2 - da;
      if (da > half) continue;
      out.push({ e, d });
    }
    out.sort((a, b) => a.d - b.d);
    return (max ? out.slice(0, max) : out).map(o => o.e);
  }

  function nearbyEnemies(x, y, radius, max) {
    const out = [];
    for (const e of game.enemies) {
      const d = Math.hypot(e.x - x, (e.y - e.h * 0.3) - y);
      if (d <= radius) out.push({ e, d });
    }
    out.sort((a, b) => a.d - b.d);
    return (max ? out.slice(0, max) : out).map(o => o.e);
  }

  /* ------------------------------------------------------------
     피해 / 상태
     ------------------------------------------------------------ */
  function vulnMul(e) { return 1 + (e.vuln && e.vuln.t > 0 ? e.vuln.amp : 0); }

  function dealDamage(e, dmg, u, crit, opts) {
    if (!e || e.hp <= 0) return 0;
    opts = opts || {};
    let d = dmg * vulnMul(e);
    if (opts.amp) d *= (1 + opts.amp);
    if (e.duelT > 0 && u && e.duelBy === u.id) d *= 1.25;
    e.hp -= d;
    e.flash = 0.14;
    const hy = e.y - e.h * 0.72;
    floater(e.x + rand(-12, 12), hy, String(Math.round(d)), crit ? '#fff3b0' : '#ffffff', crit ? 34 : 23, crit);
    burst(e.x, hy + 8, crit ? 12 : 5, '#ffe4a0', 200, { grav: 260, sizeMul: crit ? 1.3 : 0.85 });
    if (u) u.kills += (e.hp <= 0 ? 1 : 0);
    if (e.hp <= 0 && !e.dead) killEnemy(e, u);
    return d;
  }

  function applySlow(e, pct, dur) {
    if (!e || e.hp <= 0) return;
    if (!e.slowPct || pct >= e.slowPct || e.slowT <= 0) { e.slowPct = Math.max(e.slowPct || 0, e.slowT > 0 ? pct : pct); }
    e.slowPct = Math.max(e.slowPct || 0, pct);
    e.slowT = Math.max(e.slowT || 0, dur);
  }
  function applyVuln(e, amp, dur) {
    if (!e || e.hp <= 0) return;
    if (!e.vuln) e.vuln = { amp: 0, t: 0 };
    e.vuln.amp = Math.max(e.vuln.amp, amp);
    e.vuln.t = Math.max(e.vuln.t, dur);
  }
  function applyDot(e, src, dmg, n) {
    if (!e || e.hp <= 0) return;
    if (!e.dots) e.dots = [];
    const exist = e.dots.find(d => d.src === src);
    if (exist) { exist.t = 1; exist.left = n; exist.dmg = dmg; return; }
    e.dots.push({ src, dmg, left: n, t: 1, tick: 0 });
  }
  function applyStun(e, dur) {
    if (!e) return;
    if (e.boss) dur *= 0.45;
    e.stun = Math.max(e.stun || 0, dur);
  }
  function executeCheck(e, pct, u) {
    if (!e || e.boss) return false;
    if (e.hp / e.maxHp <= pct) { e.hp = 0; killEnemy(e, u); return true; }
    return false;
  }

  function killEnemy(e, u) {
    if (e.dead) return;
    const i = game.enemies.indexOf(e);
    if (i < 0) return;
    e.dead = true;
    game.enemies.splice(i, 1);
    game.kills++;
    const g = Math.round(e.def.gold);
    game.gold += g;
    if (e.deathBurst) {
      ring(e.x, e.y - 20, '#b48cff', 6, 120, 0.4, 5);
      for (const o of nearbyEnemies(e.x, e.y - 20, 80)) dealDamage(o, e.deathBurst, null, false);
    }
    if (e.boss) {
      game.boss = null;
      game.shake = 26;
      ring(e.x, e.y - 40, '#ffcf7a', 20, 320, 1.0, 10);
      burst(e.x, e.y - 70, 70, '#ffc46a', 520, { grav: 160, lifeMul: 1.5 });
      A.death(); A.coin();
      floater(e.x, e.y - 140, '+' + fmt(g), '#ffe08a', 40, true);
      banner('BOSS DOWN');
      setTimeout(() => {
        if (game.phase === 'playing') {
          game.enemies.forEach(en => { if (!en.boss && !en.named) en.hp = 0; });
          game.enemies = game.enemies.filter(en => en.hp > 0 || en.boss);
        }
      }, 350);
    } else if (e.named) {
      game.named = null;
      game.shake = 14;
      ring(e.x, e.y - 30, '#c9a6ff', 12, 200, 0.7, 8);
      burst(e.x, e.y - 60, 32, '#d8bcff', 400, { grav: 120 });
      A.death(); A.coin();
      floater(e.x, e.y - 120, 'NAMED DOWN +' + fmt(g), '#e8d9ff', 30, true);
    } else {
      A.death();
      if (Math.random() < 0.4) A.coin();
      burst(e.x, e.y - e.h * 0.45, 12, e.type === 'brute' ? '#9ef0c0' : '#a8d8ff', 240, { grav: 300 });
      floater(e.x + rand(-8, 8), e.y - e.h * 0.8, '+' + g, '#ffd98a', 19);
      if (Math.random() < 0.6) game.effects.push({ kind: 'soul', x: e.x, y: e.y - e.h * 0.5, life: 0.55, max: 0.55, color: '#cfe9ff' });
    }
    if (game.selected && !game.units.includes(game.selected)) { game.selected = null; UI().hideUnit && UI().hideUnit(); }
  }

  /* ------------------------------------------------------------
     기본 공격 · 하위 재료 / 3단계 인연 고유 능력
     ------------------------------------------------------------ */
  const AB = {
    /** 능력에 따른 배율 */
    mult(u, e, ab) {
      const st = u.st;
      const dist = Math.hypot(e.x - u.x, (e.y - e.h * 0.3) - (u.y - 30)) / D;
      const lowHp = e.hp / e.maxHp;
      switch (ab.k) {
        case 'flatAtk': return 1 + ab.v;
        case 'flatAspd': return 1;
        case 'flatRange': return 1;
        case 'firstHit':
          if (!st.seen) st.seen = {};
          if (!st.seen[e.id]) { st.seen[e.id] = 1; return 1 + ab.v; }
          return 1;
        case 'everyNth': return (st.hits % ab.n === 0) ? 1 + ab.v : 1;
        case 'everyNthLine': return (st.hits % ab.n === 0) ? 1 + ab.v : 1;
        case 'everyNthSplash': return (st.hits % ab.n === 0) ? 1 + ab.v : 1;
        case 'everyNthSlow': return (st.hits % ab.n === 0) ? 1 + ab.v : 1;
        case 'streak': return (st.streak >= ab.n) ? 1 + ab.v : 1;
        case 'lowhp': return lowHp <= ab.below ? 1 + ab.v : 1;
        case 'highhp': return lowHp >= ab.above ? 1 + ab.v : 1;
        case 'boss': return (e.boss || e.named) ? 1 + ab.v : 1;
        case 'slowTarget': return (e.slowT > 0) ? 1 + ab.v : 1;
        case 'noSlow': return (e.slowT > 0) ? 1 : 1 + ab.v;
        case 'isolated': {
          let n = 0;
          for (const o of game.enemies) if (o !== e && dist2(o.x, o.y, e.x, e.y) < 140 * 140) n++;
          return n === 0 ? 1 + ab.v : 1;
        }
        case 'far': return dist >= ab.d ? 1 + ab.v : 1;
        case 'near': return dist <= ab.d ? 1 + ab.v : 1;
        case 'crowd': return enemiesInRange(u, uRange(u)).length >= ab.n ? 1 + ab.v : 1;
        case 'stackAspd': return 1;
        case 'markSelf': return st.markSelf > 0 ? 1 + ab.v : 1;
        case 'prepNext': return st.prep > 0 ? 1 + (e.boss && ab.bossV ? ab.bossV : ab.v) : 1;
        case 'support': return ab.base || 1;
        case 'multi3': return ab.v;
        case 'splash1': return 1;
        case 'circleAdd': return ab.base || 1;
        case 'lineAdd': return 1;
        case 'cone3': return ab.v ? ab.v[0] : 1;
        case 'firstEnemy': {
          if (!st.seen) st.seen = {};
          if (!st.seen[e.id]) { st.seen[e.id] = 1; return ab.v; }
          return 1;
        }
        case 'heavy': return ab.v || 1;
        case 'dot': return ab.first || 1;
        case 'slowOnHit': return 1;
        default: return ab.v && ab.v > 1 ? ab.v : 1;
      }
    }
  };

  function basicAttack(u, tgt) {
    const ab = u.def.ability || { k: 'none', v: 1 };
    const st = u.st;
    st.hits++;
    const streakSame = st.lastTarget === tgt.id;
    st.streak = streakSame ? st.streak + 1 : 1;
    st.lastTarget = tgt.id;

    if (u.family === 'ares' && u.tier >= 5) {
      u.st.rage = Math.min(15, (u.st.rage || 0) + 1);
      game.skillStats['ares|끝없는 투쟁'] = (game.skillStats['ares|끝없는 투쟁'] || 0) + 1;
    }
    const base = uAtk(u);
    let mult = AB.mult(u, tgt, ab);
    const hits = [];
    let extraTargets = [];
    let slow = null, vuln = null, dotSpec = null;

    switch (ab.k) {
      case 'multi3':
        for (let i = 0; i < 3; i++) hits.push({ e: tgt, m: ab.v });
        break;
      case 'splash1': {
        hits.push({ e: tgt, m: 1 });
        const others = nearbyEnemies(tgt.x, tgt.y - tgt.h * 0.3, ab.r * D, 2).filter(e => e !== tgt);
        if (others[0]) hits.push({ e: others[0], m: ab.v });
        break;
      }
      case 'cone3': {
        const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x);
        const list = coneTargets(u, ang, ab.deg, uRange(u), 3);
        if (!list.length) list.push(tgt);
        list.forEach((e, i) => hits.push({ e, m: i === 0 ? (ab.v[0] || 1) : (ab.v[i] || 0.45) }));
        if (ab.slow) slow = ab.slow;
        break;
      }
      case 'lineAdd': {
        const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x);
        hits.push({ e: tgt, m: 1 });
        const line = lineTargets(u, ang, ab.w * D, uRange(u), 6).filter(e => e !== tgt);
        line.slice(0, ab.extra).forEach(e => hits.push({ e, m: ab.v }));
        break;
      }
      case 'circleAdd': {
        hits.push({ e: tgt, m: ab.base || 1 });
        const near = nearbyEnemies(tgt.x, tgt.y - tgt.h * 0.3, ab.r * D, 4).filter(e => e !== tgt);
        near.slice(0, ab.extra).forEach(e => hits.push({ e, m: ab.v }));
        slow = { p: 0.15, d: 1.2 };
        break;
      }
      case 'everyNthSplash': {
        hits.push({ e: tgt, m: mult });
        if (st.hits % ab.n === 0) {
          const near = nearbyEnemies(tgt.x, tgt.y - tgt.h * 0.3, ab.r * D, 2).filter(e => e !== tgt);
          if (near[0]) hits.push({ e: near[0], m: ab.extra });
        }
        break;
      }
      case 'everyNthLine': {
        hits.push({ e: tgt, m: mult });
        if (st.hits % ab.n === 0) {
          const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x);
          const line = lineTargets(u, ang, 0.5 * D, uRange(u), 4).filter(e => e !== tgt);
          if (line[0]) hits.push({ e: line[0], m: ab.extra });
        }
        break;
      }
      case 'slowOnHit': slow = { p: ab.p, d: ab.d }; hits.push({ e: tgt, m: 1 }); break;
      case 'dot': {
        hits.push({ e: tgt, m: ab.first || 1 });
        dotSpec = { n: ab.n, dmg: uAtk(u) * ab.dmg };
        break;
      }
      case 'support': {
        hits.push({ e: tgt, m: ab.base || 1 });
        st.supportT = (st.supportT || 0) + uRate(u);
        if (st.supportT >= ab.every) {
          st.supportT = 0;
          const allies = game.units.filter(x => x !== u && dist2(x.x, x.y, u.x, u.y) < (3 * D) * (3 * D));
          if (allies.length) {
            const ally = pick(allies);
            const b = {}; b[ab.stat] = ab.v;
            applyBuff(ally, b, ab.dur);
            game.effects.push({ kind: 'aura', x: ally.x, y: ally.y - 20, color: '#ffe9a8', r0: 10, r1: 60, life: 0.5, max: 0.5 });
            floater(ally.x, ally.y - 110, (ab.stat === 'atk' ? '공격' : ab.stat === 'aspd' ? '공속' : '사거리') + ' +' + Math.round(ab.v * 100) + '%', '#ffe9a8', 18);
          }
        }
        break;
      }
      case 'prepSlow': case 'prepSlowNext': {
        hits.push({ e: tgt, m: 1 });
        if (st.prep > 0) { slow = { p: ab.p || 0.06, d: ab.d || 1 }; st.prep = 0; }
        break;
      }
      case 'stackAspd': {
        hits.push({ e: tgt, m: 1 });
        st.stackAspd = Math.min(ab.max * ab.per, (st.stackAspd || 0) + ab.per);
        st.stackAspdT = 6;
        break;
      }
      case 'streakAspd': {
        hits.push({ e: tgt, m: 1 });
        if (st.streak >= ab.n) applyBuff(u, { aspd: ab.v }, ab.dur);
        break;
      }
      case 'markSelf': {
        hits.push({ e: tgt, m: mult });
        if (st.markSelf > 0) st.markSelf = 0;
        else st.markSelf = 1;
        break;
      }
      case 'prepNext': {
        const ready = st.prep > 0;
        hits.push({ e: tgt, m: mult });
        if (ready) st.prep = 0;
        break;
      }
      default:
        hits.push({ e: tgt, m: mult });
    }

    const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x);
    const sp = u.fx || (window.MOTION ? window.MOTION.spec(u.def) : null);
    const isGod = u.tier >= 4 && !!u.def.god;
    // 시각 효과 : 캐릭터별 고유 투사체 · 계열별 피격 이펙트
    if (u.def.atk === 'arrow') {
      game.projectiles.push({
        kind: 'arrow', x: u.x + 20 * u.facing, y: u.y - 74, target: tgt,
        tx: tgt.x, ty: tgt.y - tgt.h * 0.55, speed: 1500, dmg: 0, crit: false, life: 1.2,
        shape: sp ? sp.proj : 'arrow',
        c1: sp ? sp.c1 : '#fff4c8', c2: sp ? sp.c2 : '#ffae2e', glow: sp ? sp.glow : '#ffd166',
        impact: sp,
        payload: { hits, u, slow, vuln, dotSpec }
      });
      A.arrow();
    } else {
      if (isGod) {
        drawAttackFx(u, tgt, ang, hits.length);
        if (window.MOTION) {
          const extra = window.MOTION.signFx(u.x, u.y, u.facing, sp) || [];
          extra.forEach(e => game.effects.push(e));
        }
      } else {
        spawnAttackVisual(u, tgt, sp, ang);
      }
      hits.forEach(h => dealDamage(h.e, base * h.m, u, Math.random() < 0.1 + ((u.buff && u.buff.crit) || 0)));
      if (slow) hits.forEach(h => applySlow(h.e, slow.p, slow.d));
      if (vuln) hits.forEach(h => applyVuln(h.e, vuln.amp, vuln.d));
      if (dotSpec) applyDot(tgt, u.id, dotSpec.dmg, dotSpec.n);
    }
    // 명중 후 처리
    if (ab.k === 'markSelf' && st.markSelf === 1) st.markSelf = 1;
    if (ab.k === 'prepNext' && st.prep === 0) st.prep = -1; // 예약 표시
    return true;
  }

  /** 캐릭터별 공격 투사체 (검기·창광·화살·시전 오브·발톱·충격파 등) */
  function spawnAttackVisual(u, tgt, sp, ang) {
    if (!sp || !window.MOTION) return;
    const speed = sp.trail === 'thrust' ? 2200 : sp.trail === 'arc' ? 1900 : sp.trail === 'bow' ? 1750
      : sp.trail === 'glyph' ? 1250 : sp.trail === 'claw' ? 2050 : sp.trail === 'cross' ? 2400 : 1650;
    game.projectiles.push({
      kind: 'mv', x: u.x + u.facing * 24, y: u.y - 64, target: tgt,
      tx: tgt.x, ty: tgt.y - tgt.h * 0.55, speed, dmg: 0, crit: false, life: 1.0,
      shape: sp.proj, c1: sp.c1, c2: sp.c2, glow: sp.glow, impact: sp, payload: null
    });
  }

  function drawAttackFx(u, tgt, ang, n) {
    const ty = tgt.y - tgt.h * 0.55;
    if (u.def.atk === 'beam') {
      game.effects.push({ kind: 'beam', x1: u.x + 34 * u.facing, y1: u.y - 78, x2: tgt.x, y2: ty, life: 0.2, max: 0.2, color: '#fff2c0' });
      game.effects.push({ kind: 'slash', x: tgt.x, y: ty, life: 0.26, max: 0.26, ang: rand(-0.6, 0.6) });
    } else if (u.def.atk === 'thrust') {
      const reach = uRange(u) * 0.9;
      game.effects.push({ kind: 'spear', x1: u.x, y1: u.y - 44, x2: u.x + Math.cos(ang) * reach, y2: u.y - 20 + Math.sin(ang) * reach * 0.5, life: 0.18, max: 0.18, ang });
    } else if (u.def.atk === 'chain' || u.def.atk === null) {
      const pts = [{ x: u.x + 10 * u.facing, y: u.y - 96 }, { x: tgt.x, y: ty }];
      game.effects.push({ kind: 'lightning', pts, life: 0.24, max: 0.24, seed: Math.random() * 999 });
    } else {
      game.effects.push({ kind: 'slash', x: tgt.x, y: ty, life: 0.24, max: 0.24, ang: rand(-0.6, 0.6) });
    }
  }

  function applyBuff(u, buff, dur) {
    if (!u) return;
    const cur = u.buff && u.buff.t > 0 ? u.buff : {};
    const nb = { t: Math.max(dur, cur.t || 0), max: Math.max(dur, cur.max || 0) };
    ['atk', 'aspd', 'range', 'cd', 'crit', 'skill'].forEach(k => {
      nb[k] = Math.max(cur[k] || 0, buff[k] || 0);
    });
    u.buff = nb;
    game.effects.push({ kind: 'aura', x: u.x, y: u.y - 18, color: '#ffe9a8', r0: 8, r1: 66, life: 0.55, max: 0.55 });
  }

  /* ------------------------------------------------------------
     56스킬 실행
     ------------------------------------------------------------ */
  function skillTarget(u, sk) {
    const range = Math.max(uRange(u), (sk.range || 0) * D);
    return pickTarget(u, range, sk.pick || (sk.shape === 'single' && u.family === 'hades' ? 'lowest' : null));
  }

  function skillDmgOf(u, mult) {
    let v = uAtk(u) * mult;
    if (u.buff && u.buff.skill) v *= (1 + u.buff.skill);
    return v;
  }

  function castSkill(u, idx) {
    const list = M70.skillsOf ? M70.skillsOf(u.family) : [];
    const sk = list[idx];
    if (!sk || sk.t > u.tier) return false;
    if (sk.shape === 'charge' || sk.shape === 'rage') return false;

    const tgt = skillTarget(u, sk);
    if (!tgt) return false;
    // 제우스 뇌전 축적 : 3회마다 강화
    let amp = 1, extraTargets = 0;
    if (u.family === 'zeus' && u.st.charge >= 3) {
      amp = 1.7; extraTargets = 2; u.st.charge = 0;
      game.skillStats['zeus|뇌전 축적'] = (game.skillStats['zeus|뇌전 축적'] || 0) + 1;
      ring(u.x, u.y - 30, '#9fe4ff', 10, 150, 0.5, 7);
      floater(u.x, u.y - 150, '뇌전 축적', '#bfe9ff', 22);
    }
    if (u.family === 'zeus' && sk.shape !== 'charge') u.st.charge++;

    const ang = Math.atan2(tgt.y - u.y, tgt.x - u.x);
    const crit = Math.random() < (0.12 + ((u.buff && u.buff.crit) || 0));
    const hits = [];
    const col = (M70.GODS[u.family] || {}).color || '#ffe6a0';

    const applyOn = (e, mult, opts) => {
      const d = skillDmgOf(u, mult * amp);
      dealDamage(e, d, u, crit, opts);
      if (sk.slow) applySlow(e, sk.slow.p, sk.slow.d);
      if (sk.vuln) applyVuln(e, sk.vuln.amp, sk.vuln.d);
      if (sk.stun) applyStun(e, sk.stun);
      if (sk.dot) applyDot(e, u.id, skillDmgOf(u, sk.dot.dmg), sk.dot.n);
      if (sk.exec) executeCheck(e, sk.exec, u);
      if (sk.deathBurst) e.deathBurst = skillDmgOf(u, sk.deathBurst.dmg);
      if (sk.duel) { e.duelBy = u.id; e.duelT = 6; }
      hits.push(e);
    };

    const skillBonus = (e, m) => {
      let mult = m;
      const b = sk.bonus;
      if (b) {
        if (b.kind === 'lowhp' && e.hp / e.maxHp <= b.below) mult *= (1 + b.add);
        if (b.kind === 'marked' && ((e.mark && e.mark.t > 0) || (e.vuln && e.vuln.t > 0))) mult *= (1 + b.add);
        if (b.kind === 'markedOrDot' && (((e.mark && e.mark.t > 0) || (e.vuln && e.vuln.t > 0)) || (e.dots && e.dots.length))) mult *= (1 + b.add);
      }
      return mult;
    };

    switch (sk.shape) {
      case 'single': {
        drawSkillFx(u, tgt, ang, 'single', sk, col);
        applyOn(tgt, skillBonus(tgt, sk.dmg));
        break;
      }
      case 'multi': {
        const m = sk.dmg;
        for (let i = 0; i < sk.hits; i++) {
          if (tgt.hp <= 0) break;
          const mm = Array.isArray(m) ? m[Math.min(i, m.length - 1)] : m;
          drawSkillFx(u, tgt, ang, 'multi', sk, col);
          applyOn(tgt, skillBonus(tgt, mm));
        }
        if (sk.maxStacks && u.st) u.st.rage = 15;
        if (sk.buff) applyBuff(u, sk.buff, sk.dur || 4);
        break;
      }
      case 'chain': {
        const pts = [{ x: u.x + 10 * u.facing, y: u.y - 96 }];
        let cur = tgt;
        const chain = [tgt];
        const maxN = sk.targets + extraTargets;
        while (chain.length < maxN) {
          let best = null, bd = 1e9;
          for (const e of game.enemies) {
            if (chain.includes(e)) continue;
            let d;
            if (sk.chainRule === 'radius') d = dist2(tgt.x, tgt.y, e.x, e.y);
            else d = dist2(cur.x, cur.y, e.x, e.y);
            if (d < bd) { bd = d; best = e; }
          }
          if (!best) break;
          if (sk.chainRule === 'radius') { if (bd > (sk.chainR * D) * (sk.chainR * D)) break; }
          else if (bd > (sk.chainR * D) * (sk.chainR * D)) break;
          chain.push(best); cur = best;
        }
        chain.forEach(e => pts.push({ x: e.x, y: e.y - e.h * 0.55 }));
        game.effects.push({ kind: 'lightning', pts, life: 0.3, max: 0.3, seed: Math.random() * 999 });
        chain.forEach((e, i) => applyOn(e, sk.dmg * Math.pow(0.85, i)));
        break;
      }
      case 'line': {
        const range = uRange(u) * 1.15;
        const width = sk.width * D;
        const list = lineTargets(u, ang, width, range, sk.all ? 99 : (sk.targets || 99));
        game.effects.push({ kind: 'lineAoe', x: u.x, y: u.y - 24, ang, len: range, w: width * 2, life: 0.42, max: 0.42, color: col });
        if (!list.length) list.push(tgt);
        list.forEach((e, i) => {
          let m = sk.dmg;
          if (sk.bonus && sk.bonus.kind === 'perPierce') m *= (1 + sk.bonus.add * i);
          applyOn(e, skillBonus(e, m));
        });
        if (sk.endCircle) {
          const ex = u.x + Math.cos(ang) * range, ey = u.y - 24 + Math.sin(ang) * range;
          game.effects.push({ kind: 'aoeCircle', x: ex, y: ey, r: sk.endCircle.radius * D, life: 0.5, max: 0.5, color: col });
          nearbyEnemies(ex, ey, sk.endCircle.radius * D).forEach(e => applyOn(e, sk.endCircle.dmg));
        }
        break;
      }
      case 'cone': {
        const list = coneTargets(u, ang, sk.deg, uRange(u) * 1.1, sk.targets || 4);
        game.effects.push({ kind: 'cone', x: u.x, y: u.y - 24, ang, deg: sk.deg, r: uRange(u) * 1.1, life: 0.45, max: 0.45, color: col });
        if (!list.length) list.push(tgt);
        list.forEach(e => applyOn(e, sk.dmg));
        break;
      }
      case 'circle': {
        const radius = sk.radius * D;
        const cx = tgt.x, cy = tgt.y - tgt.h * 0.3;
        game.effects.push({ kind: 'aoeCircle', x: cx, y: cy, r: radius, life: 0.6, max: 0.6, color: col });
        const ticks = sk.ticks || 1;
        const list = nearbyEnemies(cx, cy, radius);
        if (!list.length) list.push(tgt);
        for (let t = 0; t < ticks; t++) {
          list.forEach(e => { if (e.hp > 0) applyOn(e, sk.dmg); });
        }
        if (sk.chain) {
          const extra = nearbyEnemies(cx, cy, radius * 2).filter(e => list.indexOf(e) < 0).slice(0, sk.chain.n);
          extra.forEach(e => {
            game.effects.push({ kind: 'lightning', pts: [{ x: cx, y: cy }, { x: e.x, y: e.y - e.h * 0.5 }], life: 0.25, max: 0.25, seed: Math.random() * 999 });
            applyOn(e, sk.chain.dmg);
          });
        }
        break;
      }
      case 'multiTargets': {
        const radius = (sk.radius || 2.6) * D;
        let pool = game.enemies.slice();
        if (sk.pick === 'highest') {
          pool.sort((a, b) => b.hp - a.hp);
        } else if (sk.random) {
          pool = nearbyEnemies(tgt.x, tgt.y - tgt.h * 0.3, radius);
          pool.sort(() => Math.random() - 0.5);
        } else {
          pool = nearbyEnemies(tgt.x, tgt.y - tgt.h * 0.3, radius);
        }
        if (!pool.length) pool = [tgt];
        for (let i = 0; i < sk.hits; i++) {
          const e = pool[i % pool.length];
          if (!e || e.hp <= 0) continue;
          game.effects.push({ kind: 'lightning', pts: [{ x: u.x, y: u.y - 90 }, { x: e.x, y: e.y - e.h * 0.5 }], life: 0.26, max: 0.26, seed: Math.random() * 999 });
          applyOn(e, sk.dmg);
        }
        break;
      }
      case 'cross': {
        drawSkillFx(u, tgt, ang, 'multi', sk, col);
        applyOn(tgt, sk.dmg);
        const side = nearbyEnemies(tgt.x, tgt.y - tgt.h * 0.3, 1.6 * D, 4).filter(e => e !== tgt).slice(0, 2);
        side.forEach(e => {
          game.effects.push({ kind: 'fire', x: e.x, y: e.y - e.h * 0.4, life: 0.35, max: 0.35 });
          applyOn(e, sk.side);
        });
        break;
      }
      case 'buffAllies': {
        const radius = sk.radius >= 90 ? 4000 : sk.radius * D;
        const allies = game.units.filter(a => a !== u && dist2(a.x, a.y, u.x, u.y) <= radius * radius);
        if (sk.self) allies.push(u);
        allies.forEach(a => applyBuff(a, sk.buff, sk.dur));
        game.effects.push({ kind: 'aura', x: u.x, y: u.y - 24, color: col, r0: 12, r1: sk.radius >= 90 ? 400 : sk.radius * D, life: 0.7, max: 0.7 });
        floater(u.x, u.y - 160, sk.n, col, 22);
        A.upgrade();
        break;
      }
      case 'buffSelf': {
        applyBuff(u, sk.buff, sk.dur);
        game.effects.push({ kind: 'aura', x: u.x, y: u.y - 24, color: col, r0: 10, r1: 80, life: 0.6, max: 0.6 });
        break;
      }
      case 'echo': {
        const last = u.st.lastSkill;
        game.effects.push({ kind: 'ring', x: u.x, y: u.y - 20, color: col, r0: 6, r1: 120, life: 0.5, max: 0.5, w: 5 });
        if (last) {
          game.pending = game.pending || [];
          game.pending.push({ t: sk.delay, fn: () => {
            const lt = pickTarget(u, uRange(u) * 1.4);
            if (!lt) return;
            drawSkillFx(u, lt, 0, 'multi', sk, col);
            dealDamage(lt, skillDmgOf(u, last.dmg * sk.mult), u, false);
          } });
        }
        applyOn(tgt, sk.dmg * 0.5);
        break;
      }
      case 'returnHit': {
        drawSkillFx(u, tgt, ang, 'single', sk, col);
        applyOn(tgt, sk.dmg);
        game.pending = game.pending || [];
        game.pending.push({ t: sk.delay, fn: () => {
          if (tgt.hp > 0 && game.enemies.includes(tgt)) {
            game.effects.push({ kind: 'lightning', pts: [{ x: u.x, y: u.y - 90 }, { x: tgt.x, y: tgt.y - tgt.h * 0.5 }], life: 0.25, max: 0.25, seed: Math.random() * 999 });
            dealDamage(tgt, skillDmgOf(u, sk.dmg), u, false);
          }
        } });
        break;
      }
    }

    u.st.lastSkill = sk;
    u.st.lastSkillAt = game.time;
    u.atkDur = 0.34; u.atk = { t: 0, dur: 0.34 };
    /* 스킬 시전 모션 : 평타와 구분되는 준비 오라 → 발동 폭발 */
    u.cast = {
      t: 0, dur: 0.78 + (u.tier >= 6 ? 0.22 : u.tier >= 5 ? 0.12 : 0),
      name: sk.n, color: col, shape: sk.shape, tier: u.tier, facing: u.facing
    };
    u.castFlash = 1;
    game.totalCasts++;
    game.skillLog.push({ t: Math.round(game.time * 10) / 10, family: u.family, tier: u.tier, skill: sk.n, targets: hits.length });
    const statKey = u.family + '|' + sk.n;
    game.skillStats[statKey] = (game.skillStats[statKey] || 0) + 1;
    if (game.skillLog.length > 40) game.skillLog.shift();
    floater(u.x, u.y - 122 - Math.random() * 14, sk.n, col, 15);
    // 스킬별 사운드
    const s = A.skill ? A.skill.bind(A) : (sk.shape === 'chain' ? A.thunder : A.slash);
    try { s && s(); } catch (e) {}
    return true;
  }

  function drawSkillFx(u, tgt, ang, kind, sk, col) {
    const ty = tgt.y - tgt.h * 0.55;
    if (kind === 'multi') game.effects.push({ kind: 'fire', x: tgt.x, y: ty, life: 0.3, max: 0.3 });
    if (sk.shape === 'single' && u.def.atk === 'arrow') {
      game.projectiles.push({ kind: 'arrow', x: u.x + 20 * u.facing, y: u.y - 74, target: tgt, tx: tgt.x, ty, speed: 2000, dmg: 0, crit: true, life: 1.2, payload: null });
    } else {
      game.effects.push({ kind: 'slash', x: tgt.x, y: ty, life: 0.3, max: 0.3, ang: rand(-0.8, 0.8), color: col });
    }
    game.effects.push({ kind: 'rune', x: tgt.x, y: ty, life: 0.5, max: 0.5, color: col });
  }

  /* ------------------------------------------------------------
     waves (30웨이브 · 5배수 네임드 / 10배수 보스)
     ------------------------------------------------------------ */
  function chapterInfo() { return CHAPTERS[(game.chapter - 1) % CHAPTERS.length]; }

  function bossKeyFor(wave) {
    const idx = (Math.floor(wave / 10) - 1 + (game.chapter - 1) * 3) % BOSSES.length;
    return BOSSES[(idx + BOSSES.length) % BOSSES.length].key;
  }

  function buildWave(wave) {
    const chapterMul = 1 + (game.chapter - 1) * 1.6;
    const baseHp = 46 * Math.pow(1.155, wave - 1) * chapterMul;
    const count = 8 + 2 * wave;                     // M70 규칙
    const interval = Math.max(0.26, 0.78 - wave * 0.018);
    const queue = [];
    for (let i = 0; i < count; i++) {
      const isBrute = wave >= 3 && i % 4 === 3;
      queue.push({ type: isBrute ? 'brute' : 'skeleton', t: i * interval, hp: baseHp * (isBrute ? 2.6 : 1) });
    }
    const isBoss = wave % 10 === 0;
    const isNamed = wave % 5 === 0 && !isBoss;
    if (isBoss) {
      const bk = bossKeyFor(wave);
      const bd = ENEMIES['boss:' + bk];
      queue.push({ type: 'boss:' + bk, t: count * interval * 0.62, hp: baseHp * 15, boss: true, name: bd.name });
    } else if (isNamed) {
      const bk = bossKeyFor(wave);
      const bd = ENEMIES['boss:' + bk];
      queue.push({
        type: 'named:' + bk, t: count * interval * 0.7, hp: baseHp * 6.5, named: true,
        name: NAMED_NAMES[(wave / 5 - 1) % NAMED_NAMES.length]
      });
    }
    queue.sort((a, b) => a.t - b.t);
    return queue;
  }

  function startWave() {
    game.waveState = 'spawning';
    game.waveElapsed = 0;
    game.spawnQueue = buildWave(game.wave);
    game.spawnIdx = 0;
    A.wave();
    banner('WAVE ' + game.wave + ' / ' + WAVES);
    const wNow = game.wave;
    if (wNow % 10 === 0) {
      setTimeout(() => { if (game.phase === 'playing' && game.wave === wNow) { banner('BOSS'); A.boss(); game.shake = 16; } }, 1100);
    } else if (wNow % 5 === 0) {
      setTimeout(() => { if (game.phase === 'playing' && game.wave === wNow) { banner('NAMED'); A.boss(); game.shake = 10; } }, 1100);
    }
  }

  function spawnEnemy(item) {
    let def;
    if (item.type.startsWith('named:')) {
      const bk = item.type.slice(6);
      const bd = ENEMIES['boss:' + bk];
      def = { img: bd.img, speed: 30, gold: 60, h: Math.round(bd.h * 0.72), w: Math.round(bd.w * 0.8), named: true, name: item.name, key: bk };
    } else {
      def = ENEMIES[item.type];
    }
    if (!def) return;
    if (def.key) preloadBossPoses(def.key);
    const e = {
      id: nextId(), type: item.type, def,
      maxHp: item.hp, hp: item.hp,
      t: 0, speed: def.speed * rand(0.94, 1.06),
      x: 0, y: 0, ang: 0, h: def.h, w: def.w,
      flash: 0, boss: !!def.boss, named: !!def.named, born: 0.35,
      slowT: 0, slowPct: 0, stun: 0, vuln: { amp: 0, t: 0 }, dots: [],
      duelT: 0, duelBy: 0, name: item.name || def.name || null
    };
    const p = pathAt(0);
    e.x = p.x; e.y = p.y; e.ang = p.ang;
    game.enemies.push(e);
    if (e.boss) {
      game.boss = e; game.bossMax = e.maxHp;
      ring(e.x, e.y - 40, '#ff8a6a', 20, 220, 0.9, 8);
      burst(e.x, e.y - 60, 40, '#ff9a6a', 380, { grav: -80 });
    } else if (e.named) {
      game.named = e;
      ring(e.x, e.y - 30, '#c9a6ff', 14, 150, 0.7, 6);
      burst(e.x, e.y - 50, 26, '#d8bcff', 320, { grav: -60 });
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
      const bonus = 40 + game.wave * 10;
      game.gold += bonus;
      if (game.wave >= WAVES) { victory(); return; }
      game.wave++;
      game.waveState = 'countdown';
      game.countdown = 4;
      toast('웨이브 ' + (game.wave - 1) + ' 클리어 · 골드 +' + fmt(bonus));
      UI().recipeRefresh && UI().recipeRefresh();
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
    game.boss = null; game.named = null;
    game.gold += 400;
    game.phase = 'playing';
    UI().hideResult && UI().hideResult();
    banner('CHAPTER ' + chapterInfo().num);
  }
  function restart() {
    game.phase = 'playing';
    game.gold = 620;
    game.chapter = 1;
    game.wave = 1;
    game.waveState = 'countdown';
    game.countdown = 9;
    game.enemies.length = 0;
    game.units.length = 0;
    game.stock = {};
    game.projectiles.length = 0;
    game.effects.length = 0;
    game.particles.length = 0;
    game.floaters.length = 0;
    game.kills = 0; game.bestLevel = 1; game.boss = null; game.named = null;
    game.oddsLvl = 1; game.oddsCost = 260;
    game.selected = null;
    game.skillLog = [];
    SLOTS.forEach(s => s.unit = null);
    UI().hideUnit && UI().hideUnit();
    UI().hideResult && UI().hideResult();
  }

  /* ------------------------------------------------------------
     update
     ------------------------------------------------------------ */
  function updateStatuses(dt) {
    for (const e of game.enemies) {
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowPct = 0; }
      if (e.stun > 0) e.stun -= dt;
      if (e.vuln && e.vuln.t > 0) { e.vuln.t -= dt; if (e.vuln.t <= 0) e.vuln.amp = 0; }
      if (e.duelT > 0) e.duelT -= dt;
      if (e.dots && e.dots.length) {
        for (let i = e.dots.length - 1; i >= 0; i--) {
          const d = e.dots[i];
          d.t -= dt;
          if (d.t <= 0) {
            d.t = 1; d.left--;
            if (e.hp > 0) {
              e.hp -= d.dmg;
              floater(e.x, e.y - e.h * 0.7, String(Math.round(d.dmg)), '#ffb060', 18);
              burst(e.x, e.y - e.h * 0.6, 4, '#ff9a4a', 120, { grav: -30 });
              if (e.hp <= 0) killEnemy(e, null);
            }
            if (d.left <= 0) e.dots.splice(i, 1);
          }
        }
      }
    }
  }

  function tickUnits(dt) {
    for (const u of game.units) {
      u.bob += dt;
      u.attack = Math.max(0, u.attack - dt);
      u.flash = Math.max(0, u.flash - dt);
      u.spawnT = Math.max(0, u.spawnT - dt);
      u.merging = Math.max(0, u.merging - dt);
      if (u.buff) { u.buff.t -= dt; if (u.buff.t <= 0) u.buff = null; }
      if (u.st.stackAspdT > 0) {
        u.st.stackAspdT -= dt;
        if (u.st.stackAspdT <= 0) u.st.stackAspd = 0;
      }
      // 준비형 능력 타이머
      const ab = u.def.ability || {};
      if (ab.k === 'prepNext' || ab.k === 'prepSlow' || ab.k === 'prepSlowNext') {
        if (u.st.prep <= 0) { u.st.prep = -(ab.t || 6); }
        u.st.prep += dt;
        if (u.st.prep > 0) u.st.prep = 1; // 발동 대기
        if (u.st.prep === 1 && u.st.lastHitAt && game.time - u.st.lastHitAt > (ab.t || 6)) u.st.prep = 1;
      }
      if (u.st.markSelf > 0) u.st.markSelfT = (u.st.markSelfT || 0) + dt;
      if (u.atk) {
        u.atk.t += dt;
        if (u.atk.t >= u.atk.dur) u.atk = null;
      }
      /* 스킬 시전 모션 타이머 */
      if (u.cast) {
        u.cast.t += dt;
        if (u.cast.t >= u.cast.dur) u.cast = null;
      }
      u.x += (u.tx - u.x) * Math.min(1, dt * 14);
      u.y += (u.ty - u.y) * Math.min(1, dt * 14);
      if (u.spawnT > 0) continue;

      // 스킬 쿨다운
      if (u.tier >= 4 && u.def.god) {
        const list = M70.skillsOf(u.family) || [];
        for (let i = 0; i < list.length; i++) {
          const sk = list[i];
          if (sk.t > u.tier) continue;
          if (sk.shape === 'charge' || sk.shape === 'rage') continue;
          if (u.skillCd[i] > 0) {
            u.skillCd[i] -= dt * (1 + ((u.buff && u.buff.cd) || 0));
          }
          if (u.skillCd[i] <= 0) {
            if (castSkill(u, i)) u.skillCd[i] = sk.cd;
          }
        }
      }

      u.cd -= dt;
      if (u.cd <= 0) {
        const tgt = skillTargetForBasic(u);
        if (tgt) {
          const sp = u.fx || (window.MOTION ? window.MOTION.spec(u.def) : null);
          u.cd = Math.max(0.12, uRate(u));
          u.atkDur = clamp(Math.max(uRate(u) * 0.9, sp ? sp.dur : 0.3), 0.24, 0.7);
          u.atk = { t: 0, dur: u.atkDur };
          u.facing = tgt.x >= u.x ? 1 : -1;
          if (u.st) u.st.lastHitAt = game.time;
          startAttackMotion(u, tgt, sp);
        }
      }
    }
  }

  /** 공격 모션을 시작하고, 방출(release) 프레임에 실제 타격을 예약한다. */
  function startAttackMotion(u, tgt, sp) {
    const delay = u.atkDur * (sp ? sp.rel : 0.5);
    game.pending = game.pending || [];
    game.pending.push({
      t: delay, fn: () => {
        if (!game.units.includes(u)) return;
        let target = (tgt && game.enemies.includes(tgt) && tgt.hp > 0) ? tgt : null;
        if (!target) target = skillTargetForBasic(u);
        if (!target) return;
        basicAttack(u, target);
      }
    });
  }

  function skillTargetForBasic(u, range) {
    const ab = u.def.ability || {};
    if (ab.preferHighest) return pickTarget(u, range || uRange(u), 'highest');
    if (ab.preferLow) return pickTarget(u, range || uRange(u), 'lowest');
    return pickTarget(u, range || uRange(u));
  }

  function update(dt) {
    game.time += dt;

    if (game.phase !== 'playing') {
      updateParticles(dt);
      updateFloaters(dt);
      updateEffects(dt);
      return;
    }

    game.passiveAcc += dt;
    while (game.passiveAcc >= 1) { game.gold += 6; game.passiveAcc -= 1; }

    game.summonAnim = Math.max(0, game.summonAnim - dt);
    game.shake *= Math.pow(0.0025, dt);
    game.flashRed = Math.max(0, game.flashRed - dt * 1.4);

    // 예약 효과
    if (game.pending && game.pending.length) {
      for (let i = game.pending.length - 1; i >= 0; i--) {
        const p = game.pending[i];
        p.t -= dt;
        if (p.t <= 0) { try { p.fn(); } catch (e) {} game.pending.splice(i, 1); }
      }
    }

    waveTick(dt);

    // enemies move
    for (const e of game.enemies) {
      e.born = Math.max(0, e.born - dt);
      e.flash = Math.max(0, e.flash - dt);
      if (e.stun > 0) continue;
      const slowMul = e.slowT > 0 ? (1 - e.slowPct) : 1;
      e.t += (e.speed * slowMul * dt) / PATH.total;
      if (e.t >= 1) e.t -= 1;
      const p = pathAt(e.t);
      e.x = p.x; e.y = p.y; e.ang = p.ang;
    }

    updateStatuses(dt);
    tickUnits(dt);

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
        if (p.impact && window.MOTION) {
          window.MOTION.hitFx(p.impact, p.tx, p.ty).forEach(fx => game.effects.push(fx));
          gamespark(p.tx, p.ty, p.glow || '#ffe7b0');
        }
        if (p.target && game.enemies.includes(p.target) && p.payload) {
          const pl = p.payload;
          pl.hits.forEach(h => dealDamage(h.e, uAtk(pl.u) * h.m, pl.u, Math.random() < 0.12));
          if (pl.slow) pl.hits.forEach(h => applySlow(h.e, pl.slow.p, pl.slow.d));
          if (pl.dotSpec) applyDot(p.target, pl.u.id, pl.dotSpec.dmg, pl.dotSpec.n);
          burst(p.tx, p.ty, 8, '#ffe7b0', 200, { grav: 120 });
        }
        game.projectiles.splice(i, 1);
        continue;
      }
      const step = p.speed * dt;
      p.x += dx / d * step;
      p.y += dy / d * step;
      p.ang = Math.atan2(dy, dx);
      if (Math.random() < 0.5) {
        game.particles.push({ x: p.x, y: p.y, vx: rand(-14, 14), vy: rand(-30, -6), life: 0.22, max: 0.22, size: rand(1.5, 3), color: '#fff0c0', grav: 0, glow: true });
      }
    }

    game.alive = game.enemies.length;
    if (game.alive > game.cap) { game.flashRed = 1; defeat(); }
    if (game.boss && !game.enemies.includes(game.boss)) game.boss = null;
    if (game.named && !game.enemies.includes(game.named)) game.named = null;

    // 자동 배치 (보관함 → 빈 자리)
    game.autoDeployAcc += dt;
    if (game.autoDeployAcc > 0.6) {
      game.autoDeployAcc = 0;
      if (SLOTS.some(s => !s.unit)) autoDeployBest();
    }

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
    if (opts.scaleX && opts.scaleX !== 1) ctx.scale(opts.scaleX, 1);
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
    const r = uRange(u);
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
    shadowEllipse(e.x, e.y + 2, def.boss ? 78 : e.named ? 52 : 31, def.boss ? 22 : e.named ? 15 : 10, 0.52);

    if (e.boss || e.named) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(e.x, e.y - 30, 10, e.x, e.y - 30, e.boss ? 120 : 80);
      g.addColorStop(0, e.boss ? 'rgba(255,110,60,0.22)' : 'rgba(180,120,255,0.20)');
      g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(e.x, e.y - 20, e.boss ? 120 : 80, e.boss ? 60 : 40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const bob = Math.sin(game.time * 7 + e.id) * (def.boss ? 2.5 : 3.2);
    let alpha = 1;
    if (e.born > 0) alpha = 1 - e.born / 0.35;

    /* 보스 3포즈 순환: 걷기 → 포효/공격 → 회복 */
    let imgKey = def.img, lunge = 0;
    if (def.key) {
      const keys = BOSS_FRAME[def.key];
      if (keys && framesReady(keys)) {
        const cyc = 4.4;
        const p = ((game.time + (e.id % 11) * 0.37) % cyc) / cyc;
        if (p < 0.60) imgKey = keys[0];
        else if (p < 0.74) { imgKey = keys[1]; lunge = Math.sin((p - 0.60) / 0.14 * Math.PI) * (def.boss ? 16 : 10); }
        else if (p < 0.86) imgKey = keys[2];
        else imgKey = keys[0];
      }
    }
    drawSprite(imgKey, e.x + (flip ? -lunge : lunge), e.y + bob, h, {
      flip, alpha, white: e.flash > 0, maxW: def.boss ? 260 : e.named ? 170 : 90
    });

    // 상태 표시
    if (e.slowT > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(120,210,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, def.w * 0.6, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (e.vuln && e.vuln.t > 0) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = '#ff9a8a';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(e.x, e.y - h * 0.62, h * 0.34, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (e.dots && e.dots.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,140,60,0.5)';
      for (let i = 0; i < e.dots.length; i++) {
        const yy = e.y - h * (0.45 + i * 0.12) - Math.sin(game.time * 8 + i) * 3;
        ctx.beginPath(); ctx.arc(e.x + Math.sin(game.time * 5 + i) * 8, yy, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    if (e.stun > 0) {
      ctx.save();
      ctx.fillStyle = '#ffe6a0';
      ctx.font = '900 20px "Noto Sans KR",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦', e.x, e.y - h - 26);
      ctx.restore();
    }

    if (!def.boss) {
      const w = (e.named ? 84 : def.w * 0.9);
      const y = e.y - h - 12;
      ctx.save();
      ctx.fillStyle = 'rgba(4,8,14,0.85)';
      ctx.beginPath(); ctx.roundRect(e.x - w / 2, y, w, 6, 3); ctx.fill();
      const f = clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = e.named ? '#c9a6ff' : f > 0.5 ? '#7ddc8a' : f > 0.22 ? '#ffcc66' : '#ff6b52';
      ctx.beginPath();
      ctx.roundRect(e.x - w / 2 + 0.8, y + 0.8, Math.max(1, (w - 1.6) * f), 4.4, 2);
      ctx.fill();
      if (e.named && e.name) {
        ctx.font = '800 13px "Noto Sans KR",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e0ccff';
        ctx.fillText(e.name, e.x, y - 6);
      }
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
        ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + a + ')';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke();
      } else if (e.kind === 'slash') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.translate(e.x, e.y);
        ctx.rotate(-0.7 + (e.ang || 0));
        const g = ctx.createLinearGradient(-90, 0, 90, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, e.color || 'rgba(255,250,220,0.95)');
        g.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 9 * a + 2;
        ctx.shadowColor = '#ffe6a0';
        ctx.shadowBlur = 22;
        ctx.beginPath(); ctx.arc(0, 0, 58, -1.1, 1.1); ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,' + a + ')';
        ctx.beginPath(); ctx.arc(0, 0, 52, -1.0, 1.0); ctx.stroke();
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
        ctx.moveTo(tail, -5); ctx.lineTo(len - 26, -4); ctx.lineTo(len, 0);
        ctx.lineTo(len - 26, 4); ctx.lineTo(tail, 5); ctx.closePath();
        ctx.fill();
        const rg = ctx.createRadialGradient(len, 0, 0, len, 0, 34);
        rg.addColorStop(0, 'rgba(255,255,255,0.95)');
        rg.addColorStop(0.4, 'rgba(170,225,255,0.5)');
        rg.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(len, 0, 34, 0, Math.PI * 2); ctx.fill();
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
        for (let i = 1; i < e.pts.length; i++) {
          const pt = e.pts[i];
          const rg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 46);
          rg.addColorStop(0, 'rgba(255,255,255,' + (0.9 * a) + ')');
          rg.addColorStop(0.35, 'rgba(120,215,255,' + (0.5 * a) + ')');
          rg.addColorStop(1, 'rgba(60,160,255,0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 46, 0, Math.PI * 2); ctx.fill();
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
        ctx.beginPath(); ctx.arc(e.x, e.y - k * 46, 6 + k * 14, 0, Math.PI * 2); ctx.fill();
      } else if (e.kind === 'mv') {
        ctx.restore();
        if (window.MOTION) window.MOTION.drawEffect(ctx, e, k, game.time);
        continue;
      } else if (e.kind === 'aoeCircle') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.55;
        const g = ctx.createRadialGradient(e.x, e.y, e.r * 0.15, e.x, e.y, e.r);
        g.addColorStop(0, 'rgba(255,255,255,0.55)');
        g.addColorStop(0.55, e.color || 'rgba(255,220,150,0.35)');
        g.addColorStop(1, 'rgba(255,180,80,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r, e.r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = e.color || '#ffe6a0';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * (0.5 + k * 0.5), e.r * 0.7 * (0.5 + k * 0.5), 0, 0, Math.PI * 2); ctx.stroke();
      } else if (e.kind === 'lineAoe') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.5;
        ctx.translate(e.x, e.y);
        ctx.rotate(e.ang);
        const g = ctx.createLinearGradient(0, 0, e.len, 0);
        g.addColorStop(0, 'rgba(255,255,255,0.7)');
        g.addColorStop(0.3, e.color || 'rgba(255,230,170,0.5)');
        g.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, -e.w / 2, e.len, e.w);
        ctx.restore();
        continue;
      } else if (e.kind === 'cone') {
        const a = Math.sin(k * Math.PI);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.5;
        ctx.translate(e.x, e.y);
        const half = e.deg * Math.PI / 360;
        const g = ctx.createRadialGradient(0, 0, 10, 0, 0, e.r);
        g.addColorStop(0, 'rgba(255,255,255,0.7)');
        g.addColorStop(0.6, e.color || 'rgba(255,220,160,0.4)');
        g.addColorStop(1, 'rgba(255,180,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, e.r, e.ang - half, e.ang + half);
        ctx.closePath();
        ctx.fill();
      } else if (e.kind === 'rune') {
        const a = 1 - k;
        ctx.globalAlpha = a;
        ctx.strokeStyle = e.color || '#ffd98a';
        ctx.lineWidth = 2.5;
        ctx.translate(e.x, e.y);
        ctx.rotate(k * 2.2);
        ctx.beginPath(); ctx.arc(0, 0, 24 + k * 14, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const aa = i / 6 * Math.PI * 2;
          ctx.moveTo(Math.cos(aa) * (16 + k * 10), Math.sin(aa) * (16 + k * 10));
          ctx.lineTo(Math.cos(aa + Math.PI * 0.66) * (16 + k * 10), Math.sin(aa + Math.PI * 0.66) * (16 + k * 10));
        }
        ctx.stroke();
      } else if (e.kind === 'aura') {
        const a = 1 - k;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.75;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        const r = e.r0 + (e.r1 - e.r0) * k;
        ctx.ellipse(e.x, e.y, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.kind === 'fire') {
        const a = 1 - k;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        for (let i = 0; i < 5; i++) {
          const aa = i / 5 * Math.PI * 2 + game.time * 3;
          const rr = 10 + k * 22;
          ctx.fillStyle = i % 2 ? 'rgba(255,180,80,0.75)' : 'rgba(255,240,180,0.85)';
          ctx.beginPath(); ctx.arc(e.x + Math.cos(aa) * rr, e.y + Math.sin(aa) * rr * 0.5 - k * 18, 7 - k * 3, 0, Math.PI * 2); ctx.fill();
        }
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

  function gamespark(x, y, color) {
    for (let i = 0; i < 6; i++) {
      game.particles.push({
        x, y, vx: rand(-90, 90), vy: rand(-120, 20), life: 0.26, max: 0.26,
        size: rand(1.4, 3.2), color: color || '#ffe7b0', grav: 260, glow: true
      });
    }
  }

  function drawProjectiles() {
    for (const p of game.projectiles) {
      if (p.shape && window.MOTION && window.MOTION.drawProjectile(ctx, p, game.time)) continue;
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
      ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath();
      ctx.moveTo(14, 0); ctx.lineTo(0, -5); ctx.lineTo(2, 0); ctx.lineTo(0, 5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,210,120,0.95)';
      ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(-12, -9); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, 5); ctx.lineTo(-12, 9); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function drawAmbient() {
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
    ctx.save();
    const sh = game.shake;
    if (sh > 0.4) ctx.translate(rand(-sh, sh) * 0.5, rand(-sh, sh) * 0.5);

    drawArena();
    drawTrackFx();
    drawAmbient();

    const actors = [];
    for (const e of game.enemies) actors.push({ y: e.y, e });
    for (const u of game.units) actors.push({ y: (game.drag && game.drag.unit === u) ? 9999 : u.y, u });
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) {
      if (a.e) drawEnemy(a.e);
      else drawUnitsOne(a.u);
    }

    drawProjectiles();
    drawEffects();
    drawParticles();
    drawFloaters();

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

  const TIER_BADGE = ['', '1단계', '2단계', '3단계 인연', '4단계 신', '5단계 신', '6단계 최종'];
  const TIER_COL = ['', '#7fb6ff', '#63e0c8', '#c9a6ff', '#ffd98a', '#ffd27a', '#fff0b0'];

  function drawUnitsOne(u) {
    const h = u.tier >= 4 ? 112 + u.tier * 9 : u.tier === 3 ? 104 : 92;
    const bob = Math.sin(u.bob * 2.1) * 2.0;
    const ph = atkPhase(u);
    const msp = u.fx || (window.MOTION ? window.MOTION.spec(u.def) : null);
    const mpose = (window.MOTION && ph) ? window.MOTION.pose(msp, ph) : { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, ghost: 0, glow: 0 };
    let lung = mpose.dx, riseY = mpose.dy, rot = mpose.rot, sy = mpose.sy, sxScale = mpose.sx;
    /* 스킬 시전 중 : 상승 포즈 + 몸 전체 광량 (평타와 확연히 구분) */
    const cp = u.cast ? {
      p: Math.min(1, u.cast.t / u.cast.dur), name: u.cast.name, color: u.cast.color, shape: u.cast.shape
    } : null;
    if (cp) {
      const q = Math.min(1, cp.p / 0.55);
      riseY = riseY * 0.3 - (10 + u.tier * 1.6) * Math.sin(q * Math.PI * 0.5) * (cp.p > 0.55 ? 1 : 1);
      sxScale = 1 + 0.035 * Math.sin(q * Math.PI * 0.5);
      sy = 1 + 0.02 * Math.sin(q * Math.PI * 0.5);
      rot = rot * 0.4;
    }
    let imgKey = u.def.img, atkFrame = false;
    if (!cp && ph && u.frames && framesReady(u.frames)) {
      const n = u.frames.length;
      let idx;
      if (n === 5) {                    // v6 원본 5포즈: 준비 → 충전 → 방출 → 타격 → 회복
        idx = ph.stage === 'prepare' ? (ph.k < 0.6 ? 0 : 1)
          : ph.stage === 'release' ? (ph.k < 0.45 ? 2 : 3) : 4;
      } else if (n === 4) {             // 원본 4포즈: 준비 → 사이프레임 → 방출 → 회복
        idx = ph.stage === 'prepare' ? (ph.k < 0.55 ? 0 : 1) : ph.stage === 'release' ? 2 : 3;
      } else {                          // 연속 프레임(예: 토르 12프레임 GIF)
        idx = Math.min(n - 1, Math.floor(ph.p * n));
      }
      imgKey = u.frames[idx];
      atkFrame = true;
    }
    let sx = u.x, sy0 = u.y;
    if (game.drag && game.drag.unit === u) { sx = game.drag.x; sy0 = game.drag.y; }

    if (game.drag && game.drag.unit === u && game.hoverSlot) {
      const s = game.hoverSlot;
      const ok = !s.unit || s.unit === u;
      ctx.save();
      ctx.strokeStyle = ok ? 'rgba(255,216,130,0.95)' : 'rgba(120,170,255,0.6)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 2, 54, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    shadowEllipse(sx, sy0 + 2, 44 + u.tier * 3, 12 + u.tier, 0.55);
    if (window.MOTION && window.MOTION.stageAura) window.MOTION.stageAura(ctx, u, ph, msp);
    if (!cp && ph && window.MOTION) window.MOTION.drawTrail(ctx, msp, { x: sx, y: sy0 + bob }, ph, u.facing);
    /* 잔상 (암살자·로키 계열) */
    if (mpose.ghost > 0.03) {
      ctx.save();
      ctx.globalAlpha = mpose.ghost * 0.55;
      ctx.globalCompositeOperation = 'lighter';
      drawSprite(imgKey, sx - u.facing * 34, sy0 + bob, h, {
        alpha: mpose.ghost * 0.6, flip: u.facing < 0, sy, maxW: u.tier >= 4 ? 120 : 96,
        tint: msp ? msp.glow : null
      });
      ctx.restore();
    }

    if (u.tier >= 5) {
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
      ctx.globalAlpha = 1 - u.spawnT / 0.4;
      ctx.strokeStyle = 'rgba(180,230,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const q = 1 - u.spawnT / 0.4;
      ctx.ellipse(sx, sy0, 20 + q * 70, 9 + q * 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (cp && window.MOTION && window.MOTION.drawCast) window.MOTION.drawCast(ctx, u, cp, msp, 'back');
    drawSprite(imgKey, sx + u.facing * lung, sy0 + bob + riseY, atkFrame ? h * 1.12 : h, {
      alpha: u.spawnT > 0 ? 0.35 + (1 - u.spawnT / 0.4) * 0.65 : 1,
      white: !atkFrame && u.flash > 0.4,
      flip: u.facing < 0,
      sy,
      rot: u.facing < 0 ? -rot : rot,
      scaleX: sxScale,
      maxW: u.tier >= 4 ? 120 : 96
    });
    /* 스킬 시전 이펙트(캐릭터 앞) */
    if (cp && window.MOTION && window.MOTION.drawCast) window.MOTION.drawCast(ctx, u, cp, msp, 'front');
    /* 시전석·발밑 룬 (부유 시전 계열) */
    if (ph && msp && msp.trail === 'glyph') {
      const gl = 0.25 + 0.6 * (ph.stage === 'prepare' ? ph.k : 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = gl * (1 - ph.p * 0.5);
      ctx.strokeStyle = msp.glow;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(sx, sy0 + 2, 34 + Math.sin(game.time * 4) * 3, 12, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx, sy0 + 2, 22, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 단계 배지
    const badge = TIER_BADGE[u.tier] || '';
    const col = TIER_COL[u.tier] || '#fff';
    ctx.save();
    ctx.font = '800 12px "Noto Sans KR", sans-serif';
    const bw = ctx.measureText(badge).width + 12;
    ctx.fillStyle = 'rgba(6,10,18,0.62)';
    ctx.beginPath();
    ctx.roundRect(sx - bw / 2, sy0 - 2, bw, 16, 8);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, sx, sy0 + 6);
    ctx.restore();

    // 뇌전 축적 표시
    if (u.tier >= 4 && u.family === 'zeus' && u.st.charge >= 3) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(game.time * 6);
      ctx.strokeStyle = '#9fe4ff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(sx, sy0 + 2, 52, 18, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // 버프 표시
    if (u.buff && u.buff.t > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,230,160,0.55)';
      ctx.lineWidth = 2;
      const rr = 34 + Math.sin(game.time * 4) * 3;
      ctx.beginPath(); ctx.ellipse(sx, sy0 + 2, rr, rr * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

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
     HUD bridge
     ------------------------------------------------------------ */
  function hudState() {
    let timerTxt;
    if (game.waveState === 'countdown') {
      timerTxt = '다음 웨이브 ' + Math.max(0, Math.ceil(game.countdown)).toString().padStart(2, '0') + '초';
    } else if (game.waveState === 'spawning') {
      timerTxt = '적 출현 중 · ' + (game.spawnQueue.length - game.spawnIdx) + '기 남음';
    } else {
      timerTxt = '정화 중 · ' + game.enemies.length + '기';
    }
    const sel = game.selected;
    let selData = null;
    if (sel) {
      const sk = (sel.def.kind === 'god' && M70.skillsOf) ? M70.skillsOf(sel.family) : [];
      selData = {
        nodeId: sel.nodeId, family: sel.family, tier: sel.tier,
        name: sel.def.name, title: sel.def.title,
        role: sel.def.role, desc: sel.def.abilityText,
        dmg: Math.round(uAtk(sel)), rate: Math.round(uRate(sel) * 100) / 100,
        range: Math.round(uRange(sel)),
        img: sel.def.file,
        sell: Math.round(28 * Math.pow(1.9, sel.tier - 1)),
        ability: sel.def.abilityText,
        skills: sk.map((s, i) => ({
          n: s.n, t: s.t, d: s.d, shape: s.shape,
          active: s.t <= sel.tier,
          cd: Math.max(0, Math.round((sel.skillCd[i] || 0) * 10) / 10),
          passive: s.shape === 'charge' || s.shape === 'rage'
        }))
      };
    }
    return {
      phase: game.phase,
      gold: game.gold,
      wave: game.wave,
      waves: WAVES,
      chapter: chapterInfo(),
      timerTxt,
      alive: game.enemies.length,
      cap: game.cap,
      summonCost: game.summonCost,
      oracleCost: game.oracleCost,
      canSummon: game.gold >= game.summonCost,
      oddsLvl: game.oddsLvl,
      oddsCost: game.oddsCost,
      speed: game.speed,
      lineage: game.lineage,
      stock: totalUnits() - game.units.length,
      boss: game.boss ? { name: game.boss.def.name, hp: Math.max(0, game.boss.hp), max: game.bossMax } : null,
      named: game.named ? { name: game.named.name, hp: Math.max(0, game.named.hp), max: game.named.maxHp } : null,
      selected: selData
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
      const h = u.tier >= 4 ? 112 + u.tier * 9 : 96;
      if (p.x > u.x - 54 && p.x < u.x + 54 && p.y > u.y - h * 0.95 && p.y < u.y + 18) {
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
    if (window.UI && UI().isRecipeOpen && UI().isRecipeOpen()) return;
    const p = toWorld(ev.clientX, ev.clientY);
    const u = hitUnit(p);
    if (u) {
      A.resume();
      game.selected = u;
      UI().showUnit && UI().showUnit(u);
      game.drag = { unit: u, x: u.x, y: u.y, startX: p.x, startY: p.y, moved: false };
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
      const ok = s && (!s.unit || s.unit === d.unit);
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
    if (s && (!s.unit || s.unit === u)) {
      u.slot.unit = null;
      s.unit = u;
      u.slot = s;
      u.tx = s.x; u.ty = s.y;
      A.click();
    } else if (s && s.unit && s.unit !== u) {
      u.tx = u.slot.x; u.ty = u.slot.y;
      toast('자리는 비어 있어야 합니다 · 조합은 조합표(R)에서');
    } else {
      u.tx = u.slot.x; u.ty = u.slot.y;
    }
    u.x = u.tx; u.y = u.ty;
  }

  /* ------------------------------------------------------------
     main loop
     ------------------------------------------------------------ */
  const ATK_PREP = 0.30, ATK_REL = 0.54;
  function atkPhase(u) {
    if (!u.atk) return null;
    const sp = u.fx;
    const PREP = sp ? sp.prep : ATK_PREP;
    const REL = sp ? Math.max(sp.rel, PREP + 0.12) : ATK_REL;
    const p = u.atk.t / u.atk.dur;
    return {
      p,
      stage: p < PREP ? 'prepare' : p < REL ? 'release' : 'recover',
      k: p < PREP ? p / PREP : p < REL ? (p - PREP) / (REL - PREP) : (p - REL) / (1 - REL)
    };
  }

  let last = 0;
  let hudAcc = 0;

  function frame(ts) {
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    last = ts;
    dt = Math.min(dt, 0.05);

    if (game.paused) {
      // 조합표를 열면 전투 정지
    } else if (game.phase === 'playing') {
      update(dt * game.speed);
    } else {
      update(dt * 0.6);
    }

    render();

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
    summon,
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
      if (b.unit) return false;
      const u = a.unit;
      a.unit = null; b.unit = u; u.slot = b; u.tx = b.x; u.ty = b.y;
      return true;
    },
    upgradeOdds() {
      if (game.oddsLvl >= 5) return false;
      if (game.gold < game.oddsCost) { toast('골드가 부족합니다'); return false; }
      game.gold -= game.oddsCost;
      game.oddsLvl++;
      game.oddsCost = Math.round(260 * Math.pow(1.75, game.oddsLvl - 1));
      A.upgrade();
      UI().oddsFlash && UI().oddsFlash();
      toast('소환 확률 강화 Lv.' + game.oddsLvl + ' · 2단계 확률 ' + Math.round(odds()[1] * 100) + '%');
      return true;
    },
    setLineage(l) { game.lineage = l || null; },
    setSpeed(s) { game.speed = s; },
    setPaused(v) { game.paused = !!v; },
    setMotionFx(v) { game.motionFx = !!v; },
    motionFx: () => game.motionFx !== false,
    motion: () => (window.MOTION ? window.MOTION.table() : null),
    toLobby() { game.paused = true; },
    addGold(n) { game.gold += n; },

    /* ---- 데이터 / 조합 ---- */
    nodeDef: (id) => (M70.nodeDef ? M70.nodeDef(id) : null),
    recipeFor: (id) => (M70.recipeFor ? M70.recipeFor(id) : null),
    craftInfo,
    craft,
    craftAll,
    autoCraft: craftAll,
    owned,
    stock: () => Object.assign({}, game.stock),
    summonOracle: () => summonOracle(false),
    skillsOf: (f) => (M70.skillsOf ? M70.skillsOf(f) : []),
    addStock: (id, n) => addStock(id, n || 1),
    deploy: (id) => autoDeploy(id),

    /* ---- 테스트 헬퍼 ---- */
    debugSpawn(type, t, hp) {
      spawnEnemy({ type: type || 'skeleton', hp: hp || 500 });
      const e = game.enemies[game.enemies.length - 1];
      e.t = t == null ? 0 : t;
      e.maxHp = e.hp;
      const p = pathAt(e.t); e.x = p.x; e.y = p.y; e.ang = p.ang;
      return e;
    },
    debugUnit(nodeId, slotIndex) {
      const slot = SLOTS[slotIndex == null ? 10 : slotIndex];
      if (!slot || slot.unit) return null;
      const u = makeUnit(nodeId, slot);
      if (!u) return null;
      u.spawnT = 0;
      slot.unit = u;
      game.units.push(u);
      return u;
    },
    debugClearField() {
      game.units.forEach(u => { if (u.slot) u.slot.unit = null; });
      game.units.length = 0;
    },
    debugCast(family, tier, idx) {
      const u = game.units.find(x => x.family === family && x.tier === tier);
      if (!u) return false;
      return castSkill(u, idx || 0);
    },
    debugWave(w) {
      game.wave = w;
      game.waveState = 'countdown';
      game.countdown = 0.05;
      game.enemies.length = 0;
      game.spawnQueue = [];
      game.spawnIdx = 0;
    },
    debugTick(seconds, dtStep) {
      const step = dtStep || 1 / 60;
      let left = seconds;
      while (left > 0) { update(Math.min(step, left)); left -= step; }
    },
    unitCount: () => game.units.length,
    slots: SLOTS,
    pathAt,
    images: () => Object.keys(IMG),
    ready: () => assetsReady,
    progress: () => (typeof progress === 'function' ? progress() : 0),
    failed: () => assetsFailed,
    skillStats: () => game.skillStats,
    _basic: (u, e) => basicAttack(u, e),
    _pick: (u, range, mode) => pickTarget(u, range, mode),
    _atk: (u) => uAtk(u),
    _rate: (u) => uRate(u),
    _buff: (u) => u.buff,
    SKILL_COUNT: () => Object.keys(M70.SKILLS || {}).reduce((s, k) => s + M70.SKILLS[k].length, 0)
  };
  window.Mythic = api;

  loadAssets();
  bindInput();
  requestAnimationFrame(frame);
})();
