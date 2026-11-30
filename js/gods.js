/* ============================================================
   신화 랜덤 디펜스 · 신(神) 도감 & 6단계 진화 데이터
   ============================================================ */
(function () {
  'use strict';

  // 단계별 능력치 배율 (1단계 인연 → 6단계 최종 진화)
  const STAGE_MUL = [0, 1, 1.75, 3.0, 5.2, 8.8, 15.0];

  const GODS = {
    zeus: {
      name: '제우스', atk: 'chain', color: '#7fd6ff',
      role: '느린 주기 · 연쇄 번개', desc: '번개가 최대 3기를 연쇄 타격',
      bonds: ['레아', '아말테이아', '메티스', '키클롭스', '브리아레오스', '헤라'],
      titles: ['뇌운의 인연', '뇌운의 인연', '천둥의 제우스', '벼락의 제우스', '천공왕 제우스', '올림포스의 왕']
    },
    poseidon: {
      name: '포세이돈', atk: 'thrust', color: '#4fe0c0',
      role: '보통 주기 · 파도 관통', desc: '일직선상 적을 파도로 관통',
      bonds: ['암피트리테', '트리톤', '폴리페모스', '메두사', '페가수스', '테세우스'],
      titles: ['바다의 인연', '바다의 인연', '삼지창의 포세이돈', '대양왕 포세이돈', '대해왕 포세이돈', '심연의 군주']
    },
    hades: {
      name: '하데스', atk: 'chain', color: '#b48cff',
      role: '느린 주기 · 명계 사슬', desc: '사슬이 적들을 묶고 영혼을 흡수',
      bonds: ['카론', '히프노스', '켈베로스', '타나토스', '페르세포네', '아이아코스'],
      titles: ['명계의 인연', '명계의 인연', '명계의 하데스', '사신왕 하데스', '명계왕 하데스', '저승의 지배자']
    },
    athena: {
      name: '아테나', atk: 'thrust', color: '#ffd98a',
      role: '보통 주기 · 방패 창격', desc: '전방 일직선을 황금 창으로 관통',
      bonds: ['오디세우스', '디오메데스', '페르세우스', '헤라클레스', '아라크네', '니케'],
      titles: ['지혜의 인연', '지혜의 인연', '전략의 아테나', '황금방패 아테나', '승리의 아테나', '아크로폴리스의 여신']
    },
    ares: {
      name: '아레스', atk: 'beam', color: '#ff8a6a',
      role: '느린 주기 · 단일 강타', desc: '사거리 안 가장 앞선 적을 내려찍음',
      bonds: ['데이모스', '포보스', '에리스', '에니오', '케르', '히폴리타'],
      titles: ['전쟁의 인연', '전쟁의 인연', '투사의 아레스', '붉은검 아레스', '전신 아레스', '전장의 폭군']
    },
    apollo: {
      name: '아폴론', atk: 'arrow', color: '#ffd166',
      role: '빠른 주기 · 태양 화살', desc: '가장 앞선 적을 태양 화살로 저격',
      bonds: ['아르테미스', '아스클레피오스', '오르페우스', '리라', '피톤', '델포이'],
      titles: ['태양의 인연', '태양의 인연', '궁수의 아폴론', '황금궁 아폴론', '태양신 아폴론', '빛의 군주']
    },
    artemis: {
      name: '아르테미스', atk: 'arrow', color: '#bfe9ff',
      role: '빠른 주기 · 연속 사격', desc: '사거리 안 적을 은빛 화살로 연사',
      bonds: ['칼리스토', '아탈란테', '니케', '엘라', '오리온', '아르카스'],
      titles: ['달빛의 인연', '달빛의 인연', '사냥꾼 아르테미스', '은월 아르테미스', '월광의 여신', '별밤의 사냥꾼']
    },
    hekate: {
      name: '헤카테', atk: 'chain', color: '#9be08a',
      role: '느린 주기 · 삼중 마법', desc: '세 갈래 마법이 적을 옥죄며 연쇄',
      bonds: ['스킬라', '키르케', '메데이아', '엠푸사', '라미아', '모르모'],
      titles: ['마녀의 인연', '마녀의 인연', '삼중의 헤카테', '결계의 헤카테', '십자로의 여신', '녹월의 마녀']
    },
    thor: {
      name: '토르', atk: 'chain', color: '#9fd8ff',
      role: '느린 주기 · 묠니르 연쇄', desc: '망치 충격이 번개로 연쇄 확산',
      bonds: ['시프', '모디', '마그니', '티알피', '로스크바', '야른삭사'],
      titles: ['천둥의 인연', '천둥의 인연', '천둥신 토르', '묠니르 토르', '뇌신 토르', '세계뱀과 맞서는 토르']
    },
    odin: {
      name: '오딘', atk: 'beam', color: '#ffe0a0',
      role: '느린 주기 · 궁니르 투창', desc: '궁니르가 적을 꿰뚫고 폭발',
      bonds: ['빌리', '베', '미미르', '발키리', '프리그', '헤르모드'],
      titles: ['룬의 인연', '룬의 인연', '아스가르드의 오딘', '수염의 오딘', '전지왕 오딘', '아스가르드의 주재자']
    },
    loki: {
      name: '로키', atk: 'thrust', color: '#8ef0a8',
      role: '보통 주기 · 분신 찌르기', desc: '분신과 함께 사슬로 꿰뚫음',
      bonds: ['시귄', '앙그르보다', '헬', '펜리르', '요르문간드', '슬레이프니르'],
      titles: ['속임수의 인연', '속임수의 인연', '교활한 로키', '분신의 로키', '사슬의 로키', '속박을 벗어난 로키']
    },
    freya: {
      name: '프레이야', atk: 'beam', color: '#ffd6a0',
      role: '보통 주기 · 발키리 강타', desc: '빛의 기병이 적을 덮침',
      bonds: ['프레이르', '니오르드', '헤임달', '브륀힐드', '게르다', '오딘'],
      titles: ['인연의 인연', '인연의 인연', '마녀 프레이야', '날개 프레이야', '전쟁의 프레이야', '인연을 밝히는 프레이야']
    },
    tyr: {
      name: '티르', atk: 'beam', color: '#ff9a8a',
      role: '느린 주기 · 맹세의 일격', desc: '붉은 룬이 적을 속박하고 강타',
      bonds: ['펜리르', '오딘', '발키리', '울르', '포르세티', '발리'],
      titles: ['맹세의 인연', '맹세의 인연', '결투의 티르', '룬검 티르', '전쟁신 티르', '용맹과 맹세의 티르']
    },
    heimdall: {
      name: '헤임달', atk: 'beam', color: '#cfe9ff',
      role: '빠른 주기 · 비프로스트', desc: '무지개 빛이 트랙을 가로질러 폭발',
      bonds: ['리가', '요르드', '엘리바가', '모드그니르', '나드', '흐노스'],
      titles: ['경계의 인연', '경계의 인연', '파수꾼 헤임달', '뿔피리 헤임달', '비프로스트 헤임달', '종말의 경보자']
    }
  };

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

  const ATK = {
    beam: { dmg: 42, rate: 1.45, range: 212 },
    thrust: { dmg: 21, rate: 0.95, range: 200 },
    arrow: { dmg: 13, rate: 0.45, range: 268 },
    chain: { dmg: 26, rate: 1.3, range: 238 }
  };

  const FAMILIES = Object.keys(GODS);
  const defCache = new Map();

  /* ------------------------------------------------------------
     공격 3프레임 (PREPARE → RELEASE → RECOVER)
     4~6단계 공격 시트만 존재하므로 그 단계 유닛에만 프레임을 붙인다.
     ------------------------------------------------------------ */
  const ATK_MIN = 4;
  function atkFrames(family, level) {
    if (level < ATK_MIN) return null;
    const lv = Math.min(6, level);
    return [1, 2, 3].map(i => 'atk_' + family + '_' + lv + '_' + i);
  }

  /* ------------------------------------------------------------
     1~6단계 재료 조합 레시피
     확정 수량(사용자 시안 v2.2):
       4단계 ← 3단계 3종 ×1        (1단계 기준 9장)
       5단계 ← 같은 신 4단계 ×2     (18장)
       6단계 ← 5단계 ×2 + 4단계 ×2 + 3단계 ×1 2종   (60장)
     그 아래는 같은 계보로 2단계 ← 1단계 ×2, 3단계 ← 2단계 ×1 + 1단계 ×1.
     ------------------------------------------------------------ */
  const RECIPE_RULES = {
    2: [{ level: 1, count: 2, note: '인연 2체' }],
    3: [{ level: 2, count: 1, note: '2단계' }, { level: 1, count: 1, note: '1단계' }],
    4: [{ level: 3, count: 3, note: '3단계 3종' }],
    5: [{ level: 4, count: 2, note: '4단계 2체' }],
    6: [{ level: 5, count: 2, note: '5단계 2체' }, { level: 4, count: 2, note: '4단계 2체' },
        { level: 3, count: 2, note: '3단계 2종' }]
  };

  // 1단계 카드 몇 장이 드는지 (큐브 비용 표시용)
  const CARD_COST = { 1: 1, 2: 2, 3: 3, 4: 9, 5: 18, 6: 60 };

  function stageName(family, level) {
    const g = GODS[family];
    if (!g) return '';
    // 유닛 카드와 같은 이름(진화 칭호)을 쓴다 — 1~2단계는 인연 칭호
    return g.titles[level - 1] || g.name;
  }

  function recipeOf(family, level) {
    const rule = RECIPE_RULES[level];
    if (!rule) return null;
    return {
      family, level,
      name: stageName(family, level),
      cards: CARD_COST[level],
      parts: rule.map(p => ({ level: p.level, count: p.count, note: p.note, name: stageName(family, p.level) }))
    };
  }

  function avail(k) {
    return !window.ART_AVAILABLE || window.ART_AVAILABLE.indexOf(k) >= 0;
  }

  function spriteKey(family, stage) {
    let want = stage <= 2 ? 'bond_' + family + '_' + stage : 'god_' + family + '_' + stage;
    if (avail(want)) return want;
    // fall back to the nearest existing stage of the same god
    for (let s = stage + 1; s <= 6; s++) {
      const k = 'god_' + family + '_' + s;
      if (avail(k)) return k;
    }
    for (let s = Math.min(stage, 6); s >= 3; s--) {
      const k = 'god_' + family + '_' + s;
      if (avail(k)) return k;
    }
    for (let s = 2; s >= 1; s--) {
      const k = 'bond_' + family + '_' + s;
      if (avail(k)) return k;
    }
    return want;
  }

  function buildDef(family, stage) {
    const k = family + '|' + stage;
    if (defCache.has(k)) return defCache.get(k);
    const g = GODS[family];
    const a = ATK[g.atk];
    const mult = STAGE_MUL[stage];
    const dmg = [0];
    const range = [0];
    const rate = [0];
    for (let s = 1; s <= 6; s++) {
      dmg.push(Math.round(a.dmg * STAGE_MUL[s]));
      range.push(a.range + (s - 1) * 12);
      rate.push(+(a.rate * (1 - (s - 1) * 0.03)).toFixed(2));
    }
    const def = {
      family, name: g.name, atk: g.atk, color: g.color,
      role: g.role, desc: g.desc,
      img: spriteKey(family, stage),
      file: 'assets/art/' + spriteKey(family, stage) + '.webp',
      dmg, range, rate,
      stageTitle: g.titles[stage - 1] || g.name
    };
    defCache.set(k, def);
    return def;
  }

  function bondName(family, stage) {
    const g = GODS[family];
    if (stage === 1) return g.bonds[0] || '인연';
    if (stage === 2) return g.bonds[1] || '인연';
    return g.name;
  }

  function spriteList() {
    const out = [];
    for (const f of FAMILIES) {
      for (let s = 1; s <= 6; s++) out.push(spriteKey(f, s));
    }
    for (const b of BOSSES) out.push('boss_' + b.key);
    return out;
  }

  window.GODS = GODS;
  window.BOSSES = BOSSES;
  window.FAMILIES = FAMILIES;
  window.STAGE_MUL = STAGE_MUL;
  window.buildDef = buildDef;
  window.bondName = bondName;
  window.spriteKey = spriteKey;
  window.spriteList = spriteList;
  window.atkFrames = atkFrames;
  window.recipeOf = recipeOf;
  window.stageName = stageName;
  window.RECIPE_RULES = RECIPE_RULES;
  window.CARD_COST = CARD_COST;
})();
