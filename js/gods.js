/* ============================================================
   신화 랜덤 디펜스 v3 · M70 정식 사양 데이터
   - 최고신 14명 × 4스킬 = 56 (4단계 1개 / 5단계 1~3 / 6단계 1~4)
   - 하위 재료 30명(1~2단계) 고유 능력
   - 3단계 인연 27명(전투 등록 21명 + 계획상 6명)
   - 인연 조합식 20개 (PDF 13쪽)
   - 최고신 4·5·6단계 정식 조합표 14신 (PDF 10쪽)
   기준: 신 랜덤디펜스 전체게임 인수인계서 M70 (2026-11-11)
   ============================================================ */
(function () {
  'use strict';

  const D = 60;                       // M70 개발 좌표 1D = 60px
  const PANTHEON = { greek: '그리스', norse: '북유럽' };

  const GOD_ORDER = ['zeus', 'poseidon', 'hades', 'athena', 'ares', 'apollo', 'artemis', 'hekate',
    'odin', 'thor', 'freya', 'loki', 'tyr', 'heimdall'];

  /* ------------------------------------------------------------
     최고신 14명 (PDF 5~8쪽 역할 / 10쪽 상위 조합 / 5~8쪽 스킬)
     ------------------------------------------------------------ */
  const GODS = {
    zeus: {
      name: '제우스', pantheon: 'greek', atk: 'chain', color: '#7fd6ff',
      role: '연쇄와 축전 중심 광역', desc: '번개가 적을 연쇄로 태우고 뇌전을 축적한다',
      titles: ['뇌운의 인연', '뇌운의 인연', '천둥의 제우스', '벼락의 제우스', '천공왕 제우스', '올림포스의 왕'],
      up4: ['pegasus', 'briareus', 'leto'], up6: ['persephone', 'asclepius']
    },
    poseidon: {
      name: '포세이돈', pantheon: 'greek', atk: 'thrust', color: '#4fe0c0',
      role: '직선 제어와 조건부 팀 약화', desc: '밀려오는 파도로 길을 지우고 바다의 압력으로 무너뜨린다',
      titles: ['바다의 인연', '바다의 인연', '삼지창의 포세이돈', '대양왕 포세이돈', '대해왕 포세이돈', '심연의 군주'],
      up4: ['pegasus', 'triton', 'orion'], up6: ['pegasus', 'triton']
    },
    hades: {
      name: '하데스', pantheon: 'greek', atk: 'chain', color: '#b48cff',
      role: '저체력 선별과 마무리', desc: '약해진 적을 골라 저승으로 끌어내린다',
      titles: ['명계의 인연', '명계의 인연', '명계의 하데스', '사신왕 하데스', '명계왕 하데스', '저승의 지배자'],
      up4: ['cerberus', 'persephone', 'asclepius'], up6: ['cerberus', 'persephone']
    },
    athena: {
      name: '아테나', pantheon: 'greek', atk: 'thrust', color: '#ffd98a',
      role: '스킬 강화와 작전 지원', desc: '아군의 스킬 회전을 앞당기고 약점을 짚는다',
      titles: ['지혜의 인연', '지혜의 인연', '전략의 아테나', '황금방패 아테나', '승리의 아테나', '아크로폴리스의 여신'],
      up4: ['pegasus', 'diomedes', 'asclepius'], up6: ['pegasus', 'diomedes']
    },
    ares: {
      name: '아레스', pantheon: 'greek', atk: 'beam', color: '#ff8a6a',
      role: '자기 기본공격 연타', desc: '멈추지 않는 연타로 전장을 밀어붙인다',
      titles: ['전쟁의 인연', '전쟁의 인연', '투사의 아레스', '붉은검 아레스', '전신 아레스', '전장의 폭군'],
      up4: ['hippolyte', 'penthesilea', 'diomedes'], up6: ['hippolyte', 'diomedes']
    },
    apollo: {
      name: '아폴론', pantheon: 'greek', atk: 'arrow', color: '#ffd166',
      role: '태양 피해와 대기시간 지원', desc: '태양을 쏘아 태우고 아군의 대기시간을 줄인다',
      titles: ['태양의 인연', '태양의 인연', '궁수의 아폴론', '황금궁 아폴론', '태양신 아폴론', '빛의 군주'],
      up4: ['asclepius', 'leto', 'cassandra'], up6: ['asclepius', 'orion']
    },
    artemis: {
      name: '아르테미스', pantheon: 'greek', atk: 'arrow', color: '#bfe9ff',
      role: '단일 보스 저격', desc: '가장 단단한 한 기를 달빛 화살로 꿰뚫는다',
      titles: ['달빛의 인연', '달빛의 인연', '사냥꾼 아르테미스', '은월 아르테미스', '월광의 여신', '별밤의 사냥꾼'],
      up4: ['orion', 'leto', 'asclepius'], up6: ['orion', 'leto']
    },
    hekate: {
      name: '헤카테', pantheon: 'greek', atk: 'chain', color: '#9be08a',
      role: '단일 연속 명중과 메아리', desc: '같은 적을 거듭 태우고 마지막 주문을 메아리친다',
      titles: ['마녀의 인연', '마녀의 인연', '삼중의 헤카테', '결계의 헤카테', '십자로의 여신', '녹월의 마녀'],
      up4: ['persephone', 'medea', 'galinthias'], up6: ['medea', 'galinthias']
    },
    odin: {
      name: '오딘', pantheon: 'norse', atk: 'beam', color: '#ffe0a0',
      role: '직선 관통과 통찰', desc: '궁니르가 줄지어 선 적을 꿰뚫는다',
      titles: ['룬의 인연', '룬의 인연', '아스가르드의 오딘', '수염의 오딘', '전지왕 오딘', '아스가르드의 주재자'],
      up4: ['fenrir', 'mimir', 'frigg'], up6: ['frigg', 'baldr']
    },
    thor: {
      name: '토르', pantheon: 'norse', atk: 'chain', color: '#9fd8ff',
      role: '범위 내 연쇄와 개별 다수 타격', desc: '묠니르가 범위 안의 적을 각각 때린다',
      titles: ['천둥의 인연', '천둥의 인연', '천둥신 토르', '묠니르 토르', '뇌신 토르', '세계뱀과 맞서는 토르'],
      up4: ['jormungandr', 'sif', 'magni'], up6: ['jormungandr', 'hymir']
    },
    freya: {
      name: '프레이야', pantheon: 'norse', atk: 'beam', color: '#ffd6a0',
      role: '다수 아군 지속 화력 지원', desc: '아군 전체의 화력을 끌어올린다',
      titles: ['인연의 인연', '인연의 인연', '마녀 프레이야', '날개 프레이야', '전쟁의 프레이야', '인연을 밝히는 프레이야'],
      up4: ['freyr', 'hnoss', 'ottar'], up6: ['hnoss', 'ottar']
    },
    loki: {
      name: '로키', pantheon: 'norse', atk: 'thrust', color: '#8ef0a8',
      role: '개별 부착 지속피해와 조건부 타격', desc: '불씨를 붙이고 표식이 있는 적을 파고든다',
      titles: ['속임수의 인연', '속임수의 인연', '교활한 로키', '분신의 로키', '사슬의 로키', '속박을 벗어난 로키'],
      up4: ['fenrir', 'jormungandr', 'frigg'], up6: ['fenrir', 'baldr']
    },
    tyr: {
      name: '티르', pantheon: 'norse', atk: 'beam', color: '#ff9a8a',
      role: '단일 결투와 연계', desc: '한 기와의 결투를 끝까지 간다',
      titles: ['맹세의 인연', '맹세의 인연', '결투의 티르', '룬검 티르', '전쟁신 티르', '용맹과 맹세의 티르'],
      up4: ['fenrir', 'hymir', 'freyr'], up6: ['fenrir', 'freyr'], hold: true
    },
    heimdall: {
      name: '헤임달', pantheon: 'norse', atk: 'beam', color: '#cfe9ff',
      role: '개별 다수 타격과 적 이동 제어', desc: '비프로스트로 길을 막고 경보를 울린다',
      titles: ['경계의 인연', '경계의 인연', '파수꾼 헤임달', '뿔피리 헤임달', '비프로스트 헤임달', '종말의 경보자'],
      up4: ['kon', 'baldr', 'gulltopp'], up6: ['baldr', 'gulltopp']
    }
  };

  /* ------------------------------------------------------------
     최고신 56스킬 (PDF 5~8쪽 · 4단계 1 / 5단계 1~3 / 6단계 1~4)
     shape 종류: single multi chain line cone circle multiTargets
                 buffAllies buffSelf charge rage echo returnHit cross
     ------------------------------------------------------------ */
  const SKILLS = {
    zeus: [
      { n: '연쇄 번개', t: 4, cd: 5.5, shape: 'chain', dmg: 1.6, targets: 4, chainRule: 'prev', chainR: 1.3, d: '이전 적과의 연결 거리 안에서 최대 4기 연쇄' },
      { n: '뇌전 축적', t: 5, cd: 0, shape: 'charge', stack: 3, amp: 1.7, extra: 2, d: '스킬 3회마다 다음 스킬 강화(+70% · 연쇄 +2)' },
      { n: '뇌전 낙인', t: 5, cd: 7, shape: 'single', dmg: 1.3, vuln: { amp: 0.25, d: 5 }, d: '표적을 낙인해 5초간 받는 피해 +25%' },
      { n: '올림포스 뇌우', t: 6, cd: 12, shape: 'circle', dmg: 1.3, ticks: 3, radius: 2.0, chain: { n: 3, dmg: 0.6 }, d: '표적 중심 2.0D 뇌우 3회 · 주변 3기 연쇄' }
    ],
    poseidon: [
      { n: '밀려오는 파도', t: 4, cd: 5, shape: 'line', dmg: 1.9, width: 1.4, slow: { p: 0.25, d: 1.5 }, d: '직선 파도 관통 · 1.5초 25% 둔화' },
      { n: '심해 소용돌이', t: 5, cd: 8, shape: 'circle', dmg: 1.5, radius: 1.3, slow: { p: 0.35, d: 2 }, d: '표적 중심 1.3D 소용돌이 · 2초 35% 둔화' },
      { n: '바다의 압력', t: 5, cd: 7, shape: 'line', dmg: 1.4, width: 1.2, vuln: { amp: 0.15, d: 4 }, d: '직선 압력 · 4초간 받는 피해 +15%' },
      { n: '대해일', t: 6, cd: 12, shape: 'line', dmg: 3.0, width: 1.8, slow: { p: 0.4, d: 2.5 }, endCircle: { radius: 1.4, dmg: 1.4 }, d: '거대 파도 관통 · 종점 1.4D 폭발' }
    ],
    hades: [
      { n: '저승의 손길', t: 4, cd: 5, shape: 'single', dmg: 2.2, bonus: { kind: 'lowhp', below: 0.4, add: 0.6 }, d: '단일 강타 · 체력 40% 이하 +60%' },
      { n: '명계 수확', t: 5, cd: 8, shape: 'single', dmg: 2.8, exec: 0.15, d: '단일 참격 · 체력 15% 이하는 처형' },
      { n: '죽음의 징표', t: 5, cd: 7, shape: 'single', dmg: 1.0, vuln: { amp: 0.3, d: 4 }, deathBurst: { radius: 1.2, dmg: 1.2 }, d: '표식 4초 받는 피해 +30% · 사망 시 1.2D 폭발' },
      { n: '저승문 개방', t: 6, cd: 12, shape: 'circle', dmg: 2.0, radius: 2.4, exec: 0.25, d: '2.4D 저승문 · 체력 25% 이하 처형' }
    ],
    athena: [
      { n: '지혜의 창', t: 4, cd: 4.5, shape: 'line', dmg: 1.6, width: 1.0, targets: 2, d: '직선 창격 · 최대 2기 관통' },
      { n: '전술 교범', t: 5, cd: 9, shape: 'buffAllies', radius: 3.0, buff: { cd: 0.25 }, dur: 6, d: '3D 안 아군 스킬 대기시간 -25% (6초)' },
      { n: '약점 분석', t: 5, cd: 8, shape: 'circle', dmg: 0.8, radius: 1.6, vuln: { amp: 0.18, d: 5 }, d: '1.6D 약점 노출 · 5초 받는 피해 +18%' },
      { n: '승리의 작전', t: 6, cd: 14, shape: 'buffAllies', radius: 99, buff: { atk: 0.18, skill: 0.2 }, dur: 8, d: '전 아군 공격력 +18% · 스킬 피해 +20% (8초)' }
    ],
    ares: [
      { n: '전쟁의 일격', t: 4, cd: 5, shape: 'multi', hits: 3, dmg: 0.85, d: '같은 적 3연타 85%' },
      { n: '전장의 함성', t: 5, cd: 9, shape: 'buffAllies', radius: 3.5, buff: { aspd: 0.12, atk: 0.12 }, dur: 6, self: true, d: '3.5D 아군 공속·공격력 +12% (6초)' },
      { n: '끝없는 투쟁', t: 5, cd: 0, shape: 'rage', perHit: 0.01, max: 0.15, d: '기본공격마다 자기 공격력 +1% · 최대 15%' },
      { n: '전쟁의 화신', t: 6, cd: 12, shape: 'multi', hits: 8, dmg: 0.7, maxStacks: true, d: '같은 적 8연타 70% · 투쟁 중첩 최대' }
    ],
    apollo: [
      { n: '태양의 화살', t: 4, cd: 4.5, shape: 'single', dmg: 2.4, dot: { n: 3, dmg: 0.25 }, d: '단일 태양 화살 · 3회 연소' },
      { n: '황금의 리라', t: 5, cd: 9, shape: 'buffAllies', radius: 99, buff: { cd: 0.3 }, dur: 5, d: '전 아군 스킬 대기시간 -30% (5초)' },
      { n: '태양의 잔불', t: 5, cd: 6, shape: 'single', dmg: 1.2, dot: { n: 3, dmg: 0.4 }, d: '불씨 부착 · 3회 연소 40%' },
      { n: '새벽의 찬가', t: 6, cd: 14, shape: 'buffAllies', radius: 99, buff: { cd: 0.5, skill: 0.25 }, dur: 8, d: '전 아군 대기시간 -50% · 스킬 피해 +25% (8초)' }
    ],
    artemis: [
      { n: '달빛 저격', t: 4, cd: 4, shape: 'single', dmg: 2.6, range: 4.0, d: '사거리 4D 단일 저격' },
      { n: '사냥의 표식', t: 5, cd: 8, shape: 'single', dmg: 1.0, vuln: { amp: 0.25, d: 6 }, d: '표식 6초 · 받는 피해 +25%' },
      { n: '약점 저격', t: 5, cd: 6, shape: 'single', dmg: 2.2, bonus: { kind: 'marked', add: 1.2 }, d: '단일 저격 · 표식 대상 +120%' },
      { n: '월식의 화살', t: 6, cd: 11, shape: 'multiTargets', hits: 3, dmg: 1.8, pick: 'highest', d: '최대 체력 높은 적 3기 각각 저격' }
    ],
    hekate: [
      { n: '삼중 화염', t: 4, cd: 5, shape: 'multi', hits: 3, dmg: 0.9, d: '같은 적 3연속 화염' },
      { n: '교차로의 불꽃', t: 5, cd: 7, shape: 'cross', dmg: 1.4, side: 0.9, d: '주 대상 + 양옆 1기씩 화염' },
      { n: '쇠약의 저주', t: 5, cd: 8, shape: 'circle', dmg: 0.9, radius: 2.0, vuln: { amp: 0.2, d: 4 }, slow: { p: 0.2, d: 4 }, d: '2.0D 저주 · 받는 피해 +20% · 둔화 20%' },
      { n: '환영의 의식', t: 6, cd: 10, shape: 'echo', mult: 0.6, delay: 0.6, d: '직전 스킬을 0.6초 뒤 60%로 메아리' }
    ],
    odin: [
      { n: '궁니르 관통', t: 4, cd: 5, shape: 'line', dmg: 1.9, width: 1.2, all: true, bonus: { kind: 'perPierce', add: 0.1 }, d: '직선 전체 관통 · 관통 1기마다 +10%' },
      { n: '까마귀의 통찰', t: 5, cd: 9, shape: 'buffAllies', radius: 99, buff: { crit: 0.2 }, dur: 6, d: '전 아군 치명타 +20% (6초)' },
      { n: '룬의 각인', t: 5, cd: 7, shape: 'single', dmg: 1.2, vuln: { amp: 0.22, d: 5 }, d: '룬 각인 · 5초 받는 피해 +22%' },
      { n: '전장의 선고', t: 6, cd: 12, shape: 'line', dmg: 2.6, width: 2.0, all: true, exec: 0.2, d: '2.0D 직선 선고 · 체력 20% 이하 처형' }
    ],
    thor: [
      { n: '묠니르 연쇄', t: 4, cd: 5, shape: 'chain', dmg: 1.3, targets: 5, chainRule: 'radius', chainR: 2.4, d: '주 대상 R 안 최대 5기 각각 타격' },
      { n: '반환 타격', t: 5, cd: 6, shape: 'returnHit', dmg: 1.0, delay: 0.5, d: '묠니르 귀환 · 0.5초 뒤 같은 대상 재타격' },
      { n: '대지 강타', t: 5, cd: 8, shape: 'cone', dmg: 2.0, deg: 90, targets: 4, slow: { p: 0.3, d: 1.5 }, d: '90도 부채꼴 4기 · 1.5초 30% 둔화' },
      { n: '뇌신 강림', t: 6, cd: 12, shape: 'multiTargets', hits: 6, dmg: 1.8, radius: 2.5, random: true, stun: 0.6, d: '2.5D 안 6기 개별 낙뢰 · 0.6초 경직' }
    ],
    freya: [
      { n: '세이드의 빛', t: 4, cd: 6, shape: 'buffAllies', radius: 3.0, buff: { atk: 0.14 }, dur: 5, d: '3D 아군 공격력 +14% (5초)' },
      { n: '브리싱가멘의 축복', t: 5, cd: 9, shape: 'buffAllies', radius: 3.0, buff: { aspd: 0.2 }, dur: 6, d: '3D 아군 공격속도 +20% (6초)' },
      { n: '매의 춤', t: 5, cd: 6, shape: 'multi', hits: 3, dmg: 0.9, buff: { range: 0.1 }, dur: 5, d: '3연타 · 아군 사거리 +10% (5초)' },
      { n: '폴크방의 결집', t: 6, cd: 15, shape: 'buffAllies', radius: 99, buff: { atk: 0.2, aspd: 0.2 }, dur: 8, d: '전 아군 공격력·공속 +20% (8초)' }
    ],
    loki: [
      { n: '기만의 불씨', t: 4, cd: 5, shape: 'single', dmg: 0.9, dot: { n: 3, dmg: 0.6 }, d: '불씨 부착 · 3회 연소 60%' },
      { n: '잔상의 기습', t: 5, cd: 6, shape: 'single', dmg: 1.6, bonus: { kind: 'markedOrDot', add: 0.8 }, d: '표식·연소 대상 +80%' },
      { n: '교활한 덫', t: 5, cd: 9, shape: 'circle', dmg: 1.0, radius: 1.4, slow: { p: 0.45, d: 3 }, d: '1.4D 덫 · 3초 45% 둔화' },
      { n: '천의 얼굴', t: 6, cd: 11, shape: 'multiTargets', hits: 4, dmg: 1.3, radius: 2.6, d: '2.6D 안 4기 각각 타격' }
    ],
    tyr: [
      { n: '결투의 검', t: 4, cd: 5, shape: 'single', dmg: 2.6, duel: true, d: '단일 결투 · 대상에게 주는 피해 +25%' },
      { n: '승리의 서약', t: 5, cd: 8, shape: 'buffSelf', buff: { atk: 0.25 }, dur: 6, d: '자기 공격력 +25% (6초)' },
      { n: '파고드는 검', t: 5, cd: 6, shape: 'multi', hits: 3, dmg: [0.8, 1.0, 1.2], d: '같은 적 3연타 80/100/120%' },
      { n: '펜리르의 족쇄', t: 6, cd: 12, shape: 'single', dmg: 3.4, slow: { p: 0.55, d: 3 }, stun: 0.8, d: '족쇄 3.4배 · 0.8초 경직 · 3초 55% 둔화' }
    ],
    heimdall: [
      { n: '파수꾼의 파동', t: 4, cd: 4.5, shape: 'cone', dmg: 1.6, deg: 80, targets: 4, d: '80도 부채꼴 최대 4기' },
      { n: '아홉 세계의 시야', t: 5, cd: 9, shape: 'buffAllies', radius: 99, buff: { range: 0.12 }, dur: 6, d: '전 아군 사거리 +12% (6초)' },
      { n: '비프로스트 봉쇄', t: 5, cd: 8, shape: 'line', dmg: 1.4, width: 1.2, slow: { p: 0.45, d: 3 }, d: '직선 봉쇄 · 3초 45% 둔화' },
      { n: '걀라르호른의 경보', t: 6, cd: 14, shape: 'circle', dmg: 2.0, radius: 3.0, stun: 1.2, d: '3.0D 경보 · 1.2초 경직' }
    ]
  };

  /* ------------------------------------------------------------
     하위 재료 30명 (PDF 14~15쪽 고유 능력)
     ------------------------------------------------------------ */
  const MATERIALS = [
    { id: 'odr', name: '오드', t: 1, fam: 'freya', ab: { k: 'prepNext', t: 2, v: 0.10 }, a: '되찾은 리듬 · 성공 기본공격 없이 2초 후 첫 단일 성공 피해 +10%, 배치 직후 미준비·타격 후 다시 2초' },
    { id: 'njord', name: '뇨르드', t: 2, fam: 'freya', ab: { k: 'everyNthSplash', n: 4, v: 1.0, extra: 0.55, r: 0.35 }, a: '네 번째 파문 · 4회째 성공 기본공격 주 100%, 반경 0.35D 추가 1기 55%' },
    { id: 'honir', name: '회니르', t: 1, fam: 'odin', ab: { k: 'noSlow', v: 0.05 }, a: '느리지 않은 적 · 유효 둔화 없는 적에게 단일 기본공격 +5%' },
    { id: 'kirke', name: '키르케', t: 2, fam: 'hekate', ab: { k: 'prepSlow', t: 6, p: 0.15, d: 2 }, a: '변이의 잔향 · 6초 준비 후 다음 단일 적중 뒤 2초 15% 둔화' },
    { id: 'hera', name: '헤라', t: 1, fam: 'zeus', ab: { k: 'crowd', n: 3, v: 0.08 }, a: '엄정한 눈길 · B 안 생존 적 3기 이상이면 선두 한 기 기본공격 +8%' },
    { id: 'heracles', name: '헤라클레스', t: 2, fam: 'athena', ab: { k: 'prepNext', t: 7, v: 0.9, bossV: 1.2 }, a: '사자의 강타 · 7초 준비 후 다음 성공 단일 기본공격 190%, 보스·네임드 220%' },
    { id: 'charon', name: '카론', t: 1, fam: 'hades', ab: { k: 'lowhp', below: 0.2, v: 0.12 }, a: '마지막 노 · 타격 직전 체력 20% 이하 적에게 단일 기본공격 +12%' },
    { id: 'demeter', name: '데메테르', t: 1, fam: 'hades', ab: { k: 'everyNth', n: 5, v: 0.2 }, a: '수확의 박자 · 5번째 성공 단일 기본공격 +20%, 표적 변경에도 횟수 유지' },
    { id: 'hermes', name: '헤르메스', t: 1, fam: 'hades', ab: { k: 'flatAspd', v: 0.04 }, a: '가벼운 손 · 자기 기본공격 속도 +4%' },
    { id: 'coronis', name: '코로니스', t: 2, fam: 'apollo', ab: { k: 'streakAspd', n: 3, v: 0.12, dur: 3 }, a: '집중의 손길 · 같은 적 3타 뒤 3초 자기 공속 +12%' },
    { id: 'hippolytos', name: '히폴리토스', t: 1, fam: 'apollo', ab: { k: 'far', d: 1.5, v: 0.08 }, a: '먼 사냥 · 1.5D 이상 떨어진 적에게 단일 기본공격 +8%' },
    { id: 'perseus', name: '페르세우스', t: 2, fam: 'apollo', ab: { k: 'everyNthSlow', n: 4, v: 0.6, slowV: 0.8 }, a: '반사 검격 · 4회째 단일 160%, 타격 전 둔화 적은 180%' },
    { id: 'medusa', name: '메두사', t: 1, fam: 'artemis', ab: { k: 'prepSlowNext', t: 7, p: 0.12, d: 0.6 }, a: '느린 시선 · 7초 후 다음 기본공격에 0.6초 12% 둔화' },
    { id: 'cyclops', name: '키클롭스 장인', t: 1, fam: 'zeus', ab: { k: 'flatAtk', v: 0.04 }, a: '다듬은 무기 · 자기 기본공격 +4%' },
    { id: 'rhea', name: '레아', t: 1, fam: 'zeus', ab: { k: 'firstHit', v: 0.12 }, a: '묵직한 첫손 · 적별 최초 성공 기본공격 +12%' },
    { id: 'amphitrite', name: '암피트리테', t: 1, fam: 'poseidon', ab: { k: 'slowTarget', v: 0.08 }, a: '물결 추격 · 유효 둔화 적에게 단일 +8%' },
    { id: 'iason', name: '이아손', t: 1, fam: 'poseidon', ab: { k: 'streak', n: 2, v: 0.12 }, a: '꾸준한 검 · 같은 적 연속 2번째 단일 +12%, 이후 초기화' },
    { id: 'theseus', name: '테세우스', t: 2, fam: 'athena', ab: { k: 'everyNthLine', n: 3, v: 1.0, extra: 0.45 }, a: '미궁의 검선 · 3회째 주 대상 100%, 직선 추가 1기 45%' },
    { id: 'polyphemos', name: '폴리페모스', t: 1, fam: 'poseidon', ab: { k: 'near', d: 1.0, v: 0.10 }, a: '근거리 강타 · 타격 시 1D 이내 단일 +10%' },
    { id: 'angrboda', name: '앙그르보다', t: 1, fam: 'loki', ab: { k: 'highhp', above: 0.5, v: 0.06 }, a: '재앙의 전조 · 타격 전 체력 50% 초과 단일 +6%' },
    { id: 'dvergr', name: '드베르그 결박장인', t: 1, fam: 'loki', ab: { k: 'prepSlow', t: 6, p: 0.06, d: 1.2 }, a: '느슨한 결박 · 6초 후 다음 타격에 1.2초 둔화 6%' },
    { id: 'hekabe', name: '헤카베', t: 1, fam: 'artemis', ab: { k: 'prepSlow', t: 8, p: 0.06, d: 1.5 }, a: '길목의 경고 · 8초 후 다음 타격에 1.5초 둔화 6%' },
    { id: 'tydeus', name: '티데우스', t: 1, fam: 'ares', ab: { k: 'everyNth', n: 3, v: 0.15 }, a: '돌격의 힘 · 3번째 성공 기본공격 +15%' },
    { id: 'odysseus', name: '오디세우스', t: 1, fam: 'athena', ab: { k: 'streak', n: 2, v: 0.05 }, a: '다시 읽는 약점 · 같은 적 연속 2타부터 +5%' },
    { id: 'thialfi', name: '티알피', t: 1, fam: 'thor', ab: { k: 'streakAspd', n: 3, v: 0.06, dur: 2 }, a: '잔걸음 연사 · 같은 적 3타 뒤 2초 자기 공속 +6%' },
    { id: 'jarnsaxa', name: '야른삭사', t: 1, fam: 'thor', ab: { k: 'highhp', above: 0.8, v: 0.08 }, a: '거인을 겨눈 창 · 타격 전 체력 80% 이상 단일 +8%' },
    { id: 'ivaldi', name: '이발디의 아들들', t: 1, fam: 'tyr', ab: { k: 'prepNext', t: 6, v: 0.24 }, a: '연마된 날 · 6초 준비 후 다음 단일 기본공격 +24%' },
    { id: 'ullr', name: '울르', t: 1, fam: 'odin', ab: { k: 'flatRange', v: 0.05 }, a: '팽팽한 시위 · 자기 기본공격 사거리 +5%, 고정 R/S 불변' },
    { id: 'phobos', name: '포보스', t: 1, fam: 'ares', ab: { k: 'prepSlow', t: 6, p: 0.08, d: 1.0 }, a: '공포의 기척 · 6초 준비 후 다음 단일 기본공격 뒤 1초 8% 둔화' },
    { id: 'deimos', name: '데이모스', t: 1, fam: 'ares', ab: { k: 'lowhp', below: 0.35, v: 0.08 }, a: '흔들린 발걸음 · 타격 직전 체력 35% 이하 적에게 단일 기본공격 +8%' }
  ];

  /* ------------------------------------------------------------
     3단계 인연 (PDF 11~12쪽 전투 21명 + 상위계획 전용 6명)
     r = R(D) · rate = 공격 주기(초)
     ------------------------------------------------------------ */
  const RELATIONS = [
    { id: 'hnoss', name: '흐노스', fam: 'freya', r: 2.25, rate: 0.95, ab: { k: 'splash1', v: 0.6, r: 0.4 }, a: '보석의 파열 · 주 대상 100%, 그 위치 반경 0.4D 안 추가 적 1기 60%' },
    { id: 'freyr', name: '프레이르', fam: 'freya', r: 2, rate: 0.9, ab: { k: 'stackAspd', per: 0.03, max: 5 }, a: '성장하는 리듬 · 성공마다 자기 공속 +3% 최대 5중첩 15%' },
    { id: 'mimir', name: '미미르', fam: 'odin', r: 2.75, rate: 1.0, ab: { k: 'markSelf', v: 0.28, every: 4 }, a: '자기 약점 기록 · 4초 자기 표식 다음 기본공격 +28%' },
    { id: 'medea', name: '메데이아', fam: 'hekate', r: 2.75, rate: 1.0, ab: { k: 'dot', first: 0.55, dmg: 0.25, n: 3 }, a: '부착된 독 · 최초 단일 55%, 1·2·3초 각 25%' },
    { id: 'leto', name: '레토', fam: 'apollo', r: 2.5, rate: 0.95, ab: { k: 'firstEnemy', v: 1.35 }, a: '첫 조준 · 적별 최초 성공 단일 135%, 이후 100%' },
    { id: 'galinthias', name: '갈린티아스', fam: 'artemis', r: 1.75, rate: 0.85, ab: { k: 'slowOnHit', p: 0.18, d: 1.2 }, a: '길목의 저지 · 단일 100%, 적중한 적 1기 1.2초 18% 둔화' },
    { id: 'hippolyte', name: '히폴리테', fam: 'ares', r: 2.5, rate: 0.9, ab: { k: 'everyNth', n: 3, v: 0.6 }, a: '여왕의 세 번째 검 · 3회째 160%' },
    { id: 'cerberus', name: '케르베로스', fam: 'hades', r: 1.5, rate: 1.1, ab: { k: 'cone3', deg: 70, v: [0.8, 0.45, 0.45], slow: { p: 0.2, d: 0.9 } }, a: '세 머리의 경계 · 70도 부채꼴 최대 3기, 주 80%/추가 45%, 0.9초 20% 둔화' },
    { id: 'persephone', name: '페르세포네', fam: 'hades', r: 2.25, rate: 0.95, ab: { k: 'lowhp', below: 0.35, v: 0.25, preferLow: true }, a: '명계의 선택 · 체력 비율 낮은 적 우선, 35% 이하 +25%' },
    { id: 'penthesilea', name: '펜테실레이아', fam: 'ares', r: 2, rate: 0.95, ab: { k: 'lineAdd', w: 0.5, extra: 1, v: 0.7 }, a: '아마존의 돌진 · 전방 폭 0.5D, 주 100%, 추가 1기 70%' },
    { id: 'sif', name: '시프', fam: 'thor', r: 2.25, rate: 1.0, ab: { k: 'support', every: 8, dur: 4, stat: 'atk', v: 0.10, base: 0.85 }, a: '황금빛 무기 · 단일 85%, 8초 준비 후 아군 1기 공격력 4초 +10%' },
    { id: 'asclepius', name: '아스클레피오스', fam: 'apollo', r: 2.25, rate: 1.0, ab: { k: 'support', every: 8, dur: 4, stat: 'aspd', v: 0.10, base: 0.85 }, a: '회복된 박자 · 단일 85%, 8초 준비 후 아군 1기 공속 4초 +10%' },
    { id: 'pegasus', name: '페가수스', fam: 'poseidon', r: 2.5, rate: 1.05, ab: { k: 'support', every: 8, dur: 4, stat: 'range', v: 0.10, base: 0.85 }, a: '높은 시야 · 단일 85%, 8초 준비 후 아군 1기 사거리 4초 +10%' },
    { id: 'briareus', name: '브리아레오스', fam: 'zeus', r: 1.5, rate: 1.2, ab: { k: 'multi3', v: 0.4 }, a: '세 팔의 연타 · 같은 적 0/0.15/0.30초 각 40%' },
    { id: 'triton', name: '트리톤', fam: 'poseidon', r: 2.5, rate: 1.0, ab: { k: 'circleAdd', r: 0.5, extra: 2, v: 0.45, base: 0.7 }, a: '둔화의 파문 · 반경 0.5D, 주 70%, 추가 2기 각 45%, 1.2초 15% 둔화' },
    { id: 'orion', name: '오리온', fam: 'artemis', r: 3, rate: 1.05, ab: { k: 'lineAdd', w: 0.35, extra: 2, v: 0.55 }, a: '세 줄기의 관통 · 전방 폭 0.35D, 주 100%, 추가 2기 각 55%' },
    { id: 'fenrir', name: '펜리르', fam: 'loki', r: 2, rate: 1.0, ab: { k: 'highhp', above: 0.6, v: 0.25, preferHighest: true }, a: '큰 사냥감 · 최대체력 높은 적 우선, 체력 60% 이상 +25%' },
    { id: 'cassandra', name: '카산드라', fam: 'apollo', r: 3, rate: 1.0, ab: { k: 'markSelf', v: 0.12, every: 4 }, a: '자기 예언 · 4초 자기 표식, 후속 기본공격 +12%' },
    { id: 'diomedes', name: '디오메데스', fam: 'athena', r: 2, rate: 0.95, ab: { k: 'isolated', v: 0.22 }, a: '정면 승부 · 고립 적 단일 +22%' },
    { id: 'magni', name: '마그니', fam: 'thor', r: 1.5, rate: 0.95, ab: { k: 'boss', v: 0.24 }, a: '거인의 힘 · 보스/네임드 단일 +24%' },
    { id: 'baldr', name: '발드르', fam: 'odin', r: 2.25, rate: 2.4, ab: { k: 'heavy', v: 1.8, noPath: true }, a: '빛의 강타 · 단일 180%, 2.4초 · M70 생산 경로 없음' },
    { id: 'ottar', name: '오타르', fam: 'freya', r: 2, rate: 1.0, ab: { k: 'none', v: 1 }, a: '상위 계획 전용 · M70 전투 등록 없음' },
    { id: 'gulltopp', name: '굴토프', fam: 'heimdall', r: 2.5, rate: 1.0, ab: { k: 'none', v: 1 }, a: '상위 계획 전용 · M70 전투 등록 없음' },
    { id: 'hymir', name: '히미르', fam: 'tyr', r: 2, rate: 1.0, ab: { k: 'none', v: 1 }, a: '상위 계획 전용 · M70 전투 등록 없음' },
    { id: 'jormungandr', name: '요르문간드', fam: 'loki', r: 2.5, rate: 1.0, ab: { k: 'none', v: 1 }, a: '상위 계획 전용 · M70 전투 등록 없음' },
    { id: 'frigg', name: '프리그', fam: 'odin', r: 2.5, rate: 1.0, ab: { k: 'none', v: 1 }, a: '상위 계획 전용 · M70 전투 등록 없음' },
    { id: 'kon', name: '콘', fam: 'heimdall', r: 2, rate: 1.0, ab: { k: 'none', v: 1 }, a: '상위 계획 전용 · M70 전투 등록 없음' }
  ];

  /* ------------------------------------------------------------
     인연 조합식 20개 (PDF 13쪽)
     ------------------------------------------------------------ */
  const BOND_RECIPES = [
    { out: 'diomedes', parts: [['tydeus', 1], ['odysseus', 2]] },
    { out: 'magni', parts: [['thialfi', 2], ['jarnsaxa', 1]] },
    { out: 'cassandra', parts: [['hekabe', 2], ['odysseus', 1]] },
    { out: 'fenrir', parts: [['angrboda', 1], ['dvergr', 2]] },
    { out: 'orion', parts: [['theseus', 1], ['polyphemos', 1]] },
    { out: 'triton', parts: [['amphitrite', 1], ['iason', 1], ['polyphemos', 1]] },
    { out: 'briareus', parts: [['cyclops', 1], ['rhea', 2]] },
    { out: 'pegasus', parts: [['perseus', 1], ['medusa', 1]] },
    { out: 'asclepius', parts: [['coronis', 1], ['hippolytos', 1]] },
    { out: 'sif', parts: [['ivaldi', 2], ['ullr', 1]] },
    { out: 'penthesilea', parts: [['phobos', 1], ['deimos', 2]] },
    { out: 'persephone', parts: [['theseus', 1], ['demeter', 1], ['hermes', 1]] },
    { out: 'cerberus', parts: [['heracles', 1], ['charon', 1]] },
    { out: 'hippolyte', parts: [['heracles', 1], ['theseus', 1]] },
    { out: 'galinthias', parts: [['heracles', 1], ['hera', 1]] },
    { out: 'leto', parts: [['rhea', 1], ['amphitrite', 1], ['hera', 1]] },
    { out: 'medea', parts: [['kirke', 1], ['iason', 1]] },
    { out: 'mimir', parts: [['njord', 1], ['honir', 1]] },
    { out: 'freyr', parts: [['njord', 1], ['ivaldi', 1]] },
    { out: 'hnoss', parts: [['njord', 1], ['odr', 1]] }
  ];

  /* ------------------------------------------------------------
     노드 정의
     ------------------------------------------------------------ */
  const NODES = {};

  const famCount = {};
  MATERIALS.forEach(m => {
    const i = (famCount[m.fam] = (famCount[m.fam] || 0) + 1);
    NODES[m.id] = {
      id: m.id, name: m.name, tier: m.t, kind: 'material', family: m.fam,
      sprite: 'bond_' + m.fam + '_' + (i <= 2 ? i : ((i % 2) + 1)),
      dmg: m.t === 1 ? 9 : 16,
      rate: m.t === 1 ? 0.95 : 0.88,
      range: (m.t === 1 ? 3.5 : 3.75) * D,
      ability: m.ab, abilityText: m.a, title: m.name + ' · ' + m.t + '단계'
    };
  });

  RELATIONS.forEach(r => {
    NODES[r.id] = {
      id: r.id, name: r.name, tier: 3, kind: 'relation', family: r.fam,
      sprite: 'god_' + r.fam + '_3',
      dmg: 24, rate: r.rate, range: 170 + r.r * 30,
      ability: r.ab, abilityText: r.a, title: r.name + ' · 3단계 인연',
      noPath: !!r.ab.noPath, combat: r.ab.k !== 'none'
    };
  });

  const STAGE_MUL = [0, 1, 1.75, 3.0, 5.2, 8.8, 15.0];
  const ATK = {
    beam: { dmg: 42, rate: 1.45, range: 212 },
    thrust: { dmg: 21, rate: 0.95, range: 200 },
    arrow: { dmg: 13, rate: 0.45, range: 268 },
    chain: { dmg: 26, rate: 1.3, range: 238 }
  };

  GOD_ORDER.forEach(f => {
    const g = GODS[f];
    for (let s = 4; s <= 6; s++) {
      const a = ATK[g.atk];
      NODES['god:' + f + ':' + s] = {
        id: 'god:' + f + ':' + s, name: g.name, tier: s, kind: 'god', family: f, god: f,
        sprite: 'god_' + f + '_' + s,
        dmg: Math.round(a.dmg * STAGE_MUL[s]),
        rate: +(a.rate * (1 - (s - 1) * 0.03)).toFixed(3),
        range: a.range + (s - 4) * 26,
        ability: { k: 'none', v: 1 }, abilityText: g.desc,
        title: g.titles[s - 1], role: g.role, color: g.color, atk: g.atk
      };
    }
  });

  /* ------------------------------------------------------------
     조합 관계 (target -> recipe)
     ------------------------------------------------------------ */
  const RECIPES = {};
  BOND_RECIPES.forEach(r => { RECIPES[r.out] = { out: r.out, parts: r.parts, kind: 'bond' }; });

  // 최고신 4/5/6단계 정식 조합 (PDF 10쪽)
  GOD_ORDER.forEach(f => {
    const g = GODS[f];
    RECIPES['god:' + f + ':4'] = { out: 'god:' + f + ':4', kind: 'god', parts: g.up4.map(id => [id, 1]) };
    RECIPES['god:' + f + ':5'] = { out: 'god:' + f + ':5', kind: 'god', parts: [['god:' + f + ':4', 2]] };
    RECIPES['god:' + f + ':6'] = {
      out: 'god:' + f + ':6', kind: 'god',
      parts: [['god:' + f + ':5', 2], ['god:' + f + ':4', 2]].concat(g.up6.map(id => [id, 1]))
    };
  });

  /* ------------------------------------------------------------
     헬퍼
     ------------------------------------------------------------ */
  const ART = () => window.ART_AVAILABLE;
  function avail(k) {
    const a = ART();
    if (!a) return true;
    return a.indexOf(k) >= 0;
  }

  function spriteFor(node) {
    let k = node.sprite;
    if (avail(k)) return k;
    // 3단계 인연: 같은 계열 3단계 아트가 없으면 4단계로 대체
    if (node.kind === 'relation') {
      for (let s = 4; s <= 6; s++) {
        const t = 'god_' + node.family + '_' + s;
        if (avail(t)) return t;
      }
    }
    if (node.kind === 'material') {
      const alt = 'bond_' + node.family + '_' + (node.sprite.endsWith('_1') ? '2' : '1');
      if (avail(alt)) return alt;
      for (let s = 1; s <= 2; s++) {
        for (const f of GOD_ORDER) {
          const t = 'bond_' + f + '_' + s;
          if (avail(t)) return t;
        }
      }
    }
    for (let s = node.tier; s <= 6; s++) {
      const t = 'god_' + node.family + '_' + s;
      if (avail(t)) return t;
    }
    return k;
  }

  function nodeDef(id) {
    const n = NODES[id];
    if (!n) return null;
    const sp = spriteFor(n);
    const def = {
      id, name: n.name, tier: n.tier, kind: n.kind, family: n.family,
      god: n.god || null, dmg: n.dmg, rate: n.rate, range: n.range,
      title: n.title, abilityText: n.abilityText, ability: n.ability,
      role: n.role || (n.kind === 'material' ? (n.tier === 1 ? '하위 재료 · 1단계' : '하위 재료 · 2단계') : '3단계 인연'),
      img: sp, file: 'assets/art/' + sp + '.webp',
      color: n.color || null, atk: n.atk || null, combat: n.combat !== false
    };
    return def;
  }

  function recipeFor(id) {
    const r = RECIPES[id];
    if (!r) return null;
    return {
      out: id, kind: r.kind,
      parts: r.parts.map(([pid, cnt]) => {
        const nd = nodeDef(pid);
        return { id: pid, count: cnt, name: nd ? nd.name : pid, tier: nd ? nd.tier : 0 };
      })
    };
  }

  function skillsOf(family) { return SKILLS[family] || []; }

  function unlockedSkills(family, tier) {
    return skillsOf(family).filter(s => s.t <= tier);
  }

  function upperPlans(family) {
    const g = GODS[family];
    if (!g) return null;
    return {
      four: g.up4.map(id => nodeDef(id)).filter(Boolean),
      six: g.up6.map(id => nodeDef(id)).filter(Boolean),
      hold: !!g.hold
    };
  }

  function nodeList(kind) {
    return Object.keys(NODES).filter(id => !kind || NODES[id].kind === kind)
      .sort((a, b) => NODES[a].tier - NODES[b].tier || NODES[a].name.localeCompare(NODES[b].name, 'ko'));
  }

  function spriteList() {
    const out = [];
    Object.keys(NODES).forEach(id => { const s = spriteFor(NODES[id]); if (out.indexOf(s) < 0) out.push(s); });
    return out;
  }

  window.M70 = {
    D, PANTHEON, GOD_ORDER, GODS, SKILLS, MATERIALS, RELATIONS, BOND_RECIPES, NODES, RECIPES,
    nodeDef, recipeFor, skillsOf, unlockedSkills, upperPlans, nodeList, spriteList, spriteFor
  };
  /* v2 호환 */
  window.GODS = GODS;
  window.FAMILIES = GOD_ORDER;
  window.STAGE_MUL = STAGE_MUL;
  window.spriteKey = (f, s) => spriteFor(NODES['god:' + f + ':' + Math.min(6, Math.max(4, s))] || { family: f, tier: s, kind: 'god', sprite: 'god_' + f + '_' + s });
  window.buildDef = (f, s) => nodeDef('god:' + f + ':' + Math.min(6, Math.max(4, s)));
  window.stageName = (f, s) => (GODS[f] ? (GODS[f].titles[s - 1] || GODS[f].name) : '');
  window.atkFrames = function (family, level) {
    if (level < 4) return null;
    const lv = Math.min(6, level);
    return [1, 2, 3].map(i => 'atk_' + family + '_' + lv + '_' + i);
  };
  /* v5 : 사용자 원본 포즈 시트에서 뽑은 4프레임 공격 모션.
     토르 4단계는 GIF(22657) 12프레임을 그대로 쓴다. */
  /* v6 : 사용자 원본 포즈 시트에서 뽑은 5프레임 공격 모션(준비·충전·방출·타격·회복).
     v5의 '두 포즈 45% 알파 블렌드' 사이프레임은 유령처럼 겹쳐 보여 폐기했다. */
  const THOR12 = Array.from({ length: 12 }, (_, i) => 'thor12_' + String(i + 1).padStart(2, '0'));
  window.motionFrames = function (def) {
    if (!def || def.tier < 4) return null;
    if (def.god === 'thor' && def.tier === 4) return THOR12.slice();
    return [1, 2, 3, 4, 5].map(i => 'atk5_' + def.family + '_' + def.tier + '_' + i);
  };
  window.THOR12 = THOR12;
  /* 계열 표기 (제우스처럼 family 값이 신 id인 경우 GODS의 pantheon을 따른다) */
  window.pantheonOf = function (family) {
    if (!family) return '';
    if (PANTHEON[family]) return PANTHEON[family];
    const g = GODS[family];
    return g && g.pantheon ? (PANTHEON[g.pantheon] || '') : '';
  };
  window.pantheonLabel = function (family) {
    const p = window.pantheonOf(family);
    return p ? p + ' 계열' : '';
  };
  M70.pantheonOf = window.pantheonOf;
  M70.pantheonLabel = window.pantheonLabel;
})();
