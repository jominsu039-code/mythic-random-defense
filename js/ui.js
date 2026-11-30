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

    // audio unlock on any gesture
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
      window.addEventListener(ev, () => window.AudioEngine && window.AudioEngine.resume(), { once: true, passive: true }));

    // keyboard (desktop convenience)
    window.addEventListener('keydown', e => {
      if (!G()) return;
      if (e.repeat) return;
      if (e.code === 'Space' || e.key === 's' || e.key === 'S') { e.preventDefault(); G().summon(); }
      if (e.key === 'f' || e.key === 'F') { G().setSpeed(G().state().speed === 1 ? 2 : 1); el.speedLabel.textContent = G().state().speed + 'x'; }
      if (e.key === 'm' || e.key === 'M') el.soundBtn.click();
    });
  }

  window.UI = {
    update, showUnit, hideUnit, toast, banner, showResult, hideResult,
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
