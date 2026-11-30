/* ============================================================
   신화 랜덤 디펜스 v3 · HUD / 조합소 UI
   ============================================================ */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const M = () => window.M70;
  const G = () => window.Mythic;

  const el = {
    unitCard: $('unitCard'),
    ucImg: $('ucImg'), ucName: $('ucName'), ucTier: $('ucTier'),
    ucRole: $('ucRole'), ucDesc: $('ucDesc'), ucDmg: $('ucDmg'), ucRng: $('ucRng'), ucRate: $('ucRate'),
    ucSkills: $('ucSkills'),
    sellBtn: $('sellBtn'), sellPrice: $('sellPrice'),
    waveNum: $('waveNum'), waveTimer: $('waveTimer'), chapterName: $('chapterName'),
    aliveCount: $('aliveCount'), capCount: $('capCount'), wavePips: $('wavePips'),
    goldNum: $('goldNum'),
    bossBar: $('bossBar'), bossName: $('bossName'), bossFill: $('bossFill'),
    summonBtn: $('summonBtn'), summonCost: $('summonCost'),
    oddsBtn: $('oddsBtn'), oddsLv: $('oddsLv'), oddsCost: $('oddsCost'),
    lineageBtn: $('lineageBtn'), lineageLv: $('lineageLv'),
    oracleBtn: $('oracleBtn'), oracleCost: $('oracleCost'),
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
    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = Math.min(vw / 1600, vh / 900);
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
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2000);
  }
  function banner(txt) {
    el.banner.textContent = txt;
    el.banner.classList.remove('show');
    void el.banner.offsetWidth;
    el.banner.classList.add('show');
  }

  const TIER = ['', '1단계', '2단계', '3단계', '4단계', '5단계', '6단계'];
  const TIER_KO = ['', '재료', '재료', '인연', '신격', '신화', '최종'];
  const SKILL_TIER_LABEL = { 4: '4단계', 5: '5단계', 6: '6단계' };

  function imgOf(nodeId, tier) {
    const M70 = M();
    if (!M70) return '';
    const d = M70.nodeDef(nodeId);
    return d ? d.file : '';
  }

  function renderSkills(s) {
    if (!el.ucSkills) return;
    if (!s || !s.skills || !s.skills.length) {
      el.ucSkills.innerHTML = s && s.ability
        ? '<div class="uc-ab"><b>고유 능력</b><span>' + s.ability + '</span></div>' : '';
      return;
    }
    el.ucSkills.innerHTML = s.skills.map(k => {
      const cls = k.active ? (k.passive ? 'on passive' : 'on') : 'off';
      return '<div class="uc-sk ' + cls + '">' +
        '<i>' + SKILL_TIER_LABEL[k.t] + '</i>' +
        '<b>' + k.n + '</b>' +
        (k.passive ? '<em>상시</em>' : (k.active ? '<em>' + (k.cd > 0 ? k.cd + 's' : '준비') + '</em>' : '<em>잠김</em>')) +
        '</div>';
    }).join('');
  }

  function showUnit(u) {
    if (!u) return;
    el.unitCard.classList.remove('is-hidden');
    el.ucImg.src = u.def.file;
    el.ucName.textContent = u.def.title || u.def.name;
    el.ucTier.textContent = TIER[u.tier] + ' ' + TIER_KO[u.tier];
    el.ucRole.textContent = u.def.role;
    el.ucDesc.textContent = u.def.abilityText || '';
    el.ucDmg.textContent = '공격 ' + Math.round(u.def.dmg).toLocaleString('en-US');
    el.ucRng.textContent = '사거리 ' + Math.round(u.def.range);
    el.ucRate.textContent = '주기 ' + u.def.rate + 's';
    el.sellPrice.textContent = '+' + Math.round(28 * Math.pow(1.9, u.tier - 1)).toLocaleString('en-US');
    const sk = (M() && u.def.kind === 'god') ? M().skillsOf(u.family) : [];
    renderSkills({
      ability: u.def.abilityText,
      skills: sk.map((s, i) => ({
        n: s.n, t: s.t, d: s.d,
        active: s.t <= u.tier,
        cd: Math.max(0, Math.round(((u.skillCd && u.skillCd[i]) || 0) * 10) / 10),
        passive: s.shape === 'charge' || s.shape === 'rage'
      }))
    });
  }
  function hideUnit() { el.unitCard.classList.add('is-hidden'); }

  let lastPips = -1;
  function update(s) {
    el.goldNum.textContent = Math.floor(s.gold).toLocaleString('en-US');
    el.waveNum.textContent = s.wave;
    el.waveTimer.textContent = s.timerTxt;
    el.aliveCount.textContent = s.alive;
    el.capCount.textContent = s.cap;
    el.chapterName.textContent = 'CHAPTER ' + s.chapter.num + ' · ' + s.chapter.name + ' · ' + s.wave + '/' + s.waves;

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

    el.summonCost.textContent = s.summonCost;
    el.summonBtn.classList.toggle('disabled', !s.canSummon);
    const maxed = s.oddsLvl >= 5;
    el.oddsLv.textContent = 'Lv.' + s.oddsLvl;
    el.oddsCost.textContent = maxed ? 'MAX' : s.oddsCost;
    el.oddsBtn.classList.toggle('maxed', maxed);
    if (el.oracleCost) el.oracleCost.textContent = s.oracleCost;
    if (el.oracleBtn) el.oracleBtn.classList.toggle('disabled', s.gold < s.oracleCost);
    if (el.lineageLv) el.lineageLv.textContent = s.lineage === 'greek' ? '그리스' : s.lineage === 'norse' ? '북유럽' : '전체';

    if (s.boss) {
      el.bossBar.classList.remove('is-hidden');
      el.bossName.textContent = s.boss.name;
      el.bossFill.style.width = Math.max(0, Math.min(100, s.boss.hp / s.boss.max * 100)) + '%';
    } else if (s.named) {
      el.bossBar.classList.remove('is-hidden');
      el.bossName.textContent = 'NAMED · ' + s.named.name;
      el.bossFill.style.width = Math.max(0, Math.min(100, s.named.hp / s.named.max * 100)) + '%';
    } else {
      el.bossBar.classList.add('is-hidden');
    }

    if (s.selected && !el.unitCard.classList.contains('is-hidden')) {
      const sel = s.selected;
      el.ucName.textContent = sel.title || sel.name;
      el.ucTier.textContent = TIER[sel.tier] + ' ' + TIER_KO[sel.tier];
      el.ucDmg.textContent = '공격 ' + Math.round(sel.dmg).toLocaleString('en-US');
      el.ucRng.textContent = '사거리 ' + sel.range;
      el.ucRate.textContent = '주기 ' + sel.rate + 's';
      el.sellPrice.textContent = '+' + Math.round(sel.sell).toLocaleString('en-US');
      renderSkills(sel);
    }
    if (rp.open) {
      const info = $('rpStockInfo');
      if (info) info.textContent = '보관함 ' + (s.stock || 0) + '기 · 골드 ' + Math.floor(s.gold).toLocaleString('en-US');
    }
  }

  /* ---------------- result ---------------- */
  function showResult(r) {
    el.resultOverlay.classList.remove('is-hidden');
    el.resultKicker.textContent = 'CHAPTER ' + ['I', 'II', 'III', 'IV'][(r.chapter - 1) % 4];
    el.resultTitle.textContent = r.win ? '승리' : '패배';
    el.resultTitle.style.filter = r.win ? '' : 'hue-rotate(-18deg) saturate(1.2)';
    el.resultDesc.textContent = r.win
      ? '30웨이브 보스를 정화했습니다 · 다음 챕터가 열립니다'
      : '몬스터가 한도를 넘어 신전이 함락되었습니다';
    el.resWave.textContent = r.wave;
    el.resKills.textContent = r.kills;
    el.resBest.textContent = (TIER[r.best] || '1단계');
    el.resReward.classList.toggle('is-hidden', !r.win);
    el.resultBtn.textContent = r.win ? '다음 챕터' : '다시 도전';
    el.resultOverlay.dataset.win = r.win ? '1' : '0';
  }
  function hideResult() { el.resultOverlay.classList.add('is-hidden'); }

  /* ============================================================
     조합소 패널
     ============================================================ */
  const rp = {
    panel: $('recipePanel'), list: $('rpList'), detail: $('rpDetail'),
    openBtn: $('recipeBtn'), closeBtn: $('recipeClose'),
    tab: 'gods', family: 'zeus', relId: 'pegasus', matId: 'rhea', open: false
  };

  function owned(id) { return G() && G().owned ? G().owned(id) : 0; }
  function node(id) { return M() ? M().nodeDef(id) : null; }

  function buildList() {
    rp.list.innerHTML = '';
    if (rp.tab === 'gods') {
      (M().GOD_ORDER || []).forEach(f => {
        const g = M().GODS[f];
        const s6 = owned('god:' + f + ':6');
        const s5 = owned('god:' + f + ':5');
        const s4 = owned('god:' + f + ':4');
        const b = document.createElement('button');
        b.className = 'rp-item' + (f === rp.family ? ' on' : '');
        b.innerHTML = '<img src="' + imgOf('god:' + f + ':4') + '" alt="">' +
          '<span><b>' + g.name + '</b><i>' + (s6 ? '6단계 완성' : s5 ? '5단계 보유' : s4 ? '4단계 보유' : g.role) + '</i></span>' +
          (s6 ? '<em class="max">6</em>' : '');
        b.addEventListener('click', () => { rp.family = f; buildList(); buildDetail(); });
        rp.list.appendChild(b);
      });
    } else if (rp.tab === 'rel') {
      const list = (M().RELATIONS || []).slice();
      list.forEach(r => {
        const d = node(r.id);
        const n = owned(r.id);
        const b = document.createElement('button');
        b.className = 'rp-item' + (r.id === rp.relId ? ' on' : '');
        b.innerHTML = '<img src="' + (d ? d.file : '') + '" alt="">' +
          '<span><b>' + r.name + '</b><i>' + (M().recipeFor(r.id) ? '정식 조합식' : '생산식 미확정') + '</i></span>' +
          (n ? '<em>' + n + '</em>' : '');
        b.addEventListener('click', () => { rp.relId = r.id; buildList(); buildDetail(); });
        rp.list.appendChild(b);
      });
    } else {
      (M().MATERIALS || []).forEach(m => {
        const d = node(m.id);
        const n = owned(m.id);
        const b = document.createElement('button');
        b.className = 'rp-item mat' + (m.id === rp.matId ? ' on' : '');
        b.innerHTML = '<img src="' + (d ? d.file : '') + '" alt="">' +
          '<span><b>' + m.name + '</b><i>' + m.t + '단계 재료</i></span>' +
          (n ? '<em>' + n + '</em>' : '');
        b.addEventListener('click', () => { rp.matId = m.id; buildList(); buildDetail(); });
        rp.list.appendChild(b);
      });
    }
  }

  function partRow(p) {
    const d = node(p.id);
    const have = owned(p.id);
    return '<div class="rp-part' + (have >= p.count ? ' ok' : '') + '">' +
      '<img src="' + (d ? d.file : '') + '" alt="">' +
      '<div class="pi"><div class="pn">' + (d ? d.name : p.id) + ' <span class="tierTag t' + (d ? d.tier : 1) + '">' + (d ? d.tier : 1) + '단계</span></div>' +
      '<div class="pd">' + (d ? (d.kind === 'god' ? d.tier + '단계 최고신 · ' + (d.name || '') : (d.abilityText || '')) : '') + '</div></div>' +
      '<div class="pq">' + have + ' / ' + p.count + '</div></div>';
  }

  function craftBlock(id, label, note) {
    const info = G().craftInfo ? G().craftInfo(id) : null;
    const d = node(id);
    if (!info) {
      return '<div class="rp-craft"><div class="rp-chead"><b>' + label + '</b><span class="sub">' + (note || '') + '</span></div>' +
        '<div class="rp-legend">정식 조합식이 없습니다</div></div>';
    }
    const rows = info.parts.map(partRow).join('');
    const can = info.ok;
    return '<div class="rp-craft' + (can ? ' can' : '') + '">' +
      '<div class="rp-chead"><b>' + label + '</b>' +
      '<span class="sub">' + (d ? d.name + ' · ' + d.role : '') + '</span>' +
      '<button class="rp-btn' + (can ? '' : ' dim') + '" data-craft="' + id + '"' + (can ? '' : ' disabled') + '>조합</button></div>' +
      (note ? '<div class="rp-legend tight">' + note + '</div>' : '') +
      '<div class="rp-parts">' + rows + '</div></div>';
  }

  function buildDetail() {
    if (!M()) return;
    if (rp.tab === 'gods') {
      const f = rp.family, g = M().GODS[f];
      const skills = M().skillsOf(f);
      const s6 = owned('god:' + f + ':6'), s5 = owned('god:' + f + ':5'), s4 = owned('god:' + f + ':4');
      const plan = M().upperPlans(f);
      const skillRows = skills.map(s =>
        '<div class="rp-skill' + (s6 ? ' on' : '') + '">' +
        '<i class="t' + s.t + '">' + s.t + '단계</i>' +
        '<b>' + s.n + '</b>' +
        '<span>' + s.d + '</span>' +
        '<em>' + (s6 ? '사용 중' : s.t <= (s5 ? 5 : s4 ? 4 : 0) ? '해금' : '잠김') + '</em></div>').join('');

      rp.detail.innerHTML =
        '<div class="rp-dhead">' +
        '<img class="big" src="' + imgOf('god:' + f + ':6') + '" alt="">' +
        '<div><h3>' + g.name + ' <span class="tierTag t6">최고신</span></h3>' +
        '<div class="sub">' + g.role + ' · ' + (M().PANTHEON[g.pantheon] || '') + '</div>' +
        '<div class="ownline">4단계 ' + s4 + ' · 5단계 ' + s5 + ' · 6단계 ' + s6 + '</div></div></div>' +
        '<div class="rp-secttl">스킬 4종 <span>4단계 1개 · 5단계 1~3 · 6단계 1~4</span></div>' +
        '<div class="rp-skills">' + skillRows + '</div>' +
        '<div class="rp-secttl">정식 조합식 <span>PDF 10쪽 상위 인연 계획</span></div>' +
        craftBlock('god:' + f + ':4', '4단계 · 최고신 강림', '지정 3단계 인연 각 1기') +
        craftBlock('god:' + f + ':5', '5단계 · 신격 각성', '같은 신 4단계 2기') +
        craftBlock('god:' + f + ':6', '6단계 · 최종 진화',
          '같은 신 5단계 2기 + 4단계 2기 + 지정 3단계 2기' + (plan && plan.hold ? ' · M70 티르 경로 보류(프레이르 대체 미채택)' : ''));
    } else if (rp.tab === 'rel') {
      const r = (M().RELATIONS || []).find(x => x.id === rp.relId) || M().RELATIONS[0];
      const d = node(r.id);
      const rc = M().recipeFor(r.id);
      rp.detail.innerHTML =
        '<div class="rp-dhead">' +
        '<img class="big" src="' + (d ? d.file : '') + '" alt="">' +
        '<div><h3>' + r.name + ' <span class="tierTag t3">3단계 인연</span></h3>' +
        '<div class="sub">' + (d ? d.abilityText : '') + '</div>' +
        '<div class="ownline">보유 ' + owned(r.id) + '기 · 사거리 ' + (d ? Math.round(d.range) : 0) + ' · 주기 ' + (d ? d.rate : 0) + 's</div></div></div>' +
        (rc ? craftBlock(r.id, '조합식', '재료를 모아 원클릭 조합') :
          '<div class="rp-craft"><div class="rp-chead"><b>획득 경로</b><span class="sub">M70 정식 생산식 없음</span></div>' +
          '<div class="rp-legend">이 인연은 M70 인연 조합 20식에 없습니다. 신탁 소환(임시 경로)으로만 획득할 수 있습니다.</div></div>') +
        '<div class="rp-secttl">이 인연을 쓰는 최고신</div>' +
        '<div class="rp-uses">' + godUses(r.id).join('') + '</div>';
    } else {
      const m = (M().MATERIALS || []).find(x => x.id === rp.matId) || M().MATERIALS[0];
      const d = node(m.id);
      rp.detail.innerHTML =
        '<div class="rp-dhead">' +
        '<img class="big" src="' + (d ? d.file : '') + '" alt="">' +
        '<div><h3>' + m.name + ' <span class="tierTag t' + m.t + '">' + m.t + '단계 재료</span></h3>' +
        '<div class="sub">' + m.a + '</div>' +
        '<div class="ownline">보유 ' + owned(m.id) + '기 · 공격 ' + (d ? d.dmg : 0) + ' · 사거리 ' + (d ? Math.round(d.range) : 0) + '</div></div></div>' +
        '<div class="rp-secttl">이 재료를 쓰는 조합식</div>' +
        '<div class="rp-uses">' + bondUses(m.id).join('') + '</div>';
    }
    bindCraftButtons();
  }

  function godUses(relId) {
    const out = [];
    (M().GOD_ORDER || []).forEach(f => {
      const g = M().GODS[f];
      if (g.up4.indexOf(relId) >= 0 || g.up6.indexOf(relId) >= 0) {
        out.push('<span class="use"><img src="' + imgOf('god:' + f + ':4') + '" alt="">' + g.name +
          (g.up4.indexOf(relId) >= 0 ? ' <i>4단계</i>' : '') + (g.up6.indexOf(relId) >= 0 ? ' <i>6단계</i>' : '') + '</span>');
      }
    });
    return out.length ? out : ['<span class="use none">사용처 없음</span>'];
  }
  function bondUses(matId) {
    const out = [];
    (M().BOND_RECIPES || []).forEach(r => {
      const p = r.parts.find(x => x[0] === matId);
      if (!p) return;
      const d = node(r.out);
      out.push('<span class="use"><img src="' + (d ? d.file : '') + '" alt="">' + (d ? d.name : r.out) + ' <i>×' + p[1] + '</i></span>');
    });
    return out.length ? out : ['<span class="use none">사용처 없음</span>'];
  }

  function bindCraftButtons() {
    rp.detail.querySelectorAll('[data-craft]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.AudioEngine && window.AudioEngine.click();
        const id = btn.dataset.craft;
        if (G().craft(id)) { buildList(); buildDetail(); }
      });
    });
  }

  function buildStock() {
    const info = $('rpStockInfo');
    if (info && G()) info.textContent = '보관함 ' + (G().hud().stock || 0) + '기 · 골드 ' + Math.floor(G().state().gold).toLocaleString('en-US');
  }

  function render() {
    if (!M()) return;
    buildList();
    buildDetail();
    buildStock();
  }

  function openRecipe() {
    if (!G() || !M()) return;
    rp.open = true;
    rp.panel.classList.remove('is-hidden');
    render();
    if (G().setPaused) G().setPaused(true);
  }
  function closeRecipe() {
    rp.open = false;
    rp.panel.classList.add('is-hidden');
    if (G() && G().setPaused) G().setPaused(false);
  }

  /* ---------------- wiring ---------------- */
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
      setTimeout(() => toast('재료를 소환해 3단계 인연 → 최고신 4~6단계로 조합하세요 (조합소 R)'), 700);
    }

    el.summonBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      G().summon();
    });
    el.oddsBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      G().upgradeOdds();
    });
    if (el.lineageBtn) el.lineageBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      const cur = G().state().lineage;
      const next = cur === null ? 'greek' : cur === 'greek' ? 'norse' : null;
      G().setLineage(next);
      toast('소환 계열 · ' + (next === 'greek' ? '그리스' : next === 'norse' ? '북유럽' : '전체'));
    });
    if (el.oracleBtn) el.oracleBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      G().summonOracle();
    });
    el.speedBtn.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      const s = G().state();
      const next = s.speed === 1 ? 2 : s.speed === 2 ? 3 : 1;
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
    document.querySelectorAll('.rp-tab').forEach(t => {
      t.addEventListener('click', () => {
        window.AudioEngine && window.AudioEngine.click();
        rp.tab = t.dataset.tab;
        document.querySelectorAll('.rp-tab').forEach(x => x.classList.toggle('on', x === t));
        render();
      });
    });
    const auto = $('rpAutoAll');
    if (auto) auto.addEventListener('click', () => {
      window.AudioEngine && window.AudioEngine.click();
      if (G().craftAll) G().craftAll();
      render();
    });

    ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
      window.addEventListener(ev, () => window.AudioEngine && window.AudioEngine.resume(), { once: true, passive: true }));

    window.addEventListener('keydown', e => {
      if (!G()) return;
      if (e.repeat) return;
      if (e.key === 'Escape' && rp.open) { closeRecipe(); return; }
      if (e.key === 'r' || e.key === 'R') { if (rp.open) closeRecipe(); else openRecipe(); return; }
      if (rp.open) return;
      if (e.code === 'Space' || e.key === 's' || e.key === 'S') { e.preventDefault(); G().summon(); }
      if (e.key === 'f' || e.key === 'F') {
        const cur = G().state().speed;
        G().setSpeed(cur === 1 ? 2 : cur === 2 ? 3 : 1);
        el.speedLabel.textContent = G().state().speed + 'x';
      }
      if (e.key === 'm' || e.key === 'M') el.soundBtn.click();
    });
  }

  window.UI = {
    update, showUnit, hideUnit, toast, banner, showResult, hideResult,
    openRecipe, closeRecipe, recipeRefresh: () => { if (rp.open) render(); },
    isRecipeOpen: () => rp.open,
    dragHint(on) { el.dragHint.classList.toggle('is-hidden', !on); },
    flashSummon(lvl) {
      el.summonBtn.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }],
        { duration: 240, easing: 'ease-out' }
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
