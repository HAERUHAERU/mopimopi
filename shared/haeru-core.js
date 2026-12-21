/**
 * 해루스킨 · 모피모피 공용 데이터 코어
 *
 * 원본: HaeruBoard/skins/shared/haeru-core.js
 * 스킨의 shared/ 폴더는 HaeruBoard에서 `pnpm skins:sync`로 덮어쓴다. 스킨 쪽에서 고치지 말 것.
 * 이 파일보다 먼저 shared/jobs.js(직업 정보, roleMap.ts에서 만든 것) · shared/combat-clock.js(화면용 전투 시간, combatClock.ts에서 만든 것)와
 * OverlayPlugin common.js를 불러야 한다.
 *
 * 하는 일
 * - OverlayPlugin 이벤트 받기: CombatData, 내 캐릭터 이름(ChangePrimaryPlayer)
 * - 전투 중 시간 표시: Encounter.duration을 1초씩 고르게 흐르는 값으로 바꿔 넘긴다 (combat-clock.js)
 * - 전투원 정체: 직업 코드, 색·역할을 정할 직업, 소환수와 주인
 * - 전투 값 계산: DPS · HPS · 비율 · 소환수 합산 (analyze), 화면에 쓸 숫자 반올림 (fixed)
 * - 직업 정보 · 아이콘 경로
 * - ACT 동작: 전투 종료 · 스크린샷
 * - 화면 픽셀 맞춤: 줄 높이 · 줄 사이 선을 화면 픽셀 정수로 (snapPx · snapRem · onPixelRatioChange)
 *
 * 문법은 OverlayPlugin 내장 브라우저(Chromium 95)에 맞춘다. HaeruBoard vite.config.ts의 build.target과 같다
 * ?. · ?? · 객체 펼치기 · 클래스 필드는 써도 된다. 95에 없는 API(structuredClone, Array.findLast 등)는 쓰지 않는다
 *
 * 스킨이 쓰는 특수 코드
 * - AVA: 소환수 (초코보 포함. 이름 끝 "(주인)"으로만 구별하므로 초코보와 소환수를 나누지 않는다)
 * - LMB: 리미트 브레이크
 * - UNKNOWN: 직업을 모르는 전투원 (전투 시작 직후 직업이 아직 안 정해진 사람 · 적)
 */
