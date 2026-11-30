/* ============================================================
   신화 랜덤 디펜스 · HUD / UI 브리지
   ============================================================ */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const viewport = $('viewport');

  const el = {
    unitCard: $('unitCard'),
    ucImg: $('ucImg'), ucName: $('ucName'), ucTier: $('ucTier'),
    ucRole: $('ucRole'), ucDesc: $('ucDesc'), ucDmg: $('ucDmg'), ucRng: $('ucRng'),
    sellBtn: $('sellBtn'), sellPrice: $('sellPrice'),
    waveNum: $('waveNum'), waveTimer: $('waveTimer'), chapterName: $('chapterName'),
    aliveCount: $('aliveCount'), capCount: $('capCount'), wavePips: $('wavePips'),
    goldNum: $('goldNum'),
    bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'),
    summonBtn: $('summonBtn'), summonCost: $('summonCost'),
    oddsBtn: $('oddsBtn'), oddsLv: $('oddsLv'), oddsCost: $('oddsCost'),
    speedBtn: $('speedBtn'), speedLabel: $('speedLabel'),
    soundBtn: $('soundBtn'),
    toast: $('toast'), banner: $('banner'), dragHint: $('dragHint'),
    startOverlay: $('startOverlay'), startBtn: $('startBtn'),
    resultOverlay: $('resultOverlay'), resultTitle: $('resultTitle'), resultDesc: $('resultDesc'),
    resultKicker: $('resultKicker'), resWave: $('resWave'), resKills: $('resKills'),
    resBest: $('resBest'), resReward: $('resReward'), resultBtn: $('resultBtn')
  };

  /* ---------------- scaling ---------------- */
  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 0;
    const scale = Math.min((vw - pad) / 1600, (vh - pad) / 900);
    stage.style.transform = 'scale(' + scale + ')';
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  resize();

  /* ---------------- helpers ---------------- */
  let toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1900);
  }

  function banner(txt) {
    el.banner.textContent = txt;
    el.banner.classList.remove('show');
    void el.banner.offsetWidth;
    el.banner.classList.add('show');
  }

  const TIER = ['', '1단계', '2단계', '3단계', '4단계', '5단계', '6단계'];
  const TIER_KO = ['', '인연', '인연', '신격', '각성', '신화', '최종'];

  function showUnit(u) {
    el.unitCard.classList.remove('is-hidden');
    el.ucImg.src = u.def.file;
    el.ucName.textContent = u.def.stageTitle;
    el.ucTier.textContent = TIER[u.level] + ' ' + TIER_KO[u.level];
    el.ucRole.textContent = u.def.role;
    el.ucDesc.textContent = u.def.desc;
    el.ucDmg.textContent = '공격 ' + Math.round(u.def.dmg[u.level]).toLocaleString('en-US');
    el.ucRng.textContent = '사거리 ' + u.def.range[u.level];
    el.sellPrice.textContent = '+' + Math.round(100 * Math.pow(2, u.level - 1) * 0.6).toLocaleString('en-US');
  }
  function hideUnit() { el.unitCard.classList.add('is-hidden'); }

  let lastPips = -1;
  function update(s) {
    el.goldNum.textContent = Math.floor(s.gold).toLocaleString('en-US');
    el.waveNum.textContent = s.wave;
    el.waveTimer.textContent = s.timerTxt;
    el.aliveCount.textContent = s.alive;
    el.capCount.textContent = s.cap;
    el.chapterName.textContent = 'CHAPTER ' + s.chapter.num + ' · ' + s.chapter.name;

    const pips = ((s.wave - 1) % 5) + 1;
    if (pips !== lastPips) {
      lastPips = pips;
      el.wavePips.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        const b = document.createElement('i');
        if (i < pips) b.className = 'on';
        el.wavePips.appendChild(b);
      }
    }

    const cost = s.summonCost;
    el.summonCost.textContent = cost;
    el.summonBtn.classList.toggle('disabled', !s.canSummon);
    const maxed = s.oddsLvl >= 5;
    el.oddsLv.textContent = 'Lv.' + s.oddsLvl;
    el.oddsCost.textContent = maxed ? 'MAX' : s.oddsCost;
    el.oddsBtn.classList.toggle('maxed', maxed);

    if (s.boss) {
      el.bossBar.classList.remove('is-hidden');
      el.bossName.textContent = s.boss.name;
      el.bossFill.style.width = Math.max(0, Math.min(100, s.boss.hp / s.boss.max * 100)) + '%';
    } else {
      el.bossBar.classList.add('is-hidden');
    }

    if (s.selected) {
      // refresh stats live (level may have changed through merge)
      if (!el.unitCard.classList.contains('is-hidden')) {
        el.ucName.textContent = s.selected.title || s.selected.name;
        el.ucTier.textContent = TIER[s.selected.level] + ' ' + TIER_KO[s.selected.level];
        el.ucDmg.textContent = '공격 ' + s.selected.dmg.toLocaleString('en-US');
        el.ucRng.textContent = '사거리 ' + s.selected.range;
        el.sellPrice.textContent = '+' + s.selected.sell.toLocaleString('en-US');
      }
    }
  }

  /* ---------------- result ---------------- */
  function showResult(r) {
    el.resultOverlay.classList.remove('is-hidden');
    el.resultKicker.textContent = 'CHAPTER ' + ['I', 'II', 'III', 'IV'][(r.chapter - 1) % 4];
    el.resultTitle.textContent = r.win ? '승리' : '패배';
    el.resultTitle.style.filter = r.win ? '' : 'hue-rotate(-18deg) saturate(1.2)';
    el.resultDesc.textContent = r.win
      ? '보스 웨이브를 정화했습니다 · 다음 챕터가 열립니다'
      : '몬스터가 ' + 40 + '기를 넘어 신전이 함락되었습니다';
    el.resWave.textContent = r.wave;
    el.resKills.textContent = r.kills;
    el.resBest.textContent = (TIER[r.best] || '1단계');
    el.resReward.classList.toggle('is-hidden', !r.win);
    el.resultBtn.textContent = r.win ? '다음 챕터' : '다시 도전';
    el.resultOverlay.dataset.win = r.win ? '1' : '0';
  }
  function hideResult() { el.resultOverlay.classList.add('is-hidden'); }

  /* ---------------- recipe panel ---------------- */
  const rp = {
    panel: $('recipePanel'), gods: $('rpGods'), chain: $('rpChain'), detail: $('rpDetail'),
    openBtn: $('recipeBtn'), closeBtn: $('recipeClose'),
    family: 'zeus', level: 4, open: false
  };

  function spr(family, level) {
    return 'assets/art/' + (window.spriteKey ? window.spriteKey(family, level) : 'god_' + family + '_' + level) + '.webp';
  }
  function nameOf(family, level) {
    return window.stageName ? window.stageName(family, level) : (window.GODS[family] || {}).name || '';
  }
  const TIER_NM = ['', '1단계', '2단계', '3단계', '4단계', '5단계', '6단계'];

  function buildGods() {
    if (!window.FAMILIES) return;
    rp.gods.innerHTML = '';
    window.FAMILIES.forEach(f => {
      const b = document.createElement('button');
      b.className = 'rp-god' + (f === rp.family ? ' on' : '');
      b.dataset.family = f;
      b.innerHTML = '<img src="' + spr(f, 4) + '" alt=""><span><b>' + (window.GODS[f] || {}).name +
        '</b><i>' + nameOf(f, 6) + '</i></span>';
      b.addEventListener('click', () => {
        rp.family = f;
        Array.from(rp.gods.children).forEach(el => el.classList.toggle('on', el.dataset.family === f));
        render();
      });
      rp.gods.appendChild(b);
    });
  }

  function ownedCount(family, level) {
    const M = G();
    if (!M || !M.inventory) return 0;
    const inv = M.inventory()[family] || [];
    return inv[level] || 0;
  }

  function buildChain() {
    rp.chain.innerHTML = '';
    for (let lv = 1; lv <= 6; lv++) {
      const d = document.createElement('div');
      const own = ownedCount(rp.family, lv);
      const cards = (window.CARD_COST || {})[lv] || 1;
      d.className = 'rp-step' + (lv === rp.level ? ' on' : '');
      d.dataset.level = lv;
      d.innerHTML =
        '<span class="lv">' + lv + '</span>' +
        '<img src="' + spr(rp.family, lv) + '" alt="">' +
        '<div class="nm">' + nameOf(rp.family, lv) + '</div>' +
        '<div class="own' + (own ? '' : ' no') + '">보유 ' + own + '</div>' +
        '<div class="cards">1단계 ' + cards + '장</div>';
      d.addEventListener('click', () => {
        rp.level = lv;
        render();
      });
      rp.chain.appendChild(d);
    }
  }

  function buildDetail() {
    const M = G();
    const fam = rp.family, lv = rp.level;
    const gm = (window.GODS || {})[fam] || {};
    if (lv === 1) {
      rp.detail.innerHTML =
        '<div class="rp-dhead"><h3>' + nameOf(fam, 1) + ' · 1단계 인연</h3>' +
        '<span class="sub">' + gm.name + ' 계보의 기본 카드</span></div>' +
        '<div class="rp-legend">1단계는 소환으로만 얻습니다. 같은 신의 1단계를 2체 모으면 2단계,' +
        ' 2단계 1체 + 1단계 1체면 3단계가 됩니다. 4단계부터가 실제 신격 조합입니다.</div>';
      return;
    }
    const info = M && M.craftInfo ? M.craftInfo(fam, lv) : null;
    const rc = info || (window.recipeOf ? window.recipeOf(fam, lv) : null);
    if (!rc) { rp.detail.innerHTML = ''; return; }
    const parts = info ? info.parts : (rc.parts || []).map(p => ({
      level: p.level, count: p.count, note: p.note, name: p.name, have: ownedCount(fam, p.level), need: p.count,
      ok: ownedCount(fam, p.level) >= p.count
    }));
    const rows = parts.map(p =>
      '<div class="rp-part' + (p.ok ? ' ok' : '') + '">' +
      '<img src="' + spr(fam, p.level) + '" alt="">' +
      '<div class="pi"><div class="pn">' + p.name + ' · ' + TIER_NM[p.level] + '</div>' +
      '<div class="pd">' + (p.note || '') + '</div></div>' +
      '<div class="pq">' + p.have + ' / ' + p.need + '</div></div>').join('');

    const canCraft = !!(info && info.ok);

    // 이 신의 1~6단계 레시피 표 (2~6단계 행)
    let table = '';
    for (let lv2 = 2; lv2 <= 6; lv2++) {
      const rc2 = window.recipeOf ? window.recipeOf(fam, lv2) : null;
      if (!rc2) continue;
      const need = rc2.parts.map(p => p.name + ' ' + TIER_NM[p.level] + ' ×' + p.count).join(' + ');
      table += '<div class="rp-row' + (lv2 === lv ? ' cur' : '') + '">' +
        '<span class="rl">' + lv2 + '</span>' +
        '<span class="rn">' + need + '</span>' +
        '<span class="rc">1단계 ' + rc2.cards + '장</span></div>';
    }

    rp.detail.innerHTML =
      '<div class="rp-dhead"><h3>' + nameOf(fam, lv) + ' · ' + TIER_NM[lv] + ' 조합</h3>' +
      '<span class="sub">' + gm.name + ' 계보</span>' +
      '<span class="cards">1단계 카드 ' + rc.cards + '장</span></div>' +
      '<div class="rp-parts">' + rows + '</div>' +
      '<div class="rp-actions">' +
      '<button class="rp-btn" id="rpCraft"' + (canCraft ? '' : ' disabled') + '>조합 실행</button>' +
      '<button class="rp-btn ghost" id="rpAuto">가능한 만큼 조합</button>' +
      '<span class="rp-tip">' + (info && !info.free ? '필드에 빈 자리가 없습니다' :
        canCraft ? '재료가 모였습니다 · 바로 조합할 수 있습니다' : '재료가 부족합니다 (보유 / 필요)') + '</span>' +
      '</div>' +
      '<div class="rp-table-head">1~6단계 재료 조합표 · ' + gm.name + ' 계보</div>' +
      '<div class="rp-table">' + table + '</div>' +
      '<div class="rp-legend">같은 신의 유닛끼리 필드에서 겹쳐 합성하는 기존 방식도 그대로 됩니다.</div>';

    const c = $('rpCraft');
    if (c) c.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      if (M && M.craft) M.craft(fam, lv);
      render();
    });
    const a = $('rpAuto');
    if (a) a.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      const n = M && M.autoCraft ? M.autoCraft(fam) : 0;
      if (!n) toast('조합할 수 있는 재료가 없습니다');
      render();
    });
  }

  function render() {
    buildChain();
    buildDetail();
  }

  function openRecipe() {
    const M = G();
    if (!M) return;
    if (!window.FAMILIES) return;
    rp.open = true;
    rp.panel.classList.remove('is-hidden');
    buildGods();
    render();
    if (M.setPaused) M.setPaused(true);
  }
  function closeRecipe() {
    rp.open = false;
    rp.panel.classList.add('is-hidden');
    const M = G();
    if (M && M.setPaused) M.setPaused(false);
  }

  /* ---------------- wiring ---------------- */
  const G = () => window.Mythic;

  function bind() {
    el.startBtn.addEventListener('click', () => {
      if (!G()) return;
      if (!G().ready()) {
        const t = setInterval(() => {
          const p = G().progress ? G().progress() : 0;
          el.startBtn.textContent = '신전 여는 중 ' + p + '%';
          if (G().ready()) {
            clearInterval(t);
            el.startBtn.textContent = '신전 입장';
            begin();
          }
        }, 120);
        return;
      }
      begin();
    });

    function begin() {
      window.AudioEngine && window.AudioEngine.init();
      el.startOverlay.classList.add('is-hidden');
      G().start();
      setTimeout(() => toast('영웅을 소환하고, 같은 영웅을 겹쳐 합성하세요'), 700);
    }

    el.summonBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      G().summon();
    });
    el.oddsBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      G().upgradeOdds();
    });
    el.speedBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      const s = G().state();
      const next = s.speed === 1 ? 2 : 1;
      G().setSpeed(next);
      el.speedLabel.textContent = next + 'x';
      el.speedBtn.classList.toggle('off', next === 1);
    });
    el.soundBtn.addEventListener('click', () => {
      const AE = window.AudioEngine;
      if (!AE) return;
      AE.init();
      AE.setMuted(!AE.muted);
      el.soundBtn.classList.toggle('off', AE.muted);
      if (!AE.muted) AE.click();
    });
    el.sellBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      G().sell();
    });
    el.resultBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      const win = el.resultOverlay.dataset.win === '1';
      if (win) G().nextChapter(); else G().restart();
    });

    if (rp.openBtn) rp.openBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      if (rp.open) closeRecipe(); else openRecipe();
    });
    if (rp.closeBtn) rp.closeBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      closeRecipe();
    });
    if (rp.panel) rp.panel.addEventListener('pointerdown', e => e.stopPropagation());

    // audio unlock on any gesture
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
      window.addEventListener(ev, () => window.AudioEngine && window.AudioEngine.resume(), { once: true, passive: true }));

    // keyboard (desktop convenience)
    window.addEventListener('keydown', e => {
      if (!G()) return;
      if (e.repeat) return;
      if (e.key === 'Escape' && rp.open) { closeRecipe(); return; }
      if (e.key === 'r' || e.key === 'R') { if (rp.open) closeRecipe(); else openRecipe(); return; }
      if (rp.open) return;
      if (e.code === 'Space' || e.key === 's' || e.key === 'S') { e.preventDefault(); G().summon(); }
      if (e.key === 'f' || e.key === 'F') { G().setSpeed(G().state().speed === 1 ? 2 : 1); el.speedLabel.textContent = G().state().speed + 'x'; }
      if (e.key === 'm' || e.key === 'M') el.soundBtn.click();
    });
  }

  window.UI = {
    update, showUnit, hideUnit, toast, banner, showResult, hideResult,
    openRecipe, closeRecipe, recipeRefresh: render,
    isRecipeOpen: () => rp.open,
    dragHint(on) { el.dragHint.classList.toggle('is-hidden', !on); },
    flashSummon(lvl) {
      el.summonBtn.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }],
        { duration: 260, easing: 'ease-out' }
      );
    },
    oddsFlash() {
      el.oddsBtn.animate(
        [{ filter: 'brightness(1)' }, { filter: 'brightness(1.6)' }, { filter: 'brightness(1)' }],
        { duration: 420 }
      );
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
