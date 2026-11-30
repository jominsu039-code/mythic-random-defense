/* ============================================================
   신화 랜덤 디펜스 v4 · 로딩 → 로비 → 전투 화면 흐름
   - 로딩 : 실제 에셋 프리로드 진행률(0→100%) · 룬 프로그레스
   - 로비 : 신전 아레나 배경 · 최고신 14 라인업 · 챕터 · 4버튼
   - 도감 : 1~6단계 99유닛 · 56스킬 열람
   - 설정 : 사운드 · 배속 · 모션 강조
   ============================================================ */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const G = () => window.Mythic;
  const M = () => window.M70;

  const el = {
    loading: $('loadingScreen'), lsFill: $('lsFill'), lsPct: $('lsPct'), lsTip: $('lsTip'), lsTicks: $('lsTicks'),
    lsBg: document.querySelector('.ls-bg'),
    lobby: $('lobbyScreen'), lineup: $('lobbyEmblems'),
    start: $('lobbyStart'), startLabel: $('lobbyStartLabel'), startSub: $('lobbyStartSub'),
    codexBtn: $('lobbyCodex'), recipeBtn: $('lobbyRecipe'), settingsBtn: $('lobbySettings'),
    soundBtn: $('lobbySound'),
    record: $('lbRecord'), chapterNum: $('lbChapterNum'), chapterName: $('lbChapterName'), waveCount: $('lbWaveCount'),
    codex: $('codexPanel'), cxList: $('cxList'), cxDetail: $('cxDetail'), cxFoot: $('cxFoot'), cxClose: $('codexClose'),
    settings: $('settingsPanel'), stClose: $('settingsClose'), stSound: $('stSound'), stSoundVal: $('stSoundVal'),
    stSpeed: $('stSpeed'), stSpeedVal: $('stSpeedVal'), stMotion: $('stMotion'), stMotionVal: $('stMotionVal'),
    hudBack: $('lobbyBtn'), recipe: $('recipePanel')
  };

  const TIPS = [
    '고대 신전의 봉인을 푸는 중…',
    '올림포스의 뇌운을 불러오는 중…',
    '묠니르의 뇌광을 맞추는 중…',
    '명계의 균열을 여는 중…',
    '최고신 14명의 형상을 새기는 중…',
    '56스킬의 룬을 각인하는 중…',
    '전장의 30웨이브를 준비하는 중…'
  ];

  const state = {
    screen: 'loading',          // loading | lobby | combat
    shown: 0,
    log: [],
    cxTab: 'mat',
    cxSel: null,
    savedChapter: 1
  };

  /* ---------------- 로딩 ---------------- */
  function buildTicks() {
    if (!el.lsTicks) return;
    el.lsTicks.innerHTML = '';
    for (let i = 0; i < 28; i++) el.lsTicks.appendChild(document.createElement('i'));
  }

  function setProgress(p) {
    state.shown = p;
    if (state.log.length < 500 && (state.log.length === 0 || state.log[state.log.length - 1] !== Math.round(p))) state.log.push(Math.round(p));
    if (el.lsFill) el.lsFill.style.width = p + '%';
    if (el.lsPct) el.lsPct.textContent = Math.round(p) + '%';
    if (el.lsTicks) {
      const ticks = el.lsTicks.children;
      const on = Math.round(ticks.length * p / 100);
      for (let i = 0; i < ticks.length; i++) ticks[i].classList.toggle('on', i < on);
    }
    if (el.lsTip) el.lsTip.textContent = TIPS[Math.min(TIPS.length - 1, Math.floor(p / 100 * TIPS.length))];
  }

  function bootLoading() {
    buildTicks();
    setProgress(0);
    let raf = null;
    const t0 = performance.now();
    const tick = () => {
      const real = (window.Mythic && Mythic.progress) ? Mythic.progress() : 100;
      const ready = window.Mythic && Mythic.ready ? Mythic.ready() : true;
      // 표시값은 실제 로드에 부드럽게 따라가되 8초 이상 100%에 붙잡히지 않게
      const target = ready ? 100 : Math.min(96, real);
      const step = Math.max(0.35, (target - state.shown) * 0.16);
      setProgress(Math.min(target, state.shown + step));
      const elapsed = performance.now() - t0;
      if (state.shown >= 99.6 && ready && elapsed > 1400) {
        setProgress(100);
        setTimeout(toLobby, 380);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  /* ---------------- 로비 ---------------- */
  /* 로딩 배경 : 사용자 제작 세계관 배경 8종 중 매번 하나 */
  function pickLoadingBg() {
    if (!el.lsBg) return 1;
    const n = 1 + Math.floor(Math.random() * 8);
    el.lsBg.style.backgroundImage = "url('assets/load_bg_" + n + ".webp')";
    return n;
  }

  /* 최고신 14 엠블럼 프리즈 (사용자 원본 아이콘) */
  function buildLineup() {
    if (!el.lineup || !M()) return;
    const line = ['zeus', 'poseidon', 'hades', 'athena', 'ares', 'apollo', 'artemis', 'hekate',
      'odin', 'thor', 'freya', 'loki', 'tyr', 'heimdall'];
    el.lineup.innerHTML = '';
    line.forEach((f, i) => {
      const d = M().nodeDef('god:' + f + ':6');
      const g = (M().GODS && M().GODS[f]) ? M().GODS[f] : null;
      if (!d) return;
      const b = document.createElement('button');
      b.title = (g ? g.name : f) + ' · 도감 열기';
      b.dataset.fam = f;
      const img = document.createElement('img');
      img.src = 'assets/art/emblem_' + f + '.webp';
      img.alt = g ? g.name : f;
      b.appendChild(img);
      b.addEventListener('click', () => {
        if (window.AudioEngine) AudioEngine.click();
        state.cxSel = d.id;
        openCodex('god');
        renderCodexList(); renderCodexDetail();
      });
      el.lineup.appendChild(b);
    });
  }

  function bestWave() {
    try { return parseInt(localStorage.getItem('mythic_best_wave') || '0', 10) || 0; } catch (e) { return 0; }
  }

  function refreshLobby() {
    const st = window.Mythic ? Mythic.state() : null;
    const hud = window.Mythic && Mythic.hud ? Mythic.hud() : null;
    const ch = st ? st.chapter : 1;
    const chName = hud && hud.chapter ? hud.chapter.name : '올림포스 신전';
    if (el.chapterNum) el.chapterNum.textContent = 'CHAPTER ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][(ch - 1) % 6];
    if (el.chapterName) el.chapterName.textContent = chName || '올림포스 신전';
    if (el.waveCount) el.waveCount.textContent = ((hud && hud.waves) || 30) + ' WAVES';
    if (el.record) {
      const bw = Math.max(bestWave(), st ? (st.wave - (st.phase === 'result' ? 1 : 0)) : 0);
      el.record.textContent = '최고 도달 · WAVE ' + Math.max(1, bw);
    }
    const running = st && st.phase === 'playing';
    if (el.startLabel) el.startLabel.textContent = running ? '전투 재개' : '전투 시작';
    if (el.startSub) el.startSub.textContent = running
      ? 'WAVE ' + st.wave + ' · 진행 중인 전투로 복귀'
      : 'CHAPTER ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][(ch - 1) % 6] + ' · ' + (chName || '올림포스 신전');
  }

  function toLobby(opts) {
    opts = opts || {};
    if (state.screen === 'lobby' && !opts.force) return;
    state.screen = 'lobby';
    if (el.loading) el.loading.classList.add('is-hidden');
    document.body.classList.add('in-lobby');
    closeCodex(true); closeSettings(true);
    buildLineup();
    refreshLobby();
    if (el.lobby) el.lobby.classList.remove('is-hidden');
    document.body.classList.add('in-lobby');
    if (window.Mythic && Mythic.setPaused) Mythic.setPaused(true);
    if (window.AudioEngine) { try { AudioEngine.resume(); } catch (e) {} }
  }

  function beginRun() {
    const st = window.Mythic ? Mythic.state() : null;
    if (!st) return;
    if (window.AudioEngine) { try { AudioEngine.init(); AudioEngine.setMuted(!AudioEngine.muted); AudioEngine.click(); } catch (e) {} }
    if (st.phase === 'playing') {
      // 진행 중 전투로 복귀
      if (el.lobby) el.lobby.classList.add('is-hidden');
      if (window.Mythic.setPaused) Mythic.setPaused(false);
      state.screen = 'combat';
      document.body.classList.remove('in-lobby');
      if (window.UI) UI.toast('전투로 복귀합니다');
      return;
    }
    if (el.lobby) el.lobby.classList.add('is-hidden');
    document.body.classList.remove('in-lobby');
    state.screen = 'combat';
    if (st.phase === 'result' || st.phase === 'idle') Mythic.restart();
    if (window.Mythic.setPaused) Mythic.setPaused(false);
    Mythic.start();
    if (window.UI) setTimeout(() => UI.toast('재료를 소환해 3단계 인연 → 최고신 4~6단계로 조합하세요 (조합소 R)'), 700);
  }

  /* ---------------- 도감 ---------------- */
  const TIER_LABEL = ['', '1단계 재료', '2단계 재료', '3단계 인연', '4단계 신격', '5단계 신화', '6단계 최종'];

  function cxItems(tab) {
    const out = [];
    if (!M()) return out;
    if (tab === 'mat') {
      M().MATERIALS.forEach(m => {
        const d = M().nodeDef(m.id);
        out.push({ id: m.id, name: d.name, sub: m.a, tier: d.tier, img: d.file, def: d });
      });
    } else if (tab === 'rel') {
      M().RELATIONS.forEach(r => {
        const d = M().nodeDef(r.id);
        out.push({ id: r.id, name: d.name, sub: r.a, tier: 3, img: d.file, def: d, combat: r.ab.k !== 'none' });
      });
    } else if (tab === 'god') {
      M().GOD_ORDER.forEach(f => {
        [6, 5, 4].forEach(t => {
          const d = M().nodeDef('god:' + f + ':' + t);
          out.push({ id: d.id, name: d.title, sub: d.role + ' · ' + d.abilityText, tier: t, img: d.file, def: d, fam: f });
        });
      });
    } else {
      M().GOD_ORDER.forEach(f => {
        const g = M().GODS[f];
        const d = M().nodeDef('god:' + f + ':6');
        out.push({ id: 'fam:' + f, name: g.name + ' · 4스킬', sub: M().SKILLS[f].map(s => s.n).join(' · '), tier: 6, img: d.file, def: d, fam: f, skills: M().SKILLS[f] });
      });
    }
    return out;
  }

  function renderCodexList() {
    if (!el.cxList) return;
    const items = cxItems(state.cxTab);
    el.cxList.innerHTML = '';
    items.forEach((it, i) => {
      const row = document.createElement('button');
      row.className = 'cx-item' + ((state.cxSel === it.id) ? ' on' : '');
      row.dataset.id = it.id;
      row.innerHTML =
        '<img src="' + it.img + '" alt="">' +
        '<div class="ci-main"><div class="ci-name">' + it.name + '</div>' +
        '<div class="ci-sub">' + (it.sub || '') + '</div></div>' +
        '<div class="ci-tier">' + (it.tier === 3 ? '인연' : it.tier + '단계') + '</div>';
      row.addEventListener('click', () => {
        if (window.AudioEngine) AudioEngine.click();
        state.cxSel = it.id;
        renderCodexList();
        renderCodexDetail();
      });
      el.cxList.appendChild(row);
    });
    if (el.cxFoot) {
      const counts = { mat: 30, rel: 27, god: 42, skill: 14 }[state.cxTab];
      el.cxFoot.textContent = 'M70 정식 사양 · ' + items.length + '항목 표시 (총 ' + counts + ') · 하위 재료 30 → 3단계 인연 27 → 최고신 14(4·5·6단계)';
    }
  }

  function skillCards(fam, tier) {
    const list = M().SKILLS[fam] || [];
    return '<div class="cx-skills">' + list.map(s => {
      const locked = tier < s.t;
      return '<div class="cx-skill' + (locked ? ' lock' : '') + '">' +
        '<b>' + s.n + '</b><i>' + s.t + '단계 · ' + (s.cd > 0 ? s.cd + 's' : '상시') + '</i>' +
        '<p>' + s.d + '</p></div>';
    }).join('') + '</div>';
  }

  function renderCodexDetail() {
    if (!el.cxDetail) return;
    const items = cxItems(state.cxTab);
    let it = items.find(x => x.id === state.cxSel);
    if (!it) it = items[0];
    if (!it) { el.cxDetail.innerHTML = ''; return; }
    state.cxSel = it.id;
    const d = it.def;
    const sp = window.MOTION ? window.MOTION.spec(d) : null;
    const motion = sp ? '<div class="cx-motion">공격 모션 <em>' + sp.archName + '</em>' +
      '<em>' + (sp.sig ? '시그니처 · ' + sp.sig : '속성 · ' + sp.proj) + '</em>' +
      (d.tier >= 4 ? '<em>원본 4포즈 프레임</em>' : '') + '</div>' : '';
    /* GIF 원본 4종은 도감에서 실제 모션 미리보기로 재생 */
    const PREVIEW = { kon: 'kon', briareus: 'briareus', orion: 'orion', thor: 'thor' };
    const prevKey = PREVIEW[it.id];
    const preview = prevKey ? '<img class="cx-preview" src="assets/art/preview_' + prevKey + '.webp" alt="' +
      (d.title || d.name) + ' 공격 모션 미리보기">' : '';
    let html = '<div class="cx-hero"><div class="cx-portrait"><img src="' + d.file + '" alt=""></div><div class="cx-info">' +
      '<div class="cx-name">' + (d.title || d.name) + '</div>' +
      '<div class="cx-meta"><span class="gold">' + (TIER_LABEL[d.tier] || '') + '</span>' +
      '<span>' + (M().PANTHEON[d.family] || M().GODS[d.family] ? (M().PANTHEON[d.family] || '북유럽') : '') + ' 계열</span>' +
      '<span>공격 ' + Math.round(d.dmg) + '</span><span>사거리 ' + Math.round(d.range) + '</span>' +
      '<span>주기 ' + d.rate + 's</span></div>' +
      '<div class="cx-ab"><b>' + (d.kind === 'god' ? '역할' : '고유 능력') + '</b>' + (d.abilityText || d.role) + '</div>' +
      motion +
      '</div></div>' +
      (preview ? '<div class="cx-prev-wrap"><span>원본 모션 미리보기</span>' + preview + '</div>' : '');
    if (it.skills) {
      html += '<div class="cx-skills" style="grid-template-columns:1fr 1fr">' + it.skills.map(s =>
        '<div class="cx-skill"><b>' + s.n + '</b><i>' + s.t + '단계 · ' + (s.cd > 0 ? s.cd + 's' : '상시') + '</i><p>' + s.d + '</p></div>'
      ).join('') + '</div>';
    } else if (d.kind === 'god' && d.god) {
      html += skillCards(d.family, d.tier);
    } else {
      const uses = [];
      if (M().RECIPES) {
        Object.keys(M().RECIPES).forEach(k => {
          const r = M().RECIPES[k];
          if (r.parts.some(pp => pp[0] === d.id)) {
            const nd = M().nodeDef(k);
            if (nd) uses.push(nd.title || nd.name);
          }
        });
      }
      html += '<div class="cx-ab" style="margin-top:12px"><b>사용처 · 계보</b>' +
        (d.kind === 'relation' ? '3단계 인연 · 최고신 4~6단계 정식 조합 재료' : '1~2단계 재료 · 소환으로 획득, 인연 조합 재료') +
        (uses.length ? '<br><span style="color:#ffe0a0">' + uses.join(' · ') + '</span>' : '') + '</div>';
    }
    el.cxDetail.innerHTML = html;
  }

  function openCodex(tab) {
    state.cxTab = tab || 'mat';
    if (!tab) state.cxSel = null;
    if (el.codex) el.codex.classList.remove('is-hidden');
    document.querySelectorAll('.cx-tab').forEach(t => t.classList.toggle('on', t.dataset.cx === state.cxTab));
    renderCodexList(); renderCodexDetail();
    if (window.AudioEngine) AudioEngine.click();
  }
  function closeCodex(silent) {
    if (el.codex) el.codex.classList.add('is-hidden');
    if (!silent && window.AudioEngine) AudioEngine.click();
  }

  /* ---------------- 설정 ---------------- */
  function syncSettings() {
    const muted = window.AudioEngine ? !!AudioEngine.muted : false;
    if (el.stSoundVal) el.stSoundVal.textContent = muted ? '꺼짐' : '켜짐';
    if (el.stSpeedVal) el.stSpeedVal.textContent = (window.Mythic ? Mythic.state().speed : 1) + 'x';
    if (el.stMotionVal) el.stMotionVal.textContent = state.motionFx ? '켜짐' : '꺼짐';
  }
  function openSettings() {
    if (el.settings) el.settings.classList.remove('is-hidden');
    syncSettings();
    if (window.AudioEngine) AudioEngine.click();
  }
  function closeSettings(silent) {
    if (el.settings) el.settings.classList.add('is-hidden');
    if (!silent && window.AudioEngine) AudioEngine.click();
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    if (el.start) el.start.addEventListener('click', beginRun);
    if (el.codexBtn) el.codexBtn.addEventListener('click', openCodex);
    if (el.recipeBtn) el.recipeBtn.addEventListener('click', () => {
      if (window.AudioEngine) AudioEngine.click();
      if (window.UI && UI.openRecipe) { UI.openRecipe(); if (el.recipe) el.recipe.classList.add('above'); }
    });
    if (el.settingsBtn) el.settingsBtn.addEventListener('click', openSettings);
    if (el.soundBtn) el.soundBtn.addEventListener('click', () => {
      if (window.AudioEngine) {
        AudioEngine.init();
        AudioEngine.setMuted(!AudioEngine.muted);
        if (!AudioEngine.muted) AudioEngine.click();
      }
      el.soundBtn.style.opacity = (window.AudioEngine && AudioEngine.muted) ? '.55' : '1';
      syncSettings();
    });
    if (el.cxClose) el.cxClose.addEventListener('click', () => closeCodex());
    if (el.stClose) el.stClose.addEventListener('click', () => closeSettings());

    document.querySelectorAll('.cx-tab').forEach(t => {
      t.addEventListener('click', () => {
        if (window.AudioEngine) AudioEngine.click();
        state.cxTab = t.dataset.cx;
        state.cxSel = null;
        document.querySelectorAll('.cx-tab').forEach(x => x.classList.toggle('on', x === t));
        renderCodexList(); renderCodexDetail();
      });
    });

    const rl = $('resultLobby');
    if (rl) rl.addEventListener('click', () => {
      if (window.AudioEngine) AudioEngine.click();
      if (window.Mythic) Mythic.restart();
      if (window.UI) UI.hideResult();
      toLobby({ force: true });
    });

    if (el.hudBack) el.hudBack.addEventListener('click', () => {
      if (window.AudioEngine) AudioEngine.click();
      toLobby({ force: true });
    });

    if (el.stSound) el.stSound.addEventListener('click', () => {
      if (window.AudioEngine) {
        AudioEngine.init();
        AudioEngine.setMuted(!AudioEngine.muted);
        if (!AudioEngine.muted) AudioEngine.click();
      }
      syncSettings();
    });
    if (el.stSpeed) el.stSpeed.addEventListener('click', () => {
      const cur = Mythic.state().speed;
      const next = cur === 1 ? 2 : cur === 2 ? 3 : 1;
      Mythic.setSpeed(next);
      if (window.UI) { const s = $('speedLabel'); if (s) s.textContent = next + 'x'; }
      if (window.AudioEngine) AudioEngine.click();
      syncSettings();
    });
    if (el.stMotion) el.stMotion.addEventListener('click', () => {
      state.motionFx = !state.motionFx;
      if (window.Mythic && Mythic.setMotionFx) Mythic.setMotionFx(state.motionFx);
      if (window.AudioEngine) AudioEngine.click();
      syncSettings();
    });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (el.codex && !el.codex.classList.contains('is-hidden')) { closeCodex(); return; }
        if (el.settings && !el.settings.classList.contains('is-hidden')) { closeSettings(); return; }
      }
      if (state.screen === 'lobby') {
        if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); beginRun(); }
      }
    });

    // 진행 기록 저장
    setInterval(() => {
      if (!window.Mythic) return;
      const st = Mythic.state();
      if (st.phase === 'playing' && st.wave > bestWave()) {
        try { localStorage.setItem('mythic_best_wave', String(st.wave)); } catch (err) {}
      }
    }, 4000);
  }

  function boot() {
    if (!window.Mythic) { setTimeout(boot, 60); return; }
    state.motionFx = true;
    state.loadingBg = pickLoadingBg();
    wire();
    bootLoading();
    if (window.UI) {
      // 결과 화면에서도 로비로 갈 수 있게
      const rb = $('resultBtn');
    }
    window.Screens = {
      state, toLobby, beginRun, openCodex, closeCodex, openSettings, closeSettings,
      screen: () => state.screen,
      progressShown: () => state.shown,
      progressLog: () => state.log.slice(),
      cxCount: () => (el.cxList ? el.cxList.children.length : 0),
      skillCount: () => (M() ? M().GOD_ORDER.reduce((s, f) => s + M().SKILLS[f].length, 0) : 0)
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