const HaeruCore = (() => {
  'use strict';

  const JOBS = typeof HAERU_JOBS !== 'undefined' ? HAERU_JOBS : {};
  const ROLE_COLORS = typeof HAERU_ROLE_COLORS !== 'undefined' ? HAERU_ROLE_COLORS : {};
  const CLOCK = typeof HAERU_COMBAT_CLOCK !== 'undefined' ? HAERU_COMBAT_CLOCK : null;
  const ICON_DIR = './shared/job/';

  const PET = 'AVA';
  const LIMIT_BREAK = 'LMB';
  const UNKNOWN = 'UNKNOWN';
  /** 스킨 코드 → jobs.js 키 · 아이콘 파일 이름 */
  const ALIAS = { AVA: 'PET', LMB: 'LIMIT BREAK' };
  /** ACT가 예전에 쓰던 1차 클래스 코드 */
  const OLD_CODE = { GLD: 'GLA', PUG: 'PGL' };
  const COMBAT_ROLES = ['TANK', 'HEALER', 'DPS'];

  /** 내 캐릭터 이름 (화면 표시용). 받기 전에는 '' */
  let myName = '';

  /* ---------------- 직업 정보 ---------------- */

  const code = (job) => {
    const c = String(job || '').toUpperCase();
    return OLD_CODE[c] || c;
  };

  /** 직업 정보 (jobs.js). 모르는 코드는 null */
  const meta = (job) => {
    const c = code(job);
    return JOBS[ALIAS[c] || c] || null;
  };

  /** 색 · 역할을 정할 직업: 1차 클래스는 2차 직업으로 (검술사 → 나이트) */
  const baseJob = (job) => {
    const m = meta(job);
    return m && m.baseJob ? m.baseJob : code(job);
  };

  /** 역할: TANK · HEALER · DPS · CRAFTER · GATHER · ETC */
  const role = (job) => {
    const m = meta(job);
    return m ? m.role : 'ETC';
  };

  /** 직업 색 (HaeruBoard 색). 모르는 코드는 '' */
  const color = (job) => {
    const m = meta(job);
    return m ? m.color : '';
  };

  /**
   * 역할 색 (HaeruBoard 역할 색 기본값). 탱커 · 힐러 · 딜러만 역할 색이고,
   * 그 밖(리미트 브레이크 · 제작 · 채집 · 모르는 직업)은 직업 색 그대로 (HaeruBoard roleColorFn과 같다)
   */
  const roleColor = (job) => {
    const r = role(job);
    return code(job) !== LIMIT_BREAK && COMBAT_ROLES.indexOf(r) >= 0 && ROLE_COLORS[r] ? ROLE_COLORS[r] : color(job);
  };

  /** 직업 이름. lang: ko · ja · zh · tc · en · de · fr */
  const name = (job, lang) => {
    const m = meta(job);
    return m ? m.name[lang] || m.name.en : code(job);
  };

  /**
   * 아이콘 경로. jobs.js의 직업은 모두 아이콘이 있다 (pnpm skins:sync가 확인한다).
   * 소환수 · 리미트 브레이크는 HaeruBoard 파일 이름(PET · LIMIT BREAK), jobs.js에 없는 코드는 UNKNOWN
   */
  const iconSrc = (job) => {
    const c = code(job);
    const file = ALIAS[c] || (JOBS[c] ? c : UNKNOWN);
    return `${ICON_DIR}${encodeURI(file)}.png`;
  };

  /* ---------------- 전투원 정체 ---------------- */

  /** "에오스 (Alvin)" → "Alvin", "에오스 (YOU)" → "YOU". 괄호가 없으면 null */
  const ownerName = (combatantName) => {
    const m = /\s*\(([^()]+)\)$/.exec(String(combatantName || ''));
    return m ? m[1] : null;
  };

  /**
   * 전투원마다 정체를 정한다. combatants: CombatData.Combatant (키 = 이름)
   * 돌려주는 값: { 키: { job, cls, role, isPet, owner } }
   * - job: 표시용 직업 코드 (대문자. 소환수 AVA, 리미트 브레이크 LMB, 직업을 모르면 UNKNOWN)
   * - cls: 색 · 역할 기준 직업 (1차 클래스는 2차 직업, 소환수는 주인 직업. 모르면 UNKNOWN)
   * - owner: 소환수 주인의 전투원 키. 주인을 모르거나 소환수가 아니면 ''
   *
   * 소환수 주인은 이름 끝 괄호로 찾는다. ACT는 내 소환수를 "(YOU)", 남의 소환수를 "(그 사람 이름)"으로 준다
   * (ACT에서 YOU 표시를 끈 사람은 자기 소환수도 실명). 어느 쪽이든 괄호 안 이름이 주인의 전투원 키다
   */
  const identify = (combatants) => {
    const result = {};
    for (const key of Object.keys(combatants)) {
      const c = combatants[key];
      const job = code(c.Job);
      if (job === 'LIMIT BREAK') {
        result[key] = { job: LIMIT_BREAK, cls: LIMIT_BREAK, role: 'ETC', isPet: false, owner: '' };
        continue;
      }
      if (job !== '') {
        result[key] = { job, cls: baseJob(job), role: role(job), isPet: false, owner: '' };
        continue;
      }
      const owner = ownerName(c.name || key);
      if (owner === null) {
        // 직업이 아직 안 정해진 사람(전투 시작 직후) 또는 적. 리미트 브레이크는 Job "Limit Break"로 온다
        result[key] = { job: UNKNOWN, cls: UNKNOWN, role: 'ETC', isPet: false, owner: '' };
        continue;
      }
      const ownerKey = combatants[owner] && ownerName(owner) === null ? owner : '';
      // 주인의 직업이 아직 비어 있으면 색 · 역할은 알 수 없음
      const ownerJob = ownerKey ? code(combatants[ownerKey].Job) : '';
      result[key] = {
        job: PET,
        cls: ownerJob ? baseJob(ownerJob) : UNKNOWN,
        role: ownerJob ? role(ownerJob) : 'ETC',
        isPet: true,
        owner: ownerKey,
      };
    }
    return result;
  };

  /* ---------------- 전투 값 계산 ---------------- */

  /**
   * ACT 값 → 숫자. 숫자가 아니면("---" · "∞" 등) 0.
   * ACT는 사용자 PC의 지역 형식으로 숫자를 쓴다: 프랑스 · 독일 등은 소수점이 쉼표라 encdps가 "72918,12"로 온다.
   * - 쉼표와 점이 둘 다 있으면 뒤에 있는 쪽이 소수점 ("1,234.5" · "1.234,5")
   * - 쉼표만 있으면 세 자리 묶음("1,234,567")만 천 단위, 그 밖("72918,12" · "12,5")은 소수점 (ACT 값의 소수는 두 자리까지)
   * - 점만 둘 이상 세 자리씩 묶여 있으면("1.234.567") 천 단위, 점 하나는 소수점
   * - 공백 · 작은따옴표(천 단위) · %는 지운다
   * HaeruBoard shared/utils/number.ts parseActNumber와 같은 규칙 (number.parseActNumber.test.ts가 비교한다)
   */
  const num = (value) => {
    if (typeof value === 'number') return isFinite(value) ? value : 0;
    if (typeof value !== 'string') return 0;
    let text = value.replace(/[\s\u00a0\u202f'%]/g, '');
    const dot = text.lastIndexOf('.');
    const comma = text.lastIndexOf(',');
    if (dot >= 0 && comma >= 0) {
      text = comma > dot ? text.replace(/\./g, '').replace(',', '.') : text.replace(/,/g, '');
    } else if (comma >= 0) {
      text = /^-?\d{1,3}(,\d{3})+$/.test(text) ? text.replace(/,/g, '') : text.replace(',', '.');
    } else if (/^-?\d{1,3}(\.\d{3}){2,}$/.test(text)) {
      text = text.replace(/\./g, '');
    }
    const n = parseFloat(text);
    return isFinite(n) ? n : 0;
  };

  /**
   * 숫자를 소수 digits자리 문자열로 (반올림은 0.5에서 올림). 두 스킨이 화면에 숫자를 쓸 때 모두 이것을 쓴다.
   * toFixed는 2진수 오차로 1.005 → "1.00"처럼 내림이 섞여서 쓰지 않는다
   */
  const fixed = (value, digits) => {
    const d = digits > 0 ? Math.floor(digits) : 0;
    const p = Math.pow(10, d);
    const n = num(value);
    const r = (n < 0 ? -1 : 1) * Math.round(Math.abs(n) * p * (1 + Number.EPSILON)) / p;
    return r.toFixed(d);
  };

  const ratio = (a, b) => (b > 0 ? a / b : 0);

  /**
   * 소환수를 주인에게 합칠 때 더하는 값 (HaeruBoard core/parser combineCombatants와 같다).
   * 초당 값(encdps · enchps · dps · hps)도 ACT가 준 값을 더한다: ACT는 밀리초까지 잰 시간으로 나누는데,
   * DURATION은 초 단위로 잘린 값이라 피해량 ÷ DURATION으로 다시 계산하면 전투 초반에 크게 부푼다
   */
  const SUM_KEYS = [
    'encdps', 'enchps', 'dps', 'hps',
    'damage', 'swings', 'hits', 'misses', 'hitsFailed', 'critHits', 'directHits', 'critDirectHits',
    'healed', 'heals', 'critHeals', 'cures', 'damageShield', 'overHeal', 'absorbHeal',
    'damageTaken', 'healsTaken', 'powerDrain', 'powerHeal', 'kills', 'deaths',
    'last10', 'last30', 'last60', 'last180',
  ];

  /** "기술 이름-12345" → { name: "기술 이름", value: 12345 } */
  const readMax = (text, value) => ({ name: String(text || '').replace(/-[\d.,']*$/, ''), value: num(value) });

  /** ACT 전투원 하나의 원래 값 */
  const readStats = (c) => ({
    seconds: num(c.DURATION),
    duration: c.duration || '',
    encdps: num(c.encdps),
    enchps: num(c.enchps),
    dps: num(c.dps),
    hps: num(c.hps),
    damage: num(c.damage),
    swings: num(c.swings),
    hits: num(c.hits),
    misses: num(c.misses),
    hitsFailed: num(c.hitfailed),
    critHits: num(c.crithits),
    directHits: num(c.DirectHitCount),
    critDirectHits: num(c.CritDirectHitCount),
    healed: num(c.healed),
    heals: num(c.heals),
    critHeals: num(c.critheals),
    cures: num(c.cures),
    damageShield: num(c.damageShield),
    overHeal: num(c.overHeal),
    absorbHeal: num(c.absorbHeal),
    damageTaken: num(c.damagetaken),
    healsTaken: num(c.healstaken),
    powerDrain: num(c.powerdrain),
    powerHeal: num(c.powerheal),
    kills: num(c.kills),
    deaths: num(c.deaths),
    last10: num(c.Last10DPS),
    last30: num(c.Last30DPS),
    last60: num(c.Last60DPS),
    last180: num(c.Last180DPS),
    parryPct: num(c.ParryPct),
    blockPct: num(c.BlockPct),
    maxHit: readMax(c.maxhit, c.MAXHIT),
    maxHeal: readMax(c.maxheal, c.MAXHEAL),
  });

  /** 소환수 값을 주인 값에 더한다. 시간은 주인 것 그대로, 최대 공격 · 회복은 큰 쪽 */
  const addStats = (into, from) => {
    for (const k of SUM_KEYS) into[k] += from[k];
    if (from.maxHit.value > into.maxHit.value) into.maxHit = from.maxHit;
    if (from.maxHeal.value > into.maxHeal.value) into.maxHeal = from.maxHeal;
  };

  /** 원래 값으로 비율을 계산한다 (나누는 값이 0이면 0) */
  const derive = (s, encounter) => {
    s.effHealed = s.healed - s.overHeal - s.damageShield;
    s.damagePct = ratio(s.damage, encounter.damage) * 100;
    s.healedPct = ratio(s.healed, encounter.healed) * 100;
    s.critPct = ratio(s.critHits, s.hits) * 100;
    s.directPct = ratio(s.directHits, s.hits) * 100;
    s.critDirectPct = ratio(s.critDirectHits, s.hits) * 100;
    s.missPct = ratio(s.misses, s.swings) * 100;
    s.toHit = ratio(s.hits, s.swings) * 100;
    s.overHealPct = ratio(s.overHeal, s.healed) * 100;
    s.critHealPct = ratio(s.critHeals, s.heals) * 100;
    return s;
  };

  /** 같은 전투인지 구별하는 키 (기록 목록용) */
  const combatKey = (data) => {
    const e = data.Encounter ?? {};
    return String(e.title) + e.damage + e.healed;
  };

  /**
   * CombatData 하나를 계산한다. 두 스킨이 보여 주는 숫자는 모두 여기서 나온다.
   * 돌려주는 값:
   * - encounter: { title, zone, duration, seconds, damage, healed, encdps, enchps }
   * - combatKey: 같은 전투인지 구별하는 키
   * - combatants: { 키: { key, name, job, cls, role, isPet, owner, own, total } }
   *   own: 자기 값, total: 자기 + 소환수 값 (소환수 합산을 켰을 때 쓴다. 소환수 자신은 own과 같다)
   *
   * 직업이 없고 소환수도 아닌 전투원은 넣지 않는다: 적 · NPC(예: Omega Jammer)와 전투 직후 직업이 아직 안 정해진 사람.
   * 표 · 순위 어디에도 나오지 않는다 (사람은 직업이 정해지면 바로 나온다). 소환수의 주인이면 사람이라 남긴다.
   * 비율은 전투 전체 값(Encounter)으로 나누므로 바뀌지 않는다. HaeruBoard core/parser.ts parseCombatData와 같은 규칙
   */
  const analyze = (data) => {
    const raw = data.Combatant ?? {};
    const e = data.Encounter ?? {};
    const encounter = {
      title: e.title || '',
      zone: e.CurrentZoneName || '',
      duration: e.duration || '',
      seconds: num(e.DURATION),
      damage: num(e.damage),
      healed: num(e.healed),
      encdps: num(e.encdps),
      enchps: num(e.enchps),
    };
    const who = identify(raw);
    const owners = new Set(Object.values(who).filter((w) => w.isPet).map((w) => w.owner));
    const combatants = {};
    for (const key of Object.keys(raw)) {
      if (who[key].job === UNKNOWN && !owners.has(key)) continue;
      const own = readStats(raw[key]);
      combatants[key] = { key, name: raw[key].name || key, ...who[key], own, total: { ...own } };
    }
    for (const key of Object.keys(combatants)) {
      const c = combatants[key];
      if (c.isPet && combatants[c.owner]) addStats(combatants[c.owner].total, c.own);
    }
    for (const key of Object.keys(combatants)) {
      derive(combatants[key].own, encounter);
      derive(combatants[key].total, encounter);
    }
    return { encounter, combatKey: combatKey(data), combatants };
  };

  /* ---------------- 화면 픽셀 맞춤 ---------------- */

  /**
   * CSS px 길이를 화면 픽셀 정수배로 반올림한 CSS px (숫자).
   * 크기 설정 · Windows 배율 · OverlayPlugin 확대로 줄 높이가 소수점 화면 픽셀이 되면, 줄마다 경계가 다르게 반올림되어
   * 줄 사이 선이 어떤 건 굵고 어떤 건 얇게 보인다. 줄 높이와 선 두께를 먼저 반올림해 두면 모든 줄이 같은 화면 픽셀을 차지한다.
   * 0보다 큰 길이는 적어도 화면 픽셀 1개 (얇은 선이 사라지지 않게).
   * 브라우저는 길이를 1/64px 단위로 저장하므로 그 단위의 가장 가까운 값으로 준다 (그냥 두면 내림되어 줄마다 오차가 쌓인다)
   */
  const snapPx = (cssPx) => {
    const ratio = window.devicePixelRatio || 1;
    const device = cssPx > 0 ? Math.max(Math.round(cssPx * ratio), 1) : 0;
    return Math.round((device / ratio) * 64) / 64;
  };

  /**
   * html 글자 크기(1rem)의 CSS px. 스킨이 html에 넣은 값(예: '75%')을 바로 읽는다:
   * 두 스킨 모두 html 글자 크기에 transition이 있어, 바꾼 직후 화면에서 재면 아직 옛 크기다 (%는 브라우저 기본 16px 기준)
   */
  const rootFontPx = () => {
    const inline = document.documentElement.style.fontSize;
    if (inline.endsWith('%')) return (parseFloat(inline) / 100) * 16;
    if (inline.endsWith('px')) return parseFloat(inline);
    return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  };

  /** rem 길이 → snapPx (지금 html 글자 크기 기준) */
  const snapRem = (remValue) => snapPx(remValue * rootFontPx());

  /** 화면 배율(devicePixelRatio)이 바뀌면 callback (창을 다른 모니터로 옮기거나 OverlayPlugin 확대를 바꿀 때) */
  const onPixelRatioChange = (callback) => {
    const listen = () => {
      const query = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      const onChange = () => {
        query.removeEventListener('change', onChange);
        listen();
        callback();
      };
      query.addEventListener('change', onChange);
    };
    listen();
  };

  /* ---------------- OverlayPlugin ---------------- */

  /**
   * 예전 ACTWebSocket 방식 주소 (?HOST_PORT=). 두 가지 경우가 있다.
   * - OverlayPlugin의 "ACTWebSocket 호환" 옵션 (OverlayPlugin의 MopiMopi 프리셋이 켠다): HOST_PORT=ws://127.0.0.1/fake/가 붙고,
   *   이벤트는 addOverlayListener로 오지 않고 페이지가 연 가짜 웹소켓으로만 온다 (OverlayPlugin MiniParseOverlay.cs).
   *   이 주소는 그대로 연다.
   * - 진짜 ACTWebSocket 서버 (IINACT · Browsingway 등이 HOST_PORT=ws://127.0.0.1:10501처럼 붙인다):
   *   예전 스킨처럼 주소 뒤에 /MiniParse를 붙여 열고, 끊기면 5초 뒤 다시 연다.
   * 메시지는 둘 다 { type: 'broadcast', msgtype, msg } 모양이다
   */
  const ACTWS_FAKE = 'ws://127.0.0.1/fake/';
  const LEGACY_RECONNECT_MS = 5000;

  /** 주소의 HOST_PORT로 열 웹소켓 주소와 종류. 없으면 null */
  const legacySocketTarget = (href) => {
    const m = /[?&]HOST_PORT=([^&#]*)/.exec(href || '');
    if (!m) return null;
    let host;
    try {
      host = decodeURIComponent(m[1]).trim();
    } catch {
      return null;
    }
    if (!host) return null;
    if (host === ACTWS_FAKE) return { url: ACTWS_FAKE, fake: true };
    // OVERLAY_WS가 있으면 OverlayPlugin 방식으로 받는다 (같은 데이터를 두 번 받지 않게)
    if (/[?&]OVERLAY_WS=/.test(href)) return null;
    host = host.replace(/\/+$/, '');
    return { url: (/^wss?:\/\//i.test(host) ? host : 'ws://' + host) + '/MiniParse', fake: false };
  };

  /**
   * HOST_PORT 웹소켓으로 이벤트를 받는다. 돌려준 함수를 부르면 닫고 다시 열지 않는다
   * (OverlayPlugin 쪽에서 데이터가 오면 그쪽만 쓴다)
   */
  const listenLegacySocket = (target, onCombatData) => {
    let ws = null;
    let stopped = false;
    let retry = null;
    const open = () => {
      if (stopped) return;
      try {
        ws = new WebSocket(target.url);
      } catch {
        ws = null;
        if (!target.fake) retry = setTimeout(open, LEGACY_RECONNECT_MS);
        return;
      }
      ws.onmessage = (e) => {
        // ACTWebSocket 서버의 연결 확인: 같은 글자로 답한다
        if (e.data === '.') {
          try {
            ws.send('.');
          } catch {
            /* 닫히는 중 */
          }
          return;
        }
        let m;
        try {
          m = JSON.parse(e.data);
        } catch {
          return;
        }
        if (!m || m.type !== 'broadcast' || !m.msg) return;
        if (m.msgtype === 'CombatData') onCombatData(m.msg);
        else if (m.msgtype === 'SendCharName' && typeof m.msg.charName === 'string') myName = m.msg.charName;
      };
      ws.onclose = () => {
        ws = null;
        if (!stopped && !target.fake) retry = setTimeout(open, LEGACY_RECONNECT_MS);
      };
      ws.onerror = () => {
        if (ws) ws.close();
      };
    };
    open();
    return () => {
      stopped = true;
      clearTimeout(retry);
      if (ws) ws.close();
    };
  };

  /**
   * 전투 중 시간 표시. ACT의 duration은 게임 로그 시각으로 세어 1초마다 고르게 늘지 않는다 (건너뜀 · 멈춤 · 거꾸로).
   * 전투 중에는 Encounter.duration을 PC 시계로 고르게 흐르는 값으로 바꾸고, 전투가 끝나면 ACT 값을 그대로 둔다.
   * DURATION(초)과 DPS 계산에 쓰는 값은 바꾸지 않는다
   */
  const clock = CLOCK && CLOCK.createCombatClock();
  const smoothDuration = (data) => {
    const e = data && data.Encounter;
    if (!clock || !e) return;
    if (String(data.isActive) !== 'true') {
      clock.reset();
      return;
    }
    e.duration = CLOCK.formatCombatClock(clock.tick(num(e.DURATION), num(e.damage), Date.now()));
  };

  /* ---------------- 사용자 지역의 숫자 표기 ---------------- */

  /**
   * 소수점 기호 ('.' 또는 ','). ACT는 사용자 PC의 지역 형식으로 숫자를 쓰므로 그 값에서 알아낸다 (encdps "72918,12" → ',').
   * OverlayPlugin 브라우저의 언어(navigator.language)는 대부분 en-US라 지역을 알 수 없다.
   * ACT 값에는 천 단위 기호가 없어서 소수점만 알 수 있다. 다시 열었을 때 첫 전투 전에도 쓰도록 저장해 둔다
   */
  const DECIMAL_MARK_KEY = 'haeru:decimalMark';
  let decimalMark = (() => {
    try {
      return localStorage.getItem(DECIMAL_MARK_KEY) === ',' ? ',' : '.';
    } catch (e) {
      return '.';
    }
  })();
  const detectDecimalMark = (data) => {
    const e = data && data.Encounter;
    if (!e) return;
    for (const key of ['encdps', 'enchps', 'dps', 'hps']) {
      const m = /\d([.,])\d{1,2}$/.exec(String(e[key] == null ? '' : e[key]));
      if (!m) continue;
      if (m[1] !== decimalMark) {
        decimalMark = m[1];
        try {
          localStorage.setItem(DECIMAL_MARK_KEY, decimalMark);
        } catch (err) {
          /* 저장할 수 없으면 이번 실행에만 쓴다 */
        }
      }
      return;
    }
  };

  /**
   * 점 소수점 숫자 글자("72918.12" · 72918)를 사용자 지역 표기로: 소수점이 '.'이면 "72,918.12",
   * ','이면 천 단위를 좁은 공백으로 "72 918,12" (프랑스식 · 국제 표준. 독일식과 구분할 정보가 없어 둘 다 읽을 수 있는 공백을 쓴다)
   */
  const localNumber = (value) => {
    const [whole, frac] = String(value).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, decimalMark === ',' ? '\u202f' : ',');
    return frac == null ? grouped : grouped + decimalMark + frac;
  };

  /** OverlayPlugin 이벤트를 받기 시작한다. onCombatData(data)는 CombatData마다 불린다 */
  const start = (onCombatData) => {
    const handle = (data) => {
      detectDecimalMark(data);
      smoothDuration(data);
      onCombatData(data);
    };
    addOverlayListener('ChangePrimaryPlayer', (e) => {
      if (e && typeof e.charName === 'string') myName = e.charName;
    });
    const legacy = legacySocketTarget(window.location && window.location.href);
    const stopLegacy = legacy ? listenLegacySocket(legacy, handle) : null;
    addOverlayListener('CombatData', (data) => {
      // OverlayPlugin 쪽에서 데이터가 오면 진짜 ACTWebSocket 연결은 닫는다 (ACT 창 안에서 HOST_PORT도 붙어 있을 때 두 번 받지 않게)
      if (stopLegacy && !legacy.fake) stopLegacy();
      handle(data);
    });
    startOverlayEvents();
  };

  /**
   * ACT 동작 (OverlayPlugin이 오버레이 창에 심어 주는 OverlayPluginApi. 브라우저 · 웹소켓으로 열면 없다)
   * 부를 수 있으면 true
   */
  const callApi = (action) => {
    const api = window.OverlayPluginApi;
    if (!api || typeof api[action] !== 'function') return false;
    try {
      api[action]();
      return true;
    } catch (e) {
      console.error(`[HaeruCore] OverlayPluginApi.${action}`, e);
      return false;
    }
  };

  return {
    PET,
    LIMIT_BREAK,
    UNKNOWN,
    jobs: JOBS,
    roleColors: ROLE_COLORS,
    meta,
    baseJob,
    role,
    color,
    roleColor,
    name,
    iconSrc,
    ownerName,
    /** 내 캐릭터 이름 (ChangePrimaryPlayer). 받기 전에는 '' */
    myName: () => myName,
    identify,
    analyze,
    num,
    fixed,
    localNumber,
    /** 지금 소수점 기호 ('.' · ',') */
    decimalMark: () => decimalMark,
    combatKey,
    snapPx,
    snapRem,
    onPixelRatioChange,
    start,
    /** ACT 전투 종료 */
    endEncounter: () => callApi('endEncounter'),
    /** 오버레이 창을 ACT 폴더/Screenshot에 저장 */
    screenshot: () => callApi('makeScreenshot'),
  };
})();
