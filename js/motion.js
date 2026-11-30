/* ============================================================
   신화 랜덤 디펜스 v4 · 캐릭터별 고유 공격 모션 엔진
   - 8가지 무기/속성군 아키타입(검·창·궁·시전·야수·강타·쌍검·방패)
   - 14계열 속성 팔레트 · 계열별 투사체/피격 이펙트
   - 4~6단계 신 : 3프레임 시트 + 신별 시그니처(번개 사슬·파도 소용돌이·
     명계 균열·묠니르 낙뢰·태양광 등)
   Canvas 2D 전용 · 의존성 없음
   ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
     계열(속성) 팔레트
     ------------------------------------------------------------ */
  const ELEM = {
    zeus:    { c1: '#bfe9ff', c2: '#3f9bf5', glow: '#7fd6ff', proj: 'bolt',    hit: 'spark',  sig: 'chain' },
    poseidon:{ c1: '#bff6ea', c2: '#1fc8ab', glow: '#4fe0c0', proj: 'wave',    hit: 'splash', sig: 'whirl' },
    hades:   { c1: '#dcc8ff', c2: '#7b4ae0', glow: '#b48cff', proj: 'orb',     hit: 'wisps',  sig: 'rift' },
    athena:  { c1: '#ffeec2', c2: '#e0a93a', glow: '#ffd98a', proj: 'spear',   hit: 'rays',   sig: 'aegis' },
    ares:    { c1: '#ffc9b8', c2: '#dd4326', glow: '#ff8a6a', proj: 'blade',   hit: 'spark',  sig: 'fury' },
    apollo:  { c1: '#fff4c8', c2: '#ffae2e', glow: '#ffd166', proj: 'arrow',   hit: 'sun',    sig: 'sun' },
    artemis: { c1: '#e8f7ff', c2: '#6cbdf5', glow: '#bfe9ff', proj: 'crescent',hit: 'moon',   sig: 'moon' },
    hekate:  { c1: '#d9ffc6', c2: '#4fbe3c', glow: '#9be08a', proj: 'witch',   hit: 'hex',    sig: 'hex' },
    odin:    { c1: '#ffe9b8', c2: '#cf9a30', glow: '#ffe0a0', proj: 'rune',    hit: 'rune',   sig: 'rune' },
    thor:    { c1: '#d9eeff', c2: '#4e9de0', glow: '#9fd8ff', proj: 'hammer',  hit: 'bolt',   sig: 'thunder' },
    freya:   { c1: '#ffe2f0', c2: '#ea6ba6', glow: '#ffb8d8', proj: 'feather', hit: 'rays',   sig: 'falcon' },
    loki:    { c1: '#c9ffe0', c2: '#2fbb7c', glow: '#7ef0b0', proj: 'dagger',  hit: 'rift',   sig: 'blink' },
    tyr:     { c1: '#dceeff', c2: '#376fc4', glow: '#9fc4ff', proj: 'blade',   hit: 'cross',  sig: 'oath' },
    heimdall:{ c1: '#d8fbff', c2: '#33bfd2', glow: '#8fe8f0', proj: 'shard',   hit: 'ring',   sig: 'horn' }
  };

  /* ------------------------------------------------------------
     무기·속성군 아키타입 : 포즈 곡선과 무기 궤적
     ------------------------------------------------------------ */
  const ARCH = {
    sword:  { key: 'sword',  name: '검 돌진 베기',   prep: 0.26, rel: 0.46, dash: 34, rise: 0,  rot: -0.13, squ: 0.05, trail: 'arc',   dur: 0.30 },
    spear:  { key: 'spear',  name: '창 돌진 찌르기', prep: 0.28, rel: 0.42, dash: 48, rise: 0,  rot: -0.06, squ: 0.03, trail: 'thrust', dur: 0.28 },
    bow:    { key: 'bow',    name: '궁수 시위 반동', prep: 0.34, rel: 0.50, dash: -16, rise: 3, rot: 0.05,  squ: 0.03, trail: 'bow',   dur: 0.32, recoil: 12 },
    cast:   { key: 'cast',   name: '부유 시전 오라', prep: 0.38, rel: 0.54, dash: 0,   rise: 22, rot: -0.03, squ: 0.04, trail: 'glyph', dur: 0.38 },
    beast:  { key: 'beast',  name: '도약 강타',      prep: 0.24, rel: 0.42, dash: 40, rise: 42, rot: 0.02,  squ: 0.09, trail: 'claw',  dur: 0.34, jump: true },
    smash:  { key: 'smash',  name: '거신 내려찍기',  prep: 0.36, rel: 0.54, dash: 22, rise: -12,rot: 0.04,  squ: 0.11, trail: 'shock', dur: 0.40 },
    twin:   { key: 'twin',   name: '잔상 쌍검',      prep: 0.16, rel: 0.34, dash: 52, rise: 2,  rot: 0.16,  squ: 0.06, trail: 'cross', dur: 0.26, ghost: true },
    shield: { key: 'shield', name: '방패 밀치기',    prep: 0.30, rel: 0.48, dash: 28, rise: 0,  rot: -0.05, squ: 0.03, trail: 'bash',  dur: 0.30 }
  };

  /* ------------------------------------------------------------
     하위 재료 30 · 3단계 인연 27 : 이름/무기 기준 아키타입
     ------------------------------------------------------------ */
  const UNIT_ARCH = {
    /* 1~2단계 재료 30 */
    odr: 'sword', njord: 'cast', honir: 'spear', kirke: 'cast', hera: 'cast',
    heracles: 'smash', charon: 'smash', demeter: 'cast', hermes: 'twin',
    coronis: 'bow', hippolytos: 'spear', perseus: 'sword', medusa: 'cast',
    cyclops: 'smash', rhea: 'cast', amphitrite: 'spear', iason: 'sword',
    theseus: 'sword', polyphemos: 'smash', angrboda: 'cast', dvergr: 'smash',
    hekabe: 'cast', tydeus: 'spear', odysseus: 'bow', thialfi: 'twin',
    jarnsaxa: 'spear', ivaldi: 'smash', ullr: 'bow', phobos: 'sword', deimos: 'sword',
    /* 3단계 인연 27 */
    hnoss: 'cast', freyr: 'sword', mimir: 'cast', medea: 'cast', leto: 'bow',
    galinthias: 'cast', hippolyte: 'spear', cerberus: 'beast', persephone: 'cast',
    penthesilea: 'spear', sif: 'sword', asclepius: 'cast', pegasus: 'beast',
    briareus: 'smash', triton: 'spear', orion: 'bow', fenrir: 'beast',
    cassandra: 'cast', diomedes: 'shield', magni: 'smash', baldr: 'smash',
    ottar: 'sword', gulltopp: 'beast', hymir: 'smash', jormungandr: 'beast',
    frigg: 'cast', kon: 'shield'
  };

  /* 신별 시그니처 모션 (4~6단계) */
  const GOD_MOTION = {
    zeus:     { arch: 'cast',  rise: 26, dash: 0,  sig: 'chain',   hold: 0.30, rel: 0.48, trail: 'glyph' },
    poseidon: { arch: 'spear', rise: 4,  dash: 40, sig: 'whirl',   hold: 0.28, rel: 0.44, trail: 'thrust' },
    hades:    { arch: 'cast',  rise: -14,dash: 0,  sig: 'rift',    hold: 0.34, rel: 0.54, trail: 'glyph' },
    athena:   { arch: 'spear', rise: 8,  dash: 26, sig: 'aegis',   hold: 0.26, rel: 0.44, trail: 'thrust' },
    ares:     { arch: 'sword', rise: 0,  dash: 42, sig: 'fury',    hold: 0.20, rel: 0.40, trail: 'arc' },
    apollo:   { arch: 'bow',   rise: 10, dash: -14,sig: 'sun',     hold: 0.34, rel: 0.52, trail: 'bow' },
    artemis:  { arch: 'bow',   rise: 4,  dash: -12,sig: 'moon',    hold: 0.32, rel: 0.50, trail: 'bow' },
    hekate:   { arch: 'cast',  rise: 18, dash: 0,  sig: 'hex',     hold: 0.36, rel: 0.54, trail: 'glyph' },
    odin:     { arch: 'spear', rise: 12, dash: 18, sig: 'rune',    hold: 0.30, rel: 0.48, trail: 'thrust' },
    thor:     { arch: 'smash', rise: 40, dash: 16, sig: 'thunder', hold: 0.36, rel: 0.56, trail: 'shock' },
    freya:    { arch: 'cast',  rise: 22, dash: 0,  sig: 'falcon',  hold: 0.32, rel: 0.50, trail: 'glyph' },
    loki:     { arch: 'twin',  rise: 6,  dash: 44, sig: 'blink',   hold: 0.18, rel: 0.36, trail: 'cross' },
    tyr:      { arch: 'sword', rise: 2,  dash: 30, sig: 'oath',    hold: 0.24, rel: 0.44, trail: 'arc' },
    heimdall: { arch: 'shield',rise: 6,  dash: 22, sig: 'horn',    hold: 0.28, rel: 0.48, trail: 'bash' }
  };

  /* 계열·아키타입별 무기 궤적 각도/굵기 미세 차이 (같은 계열이라도 캐릭터별로 다르게) */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 10000) / 10000;
  }

  const CACHE = {};

  /** 단계별 모션 배율 — 1단계는 작게, 6단계는 크게(타격 스윙·도약·오라·궤적). */
  function stageMul(tier) {
    if (tier >= 4) return 1.45 + 0.24 * (tier - 4);      // 4:1.45 · 5:1.69 · 6:1.93
    return 0.62 + 0.27 * tier;                           // 1:0.89 · 2:1.16 · 3:1.43
  }

  function spec(def) {
    if (!def) return null;
    const key = def.id || (def.img + '|' + def.tier);
    if (CACHE[key]) return CACHE[key];
    const el = ELEM[def.family] || ELEM.zeus;
    const r = hash(key);
    const tier = def.tier || 1;
    const mul = stageMul(tier);
    const power = 0.72 + 0.21 * tier;                     // 궤적·오라·링 크기 배율
    let sp;
    if (tier >= 4 && def.god) {
      const g = GOD_MOTION[def.god] || GOD_MOTION.zeus;
      const a = ARCH[g.arch];
      sp = {
        kind: 'god', god: def.god, arch: g.arch, archName: a.name, elem: def.family,
        c1: el.c1, c2: el.c2, glow: el.glow, proj: el.proj, hit: el.hit, sig: g.sig,
        prep: g.hold, rel: g.rel, dash: g.dash * mul, rise: g.rise * mul, rot: a.rot * mul * 0.8,
        squ: a.squ * mul, trail: g.trail || a.trail, dur: a.dur, ghost: a.ghost, jump: a.jump,
        tilt: 0.06 + r * 0.05, span: 0.85 + r * 0.3, tier, power
      };
    } else {
      const archKey = UNIT_ARCH[def.id] || 'sword';
      const a = ARCH[archKey];
      sp = {
        kind: def.kind || 'unit', arch: archKey, archName: a.name, elem: def.family,
        c1: el.c1, c2: el.c2, glow: el.glow, proj: el.proj, hit: el.hit, sig: null,
        prep: a.prep + (r - 0.5) * 0.06, rel: a.rel + (r - 0.5) * 0.05,
        dash: a.dash * (0.85 + r * 0.35) * mul, rise: a.rise * (0.8 + r * 0.4) * mul,
        rot: a.rot * (0.7 + r * 0.7) * mul * 0.85, squ: Math.min(0.2, a.squ * mul), trail: a.trail,
        dur: a.dur, ghost: a.ghost, jump: a.jump, tilt: 0.05 + r * 0.06, span: 0.8 + r * 0.4, tier, power
      };
    }
    CACHE[key] = sp;
    return sp;
  }

  /* ------------------------------------------------------------
     포즈 : PREPARE → RELEASE → RECOVER 변환값
     ------------------------------------------------------------ */
  function pose(sp, ph) {
    if (!sp || !ph) return { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, ghost: 0, glow: 0 };
    const { stage, k } = ph;
    const out = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, ghost: 0, glow: 0 };
    const back = -sp.dash * 0.5;
    if (stage === 'prepare') {
      out.dx = back * k;
      out.dy = sp.rise > 0 ? -sp.rise * 0.55 * k : sp.rise * 0.5 * k;
      out.rot = sp.rot * k;
      out.sy = 1 - sp.squ * k;
      out.sx = 1 + sp.squ * 0.6 * k;
      out.glow = 0.25 + 0.45 * k;
    } else if (stage === 'release') {
      const e = 1 - Math.pow(1 - k, 2.4);
      out.dx = back + sp.dash * 1.5 * e;
      if (sp.jump) out.dy = -Math.sin(Math.min(1, k * 1.1) * Math.PI) * sp.rise;
      else out.dy = sp.rise > 0 ? -sp.rise * (0.55 + 0.45 * e) : sp.rise * (0.5 - e);
      out.rot = sp.rot * (1 - e * 1.7);
      out.sy = 1 + sp.squ * 1.2 * (1 - Math.abs(k - 0.4) * 1.4);
      out.sx = 1 - sp.squ * 0.5;
      out.glow = 1;
      if (sp.ghost) out.ghost = 0.55 * (1 - k);
    } else {
      const e = 1 - k;
      out.dx = sp.dash * 0.5 * e;
      out.dy = (sp.jump ? -0 : sp.rise > 0 ? -sp.rise : sp.rise) * e;
      out.rot = sp.rot * -0.25 * e;
      out.sy = 1 - sp.squ * 0.5 * Math.sin(k * Math.PI);
      out.glow = 0.3 * e;
    }
    return out;
  }

  /* ------------------------------------------------------------
     무기 궤적 · 시전 오라 (캐릭터 뒤/앞)
     ------------------------------------------------------------ */
  /** 대비를 살린 3중 스트로크(어두운 외곽 → 속성 발광 → 흰 심) */
  function pathStroke(ctx, pathFn, a, width, color, glow, contrast) {
    if (a <= 0.02) return;
    if (contrast !== false) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(0.62, a * 0.62);
      ctx.strokeStyle = '#070b14';
      ctx.lineWidth = width + 8;
      ctx.beginPath(); pathFn(); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.beginPath(); pathFn(); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, a * 0.8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.6, width * 0.34);
    ctx.beginPath(); pathFn(); ctx.stroke();
    ctx.restore();
  }

  function drawTrail(ctx, sp, u, ph, facing) {
    if (!sp || !ph) return;
    const { stage, k } = ph;
    const t = (window.Mythic && window.Mythic.state) ? window.Mythic.state().time : 0;
    const col = sp.c1, col2 = sp.c2, glow = sp.glow;
    const dir = facing >= 0 ? 1 : -1;
    const K = 0.9 + ((sp.power || 1) - 1) * 0.22;
    ctx.save();
    ctx.translate(u.x, u.y - 10 * (K - 1));
    ctx.scale(K, K);

    if (stage === 'prepare') {
      const a = 0.30 + 0.55 * k;
      if (sp.trail === 'glyph' || sp.trail === 'bow') {
        pathStroke(ctx, () => ctx.ellipse(0, 0, 34 + 22 * k, 12 + 8 * k, 0, 0, Math.PI * 2), a * 0.85, 3.4, glow, glow);
        pathStroke(ctx, () => ctx.ellipse(0, 0, 20 + 42 * k, 7 + 16 * k, 0, 0, Math.PI * 2), a * 0.55, 2, col, glow);
      } else if (sp.trail === 'claw' || sp.trail === 'shock' || sp.trail === 'bash') {
        pathStroke(ctx, () => ctx.ellipse(0, 2, 36 + 18 * k, 13 + 7 * k, 0, 0, Math.PI * 2), a * 0.55, 2.6, glow, glow);
      } else {
        const r = 46 + 26 * k;
        const a0 = dir > 0 ? -1.6 : Math.PI - 0.4, a1 = dir > 0 ? 0.5 : Math.PI + 1.6;
        pathStroke(ctx, () => ctx.arc(dir * 14, -64, r, a0, a1, dir < 0), a * 0.75, 3.4, glow, glow);
      }
    } else if (stage === 'release') {
      const a = 1 - k * 0.75;
      const reach = 78 + sp.dash * 0.95;
      if (sp.trail === 'arc') {
        const ang0 = dir > 0 ? -2.0 : Math.PI + 2.0, ang1 = dir > 0 ? 0.62 : Math.PI - 0.62;
        const a0 = ang0 + (ang1 - ang0) * Math.max(0, k - 0.12) / 0.88;
        const R = reach * 0.82;
        pathStroke(ctx, () => ctx.arc(dir * 16, -50, R, ang0, a0, dir < 0), a, 15, col2, glow);
        pathStroke(ctx, () => ctx.arc(dir * 16, -50, R * 0.84, ang0, a0, dir < 0), a * 0.7, 5, col, glow);
      } else if (sp.trail === 'thrust') {
        const len = reach * (0.45 + 0.6 * k);
        pathStroke(ctx, () => { ctx.moveTo(dir * 16, -64); ctx.lineTo(dir * len, -60); }, a, 13, col2, glow);
        pathStroke(ctx, () => { ctx.moveTo(dir * 16, -44); ctx.lineTo(dir * len * 0.86, -38); }, a * 0.5, 4, col, glow);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        const rg = ctx.createRadialGradient(dir * len, -60, 0, dir * len, -60, 34);
        rg.addColorStop(0, 'rgba(255,255,255,0.95)');
        rg.addColorStop(0.4, col + 'aa');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(dir * len, -60, 34, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (sp.trail === 'bow') {
        const pull = 30 * (1 - k);
        pathStroke(ctx, () => ctx.arc(dir * 24, -68, 44, -1.35, 1.35, dir < 0), a, 7, col2, glow);
        pathStroke(ctx, () => { ctx.moveTo(dir * 40, -68); ctx.lineTo(dir * (54 + 150 * k), -68); }, a * 0.8, 3, '#ffffff', glow);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dir * 24 + Math.cos(-1.35) * 44, -68 + Math.sin(-1.35) * 44);
        ctx.lineTo(dir * 24 - dir * pull, -68);
        ctx.lineTo(dir * 24 + Math.cos(1.35) * 44, -68 + Math.sin(1.35) * 44);
        ctx.stroke();
        ctx.restore();
      } else if (sp.trail === 'glyph') {
        /* 시전 궤적 : 회전하는 얇은 마법진 2겹 + 빨려드는 불티(예전 거대한 고리 3겹 대사) */
        for (let i = 0; i < 2; i++) {
          const rr = 24 + i * 14 + k * 20;
          pathStroke(ctx, () => ctx.ellipse(0, -26 - i * 8, rr, rr * 0.5, t * 0.8 + i * 1.1, 0, Math.PI * 2),
            a * (0.55 - i * 0.18), 2.2 - i * 0.6, i === 0 ? col : glow, glow, i !== 0);
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 6; i++) {
          const aa = i / 6 * Math.PI * 2 + t * 1.4;
          const rr = (44 + k * 30) * (1 - k * 0.55);
          ctx.globalAlpha = a * 0.8;
          ctx.fillStyle = i % 2 ? col : '#ffffff';
          ctx.shadowColor = glow; ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(Math.cos(aa) * rr, -44 + Math.sin(aa) * rr * 0.45, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (sp.trail === 'claw') {
        for (let i = 0; i < 3; i++) {
          pathStroke(ctx, () => {
            ctx.moveTo(dir * (24 + i * 6), -88 + i * 18);
            ctx.quadraticCurveTo(dir * (76 + i * 8), -72 + i * 18, dir * (104 + i * 10), -44 + i * 16);
          }, a * (0.95 - i * 0.2), 9 - i * 2, i === 1 ? '#ffffff' : col2, glow);
        }
      } else if (sp.trail === 'shock') {
        pathStroke(ctx, () => ctx.ellipse(0, 2, 42 + k * 110, 15 + k * 36, 0, 0, Math.PI * 2), a, 8, col2, glow);
        pathStroke(ctx, () => ctx.ellipse(0, 2, 26 + k * 70, 10 + k * 24, 0, 0, Math.PI * 2), a * 0.6, 4, col, glow);
      } else if (sp.trail === 'cross') {
        const L = 66 + k * 46;
        pathStroke(ctx, () => { ctx.moveTo(dir * 12 - L * 0.5, -90); ctx.lineTo(dir * 12 + L * 0.6, -34); }, a, 8, '#ffffff', glow);
        pathStroke(ctx, () => { ctx.moveTo(dir * 12 + L * 0.5, -90); ctx.lineTo(dir * 12 - L * 0.6, -34); }, a, 8, colors2(col2), glow);
      } else if (sp.trail === 'bash') {
        pathStroke(ctx, () => ctx.arc(dir * 32, -54, 44 + k * 54, dir > 0 ? -1.15 : Math.PI - 1.15, dir > 0 ? 1.15 : Math.PI + 1.15), a, 11, col2, glow);
      }
    }
    ctx.restore();
  }

  function colors2(c) { return c; }

  /* ------------------------------------------------------------
     신 시그니처 (4~6단계 공격 순간)
     ------------------------------------------------------------ */
  function signFx(x, y, facing, sp) {
    if (!sp || !sp.sig) return [];
    const out = [];
    const sx = x + facing * 26, sy = y - 62;
    const c = sp.c1, g = sp.glow;
    switch (sp.sig) {
      case 'chain':
        out.push({ kind: 'mv', sub: 'rays', x: sx, y: sy, color: g, color2: c, life: 0.34, max: 0.34, rays: 9, len: 96 });
        break;
      case 'whirl':
        out.push({ kind: 'mv', sub: 'whirl', x, y: y - 6, color: g, color2: c, life: 0.5, max: 0.5, r: 96 });
        break;
      case 'rift':
        out.push({ kind: 'mv', sub: 'rift', x: x + facing * 18, y: y - 2, color: g, color2: '#22103c', life: 0.5, max: 0.5, r: 52 });
        break;
      case 'aegis':
        out.push({ kind: 'mv', sub: 'ring', x: sx, y: sy, color: g, color2: c, life: 0.4, max: 0.4, r: 70, w: 5 });
        break;
      case 'fury':
        out.push({ kind: 'mv', sub: 'cross', x: sx + facing * 20, y: sy, color: g, color2: c, life: 0.3, max: 0.3, r: 54 });
        break;
      case 'sun':
        out.push({ kind: 'mv', sub: 'sun', x: sx, y: sy - 10, color: g, color2: c, life: 0.55, max: 0.55, r: 86 });
        break;
      case 'moon':
        out.push({ kind: 'mv', sub: 'moon', x: sx, y: sy - 10, color: g, color2: c, life: 0.5, max: 0.5, r: 78 });
        break;
      case 'hex':
        out.push({ kind: 'mv', sub: 'hex', x: sx, y: sy + 8, color: g, color2: c, life: 0.55, max: 0.55, r: 66 });
        break;
      case 'rune':
        out.push({ kind: 'mv', sub: 'rune', x: sx, y: sy, color: g, color2: c, life: 0.45, max: 0.45, r: 62 });
        break;
      case 'thunder':
        out.push({ kind: 'mv', sub: 'bolt', x: sx, y: sy - 60, color: g, color2: c, life: 0.34, max: 0.34, r: 120 });
        break;
      case 'falcon':
        out.push({ kind: 'mv', sub: 'rays', x: sx, y: sy, color: g, color2: c, life: 0.4, max: 0.4, rays: 12, len: 74 });
        break;
      case 'blink':
        out.push({ kind: 'mv', sub: 'cross', x: sx, y: sy, color: g, color2: c, life: 0.26, max: 0.26, r: 46 });
        break;
      case 'oath':
        out.push({ kind: 'mv', sub: 'ring', x: sx, y: sy + 10, color: g, color2: c, life: 0.42, max: 0.42, r: 62, w: 4 });
        break;
      case 'horn':
        out.push({ kind: 'mv', sub: 'ring', x: sx, y: sy, color: g, color2: c, life: 0.46, max: 0.46, r: 84, w: 6 });
        break;
    }
    return out;
  }

  /* ------------------------------------------------------------
     투사체 (계열·아키타입별)
     ------------------------------------------------------------ */
  function drawProjectile(ctx, p, time) {
    if (!p || !p.shape) return false;
    const sh = p.shape;
    const c1 = p.c1 || '#fff3c4', c2 = p.c2 || '#ffb22e', glow = p.glow || c1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang || 0);
    ctx.scale(1.32, 1.32);
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = glow;

    /* 공통 꼬리 불꽃 */
    if (sh !== 'ring') {
      ctx.shadowBlur = 16;
      const g = ctx.createLinearGradient(-64, 0, 6, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.55, c2 + '66');
      g.addColorStop(1, c1 + 'dd');
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-64, 0); ctx.lineTo(-6, -4); ctx.lineTo(6, 0); ctx.lineTo(-6, 4);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = c1;
    ctx.fillStyle = c1;

    if (sh === 'arrow') {
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(14, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(4, -6); ctx.lineTo(7, 0); ctx.lineTo(4, 6); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-30, -7); ctx.lineTo(-25, 0); ctx.lineTo(-30, 7); ctx.closePath(); ctx.fill();
    } else if (sh === 'crescent') {
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(-4, 0, 20, -1.15, 1.15); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-4, 0, 13, -1.0, 1.0); ctx.stroke();
    } else if (sh === 'spear') {
      const g2 = ctx.createLinearGradient(-40, 0, 26, 0);
      g2.addColorStop(0, 'rgba(255,255,255,0)');
      g2.addColorStop(1, '#ffffff');
      ctx.strokeStyle = g2; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(24, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(16, -7); ctx.lineTo(20, 0); ctx.lineTo(16, 7); ctx.closePath(); ctx.fill();
    } else if (sh === 'wave') {
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.75 - i * 0.18;
        ctx.lineWidth = 3.4 - i;
        ctx.beginPath();
        ctx.arc(-i * 9, 0, 16 + i * 8, -1.1 - 0.1 * i, 1.1 + 0.1 * i);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(16, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (sh === 'bolt') {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-26, 0); ctx.lineTo(-10, -7); ctx.lineTo(-6, 0); ctx.lineTo(10, 6); ctx.lineTo(16, 0); ctx.lineTo(28, 0);
      ctx.stroke();
      ctx.lineWidth = 1.8; ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-8, -4); ctx.lineTo(-2, 1); ctx.lineTo(12, 3); ctx.lineTo(22, 0);
      ctx.stroke();
    } else if (sh === 'orb') {
      const r = 11 + Math.sin(time * 22) * 1.6;
      const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.2);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.4, c1);
      rg.addColorStop(1, 'rgba(90,40,180,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = c1; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.8, r * 0.7, time * 4, 0, Math.PI * 2); ctx.stroke();
    } else if (sh === 'witch') {
      ctx.fillStyle = c1;
      for (let i = 0; i < 4; i++) {
        const f = i / 4;
        ctx.globalAlpha = 0.9 - f * 0.5;
        ctx.beginPath(); ctx.arc(-i * 9, Math.sin(time * 18 + i) * 4, 8 - i * 1.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (sh === 'rune') {
      ctx.save();
      ctx.rotate(time * 6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c1;
      ctx.strokeRect(-11, -11, 22, 22);
      ctx.beginPath();
      ctx.moveTo(-11, -11); ctx.lineTo(11, 11);
      ctx.moveTo(11, -11); ctx.lineTo(-11, 11);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    } else if (sh === 'hammer') {
      ctx.save();
      ctx.rotate(time * 9);
      ctx.fillRect(-9, -12, 18, 24);
      ctx.restore();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-8, 0); ctx.stroke();
    } else if (sh === 'feather') {
      ctx.save();
      ctx.rotate(Math.sin(time * 10) * 0.25);
      ctx.beginPath();
      ctx.moveTo(20, 0); ctx.quadraticCurveTo(0, -12, -22, 0); ctx.quadraticCurveTo(0, 12, 20, 0);
      ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.stroke();
      ctx.restore();
    } else if (sh === 'dagger') {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(18, -2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(18, 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(18, 0, 3, 0, Math.PI * 2); ctx.fill();
    } else if (sh === 'shard') {
      ctx.beginPath();
      ctx.moveTo(22, 0); ctx.lineTo(2, -9); ctx.lineTo(-18, 0); ctx.lineTo(2, 9);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
    } else if (sh === 'blade') {
      const g3 = ctx.createLinearGradient(-20, 0, 26, 0);
      g3.addColorStop(0, c2 + '00');
      g3.addColorStop(0.5, c1 + 'cc');
      g3.addColorStop(1, '#ffffff');
      ctx.strokeStyle = g3;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(-26, 0, 34, -1.05, 1.05);
      ctx.stroke();
      ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-26, 0, 34, -0.9, 0.9); ctx.stroke();
    } else if (sh === 'claw') {
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.85 - i * 0.18;
        ctx.lineWidth = 3.6 - i * 0.7;
        ctx.beginPath();
        ctx.moveTo(-14, -7 + i * 7); ctx.quadraticCurveTo(6, -12 + i * 7, 20, -3 + i * 7);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (sh === 'shock') {
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 17, -1.2, 1.2); ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, 25, -0.9, 0.9); ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  /* ------------------------------------------------------------
     피격 이펙트 (계열별)
     ------------------------------------------------------------ */
  function hitFx(sp, x, y) {
    if (!sp) return [];
    const out = [];
    const c1 = sp.c1, c2 = sp.c2, g = sp.glow;
    const sub = sp.hit || 'spark';
    const base = { kind: 'mv', sub, x, y, color: g, color2: c1, c3: c2, life: 0.34, max: 0.34, r: 42 };
    out.push(base);
    return out;
  }

  function drawEffect(ctx, e, k, time) {
    const a = Math.sin(Math.min(1, k) * Math.PI);
    const c1 = e.color || '#ffe9a8', c2 = e.color2 || '#ffffff', c3 = e.c3 || c1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(e.x, e.y);
    ctx.shadowColor = c1;
    ctx.shadowBlur = 16;

    switch (e.sub) {
      case 'spark': {
        ctx.globalAlpha = a;
        for (let i = 0; i < 9; i++) {
          const ang = i / 9 * Math.PI * 2 + k * 1.2;
          const r0 = 8 + k * e.r * 1.5;
          ctx.strokeStyle = i % 2 ? c2 : c1;
          ctx.lineWidth = 2.4 * (1 - k * 0.6);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0 * 0.8);
          ctx.lineTo(Math.cos(ang) * (r0 + 18), Math.sin(ang) * (r0 + 18) * 0.8);
          ctx.stroke();
        }
        ctx.fillStyle = c2;
        ctx.globalAlpha = a * 0.9;
        ctx.beginPath(); ctx.arc(0, 0, 16 * (1 - k) + 4, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'splash': {
        ctx.globalAlpha = a * 0.9;
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = i ? c2 : c1;
          ctx.lineWidth = 3 - i * 0.7;
          ctx.beginPath();
          ctx.ellipse(0, 0, (12 + k * e.r * 1.6) * (1 - i * 0.2), (7 + k * e.r) * (1 - i * 0.2), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(210,255,250,' + (a * 0.5) + ')';
        ctx.beginPath(); ctx.arc(0, -k * 14, 10 * (1 - k) + 3, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'wisps': {
        ctx.globalAlpha = a * 0.85;
        for (let i = 0; i < 7; i++) {
          const ang = i / 7 * Math.PI * 2;
          const rr = 10 + k * e.r;
          ctx.fillStyle = i % 2 ? c1 : c2;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * rr, Math.sin(ang) * rr * 0.7 - k * 12, 4.5 * (1 - k) + 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'rays': {
        ctx.globalAlpha = a;
        const n = e.rays || 8;
        for (let i = 0; i < n; i++) {
          const ang = i / n * Math.PI * 2;
          const len = (e.len || 60) * (0.4 + k * 0.8);
          ctx.strokeStyle = i % 2 ? c2 : c1;
          ctx.lineWidth = 3 * (1 - k * 0.5);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 6, Math.sin(ang) * 6);
          ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
          ctx.stroke();
        }
        break;
      }
      case 'shards': {
        ctx.globalAlpha = a;
        for (let i = 0; i < 7; i++) {
          const ang = i / 7 * Math.PI * 2 + 0.3;
          const d = 10 + k * e.r * 1.4;
          ctx.save();
          ctx.translate(Math.cos(ang) * d, Math.sin(ang) * d * 0.8);
          ctx.rotate(ang);
          ctx.fillStyle = i % 2 ? c2 : c1;
          ctx.beginPath();
          ctx.moveTo(7, 0); ctx.lineTo(0, -4); ctx.lineTo(-7, 0); ctx.lineTo(0, 4);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        break;
      }
      case 'rune': {
        ctx.globalAlpha = a;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 2.4;
        ctx.rotate(k * 2.2);
        ctx.strokeRect(-e.r * 0.5, -e.r * 0.5, e.r, e.r);
        ctx.beginPath();
        ctx.moveTo(-e.r * 0.5, -e.r * 0.5); ctx.lineTo(e.r * 0.5, e.r * 0.5);
        ctx.moveTo(e.r * 0.5, -e.r * 0.5); ctx.lineTo(-e.r * 0.5, e.r * 0.5);
        ctx.stroke();
        break;
      }
      case 'ring': {
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = c1;
        ctx.lineWidth = e.w || 4;
        ctx.beginPath();
        ctx.ellipse(0, e.y ? 0 : 0, 10 + k * (e.r || 60), (10 + k * (e.r || 60)) * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = a * 0.5;
        ctx.strokeStyle = c2;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, (10 + k * (e.r || 60)) * 0.7, (10 + k * (e.r || 60)) * 0.31, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'cross': {
        ctx.globalAlpha = a;
        ctx.strokeStyle = c2;
        ctx.lineWidth = 5 * (1 - k * 0.5);
        const L = (e.r || 40) * (0.5 + k * 0.8);
        ctx.beginPath(); ctx.moveTo(-L, -L); ctx.lineTo(L, L); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(L, -L); ctx.lineTo(-L, L); ctx.stroke();
        break;
      }
      case 'whirl': {
        ctx.globalAlpha = a * 0.85;
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = i ? c2 : c1;
          ctx.lineWidth = 4 - i;
          ctx.beginPath();
          for (let t = 0; t <= 40; t++) {
            const th = t / 40 * 5.2 + k * 7 + i * 2.1;
            const rr = (6 + t * 1.6) * (1 + k * 0.4);
            const px = Math.cos(th) * rr, py = Math.sin(th) * rr * 0.42;
            if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        break;
      }
      case 'rift': {
        ctx.globalAlpha = Math.min(1, a * 1.2);
        ctx.fillStyle = 'rgba(24,8,40,0.85)';
        ctx.beginPath();
        ctx.ellipse(0, 0, (e.r || 40) * (0.4 + k * 0.9), (e.r || 40) * 0.3 * (0.4 + k * 0.9), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c1;
        ctx.lineWidth = 3 * (1 - k * 0.5);
        for (let i = 0; i < 5; i++) {
          const ang = -Math.PI * 0.5 + (i - 2) * 0.42;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * (30 + k * 70), Math.sin(ang) * (20 + k * 40));
          ctx.stroke();
        }
        break;
      }
      case 'sun': {
        ctx.globalAlpha = a * 0.9;
        const rr = (e.r || 70) * (0.4 + k * 0.8);
        const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, rr);
        rg.addColorStop(0, 'rgba(255,255,255,0.95)');
        rg.addColorStop(0.4, c1);
        rg.addColorStop(1, 'rgba(255,170,40,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = c2;
        ctx.lineWidth = 3;
        for (let i = 0; i < 12; i++) {
          const ang = i / 12 * Math.PI * 2 + k;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * rr * 0.7, Math.sin(ang) * rr * 0.7);
          ctx.lineTo(Math.cos(ang) * rr * 1.15, Math.sin(ang) * rr * 1.15);
          ctx.stroke();
        }
        break;
      }
      case 'moon': {
        ctx.globalAlpha = a;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 7 * (1 - k * 0.6);
        const rr2 = (e.r || 60) * (0.5 + k * 0.7);
        ctx.beginPath(); ctx.arc(0, 0, rr2, -1.3, 1.3); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, rr2 * 0.82, -1.1, 1.1); ctx.stroke();
        break;
      }
      case 'hex': {
        ctx.globalAlpha = a;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 2.6;
        ctx.rotate(k * 3);
        for (let i = 0; i < 2; i++) {
          const rr3 = (e.r || 60) * (0.6 + k * 0.5) * (1 - i * 0.42);
          ctx.beginPath();
          for (let j = 0; j <= 6; j++) {
            const ang = j / 6 * Math.PI * 2;
            const px = Math.cos(ang) * rr3, py = Math.sin(ang) * rr3;
            if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        break;
      }
      case 'bolt': {
        ctx.globalAlpha = a;
        ctx.strokeStyle = c1;
        ctx.lineWidth = 6 * (1 - k * 0.5);
        ctx.beginPath();
        let yy = -e.r || -120;
        ctx.moveTo(0, yy);
        while (yy < 0) {
          yy += 26;
          ctx.lineTo((Math.random() - 0.5) * 26, yy);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------
     단계별 오라·임팩트 (1~6단계 차이를 화면에서 분명하게)
     ------------------------------------------------------------ */
  function ringPath(ctx, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(1, rx), Math.max(1, ry), rot || 0, 0, Math.PI * 2);
  }

  function stageAura(ctx, u, ph, sp) {
    if (!u || !sp) return;
    const tier = u.tier || 1;
    const glow = sp.glow || '#ffe0a0';
    const c1 = sp.c1 || '#ffffff';
    const t = (window.Mythic && window.Mythic.state) ? window.Mythic.state().time : 0;
    const K = 0.8 + ((sp.power || 1) - 1) * 0.45;
    const R = (16 + tier * 2.6) * K;
    ctx.save();
    ctx.translate(u.x, u.y + 2);
    ctx.globalCompositeOperation = 'lighter';

    /* 3단계 이상 : 발밑 룬 링 상시 */
    if (tier >= 3) {
      ctx.globalAlpha = 0.14 + 0.06 * Math.sin(t * 2.4 + u.bob);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6;
      ringPath(ctx, R, R * 0.36); ctx.stroke();
      if (tier >= 4) {
        /* 회전하는 룬 호 3개 (점선 대신 얇은 호 — 바닥이 지저분해 보이지 않게) */
        for (let i = 0; i < 3; i++) {
          const a0 = t * 0.9 + i * (Math.PI * 2 / 3);
          ctx.globalAlpha = 0.10;
          ctx.strokeStyle = glow;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, R * 1.26, R * 1.26 * 0.46, 0, a0, a0 + 0.62);
          ctx.stroke();
        }
      }
    }

    if (!ph) { ctx.restore(); return; }
    const { stage, k } = ph;

    if (stage === 'prepare') {
      /* 기 모으기 : 위에서 내려오는 수렴 링 */
      const n = Math.min(2, tier - 2);
      for (let i = 0; i < n; i++) {
        const rr = R * (2.1 - 1.25 * k) * (1 - i * 0.24);
        ctx.globalAlpha = (0.10 + 0.30 * k) * (1 - i * 0.2);
        ctx.strokeStyle = i === 0 ? '#ffffff' : c1;
        ctx.lineWidth = (1.6 + tier * 0.35) * K;
        ringPath(ctx, rr, rr * (0.34 + i * 0.06));
        ctx.stroke();
      }
      if (tier >= 4) {
        /* 상승 기류 불티 */
        for (let i = 0; i < 3 + tier; i++) {
          const a = i / (3 + tier) * Math.PI * 2 + t * 1.6;
          const rr = R * (1.15 + 0.5 * Math.sin(t * 3 + i));
          const yy = -((k * 56 + i * 9) % 70) - 4;
          ctx.globalAlpha = (0.35 + 0.4 * k) * (1 + yy / 90);
          ctx.fillStyle = i % 2 ? c1 : glow;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * rr, yy, 1.8 + tier * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (stage === 'release') {
      /* 타격 순간 : 단계만큼 넓게 터지는 충격 테 + 파편 */
      const e = Math.min(1, k * 1.25);
      ctx.globalAlpha = (1 - e) * 0.9;
      ctx.strokeStyle = c1;
      ctx.lineWidth = (3.2 + tier * 0.8) * K * (1 - e * 0.55);
      ringPath(ctx, R * (0.7 + e * (1.5 + tier * 0.16)), R * (0.7 + e * (1.5 + tier * 0.16)) * 0.38);
      ctx.stroke();
      ctx.globalAlpha = (1 - e) * 0.6;
      ctx.strokeStyle = glow;
      ctx.lineWidth = (2 + tier * 0.4) * K;
      ringPath(ctx, R * (0.4 + e * (1.0 + tier * 0.12)), R * (0.4 + e * (1.0 + tier * 0.12)) * 0.34);
      ctx.stroke();
      const n = Math.min(10, tier * 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (u.bob || 0);
        const d = R * (0.5 + e * (1.7 + tier * 0.15));
        ctx.globalAlpha = (1 - e) * 0.8;
        ctx.fillStyle = i % 2 ? '#ffffff' : glow;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.36 - e * 10, (1.6 + tier * 0.3) * (1 - e), 0, Math.PI * 2);
        ctx.fill();
      }
      /* 6단계 : 바닥에서 솟는 광기둥 */
      if (tier >= 6) {
        const rg = ctx.createLinearGradient(0, -10, 0, -150);
        rg.addColorStop(0, 'rgba(255,255,255,0.30)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = (1 - e) * 0.7;
        ctx.fillStyle = rg;
        ctx.fillRect(-16 * K, -150, 32 * K, 145);
      }
    } else {
      ctx.globalAlpha = 0.22 * (1 - k);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.6;
      ringPath(ctx, R * (1.6 + 0.4 * k), R * (1.6 + 0.4 * k) * 0.36);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------
     스킬 시전 모션 (평타와 확연히 구분되는 준비 오라 → 폭발)
     c = { p, name, color, shape }
     ------------------------------------------------------------ */
  function drawCast(ctx, u, c, sp, layer) {
    if (!u || !c) return;
    const el = sp || {};
    const tier = u.tier || 4;
    const col = c.color || el.glow || '#ffe6a0';
    const t = (window.Mythic && window.Mythic.state) ? window.Mythic.state().time : 0;
    const p = Math.max(0, Math.min(1, c.p));
    const K = 0.8 + ((el.power || 1) - 1) * 0.5;
    const px = u.x + u.facing * 26, py = u.y - 74;
    const back = layer !== 'front';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (p < 0.55) {
      /* ── 시전 준비 ── */
      const q = p / 0.55;
      if (back) {
        /* 발밑 룬 링 : 바깥에서 안으로 조여든다 */
        ctx.save();
        ctx.translate(u.x, u.y + 2);
        const R = (34 + tier * 5) * K;
        for (let i = 0; i < 2; i++) {
          const rr = R * (1.6 - q * 0.8) * (1 - i * 0.22);
          ctx.globalAlpha = (0.16 + 0.30 * q) * (1 - i * 0.3);
          ctx.strokeStyle = i === 0 ? col : '#ffffff';
          ctx.lineWidth = 2.0 * K;
          ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        }
        /* 룬 눈금 */
        ctx.globalAlpha = 0.22 + 0.34 * q;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 - t * 1.2;
          const rr = R * 0.95;
          const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.36;
          ctx.beginPath();
          ctx.moveTo(x - 3.5, y - 5); ctx.lineTo(x + 2.5, y); ctx.lineTo(x - 3.5, y + 5);
          ctx.stroke();
        }
        ctx.restore();
        /* 몸 뒤 빛기둥 */
        const lg = ctx.createLinearGradient(0, u.y + 2, 0, u.y - 150);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.5, col + '2e');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 0.4 + 0.5 * q;
        ctx.fillStyle = lg;
        ctx.fillRect(u.x - 12 * K, u.y - 150, 24 * K, 152);
      } else {
        /* 손끝 응집 구체 + 빨려드는 불티 */
        const orb = 3 + 10 * q * (1 + tier * 0.04);
        ctx.globalAlpha = 0.95;
        const rg = ctx.createRadialGradient(px, py, 1, px, py, orb * 1.7);
        rg.addColorStop(0, 'rgba(255,255,255,0.92)');
        rg.addColorStop(0.34, col);
        rg.addColorStop(0.66, col + '66');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(px, py, orb * 1.7, 0, Math.PI * 2); ctx.fill();
        const n = 5 + tier;
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + q * 5;
          const d = orb * (3.2 - 2.3 * q);
          ctx.globalAlpha = 0.28 + 0.45 * q;
          ctx.fillStyle = i % 2 ? '#ffffff' : col;
          ctx.beginPath();
          ctx.arc(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.8, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      /* ── 발동 ── */
      const e = Math.min(1, (p - 0.55) / 0.45);
      if (back) {
        /* 캐릭터 뒤 후광 */
        const fl = Math.sin(Math.min(1, e * 1.7) * Math.PI);
        const rr2 = 28 + tier * 4;
        const rg2 = ctx.createRadialGradient(u.x, u.y - 62, 2, u.x, u.y - 62, rr2 * K);
        rg2.addColorStop(0, 'rgba(255,255,255,' + (0.10 * fl) + ')');
        rg2.addColorStop(0.45, col + '33');
        rg2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg2;
        ctx.beginPath(); ctx.arc(u.x, u.y - 62, rr2 * K, 0, Math.PI * 2); ctx.fill();
      } else {
        /* 바닥 충격파 2겹 + 방사 광선 */
        ctx.save();
        ctx.translate(u.x, u.y + 2);
        const R = (44 + tier * 6) * K;
        ctx.globalAlpha = (1 - e) * 0.5;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.8 * K * (1 - e * 0.6);
        ctx.beginPath(); ctx.ellipse(0, 0, R * (0.4 + e * 1.2), R * (0.4 + e * 1.2) * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.0 * K;
        ctx.globalAlpha = (1 - e) * 0.45;
        ctx.beginPath(); ctx.ellipse(0, 0, R * (0.2 + e * 1.7), R * (0.2 + e * 1.7) * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        const n = 8 + tier;
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2;
          const len = R * (0.5 + e * 0.9);
          ctx.globalAlpha = (1 - e) * 0.5;
          ctx.strokeStyle = i % 2 ? '#ffffff' : col;
          ctx.lineWidth = 1.8 * (1 - e * 0.5);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8 * 0.4);
          ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.4);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------
     조회 API
     ------------------------------------------------------------ */
  function archOf(def) {
    const s = spec(def);
    return s ? s.arch : 'sword';
  }

  function table() {
    const out = { units: {}, gods: {} };
    if (window.M70) {
      M70.MATERIALS.concat(M70.RELATIONS).forEach(m => {
        const d = M70.nodeDef(m.id);
        if (d) out.units[m.id] = { name: d.name, arch: archOf(d), elem: d.family, proj: spec(d).proj, hit: spec(d).hit };
      });
      M70.GOD_ORDER.forEach(f => {
        [4, 5, 6].forEach(t => {
          const d = M70.nodeDef('god:' + f + ':' + t);
          if (d) out.gods[f + ':' + t] = { name: d.name, arch: archOf(d), sig: spec(d).sig, proj: spec(d).proj };
        });
      });
    }
    return out;
  }

  window.MOTION = {
    ELEM, ARCH, UNIT_ARCH, GOD_MOTION,
    spec, pose, drawTrail, drawProjectile, drawEffect, hitFx, signFx,
    stageAura, drawCast, stageMul,
    archOf, table,
    archList: () => Object.keys(ARCH),
    count: () => Object.keys(UNIT_ARCH).length
  };
})();
