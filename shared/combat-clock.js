// 자동 생성 파일: HaeruBoard src/shared/utils/combatClock.ts → `pnpm skins:sync`. 직접 고치지 마세요.
const HAERU_COMBAT_CLOCK = (() => {
  'use strict';

/**
 * 화면에 보여 줄 전투 시간 (전투 중에만)
 *
 * ACT의 전투 시간(DURATION · duration)은 PC 시계가 아니라 게임 로그 시각으로 센다.
 * 게임 로그는 약 2초 늦게 묶음으로 들어오고 그 지연이 틱마다 다르다. 그래서 1초마다 받는 값이
 * 1초씩 고르게 늘지 않는다 (녹화본: 20%는 2초 건너뜀, 17%는 같은 초에 멈춤, 가끔 1~4초 거꾸로).
 *
 * 여기서는 "PC 시각 − ACT 경과"(= 전투 시작 시각 추정)를 최근 몇 틱 모아 가장 이른 값을 기준으로 삼는다.
 * 로그가 늦게 온 틱은 이 값이 커지므로 기준에서 빠지고, 기준이 PC 시계와 함께 흐르니 숫자가 1초씩 고르게 늘어난다.
 * 최근 틱만 보므로 ACT 시계와 PC 시계가 조금씩 벌어져도 따라간다. 화면 숫자는 줄지 않는다.
 * 전투가 끝나면 이 값을 쓰지 않고 ACT의 최종 시간을 그대로 보여 준다 (DPS 계산도 ACT 값 그대로).
 *
 * 이 파일은 HaeruBoard와 두 스킨이 같이 쓴다: `pnpm skins:sync`가 타입을 지워 스킨의 shared/combat-clock.js로 만든다.
 * 그래서 import 없이, Chromium 95에서 도는 문법만 쓴다.
 */

/** 기준을 고르는 최근 틱 수 (1초 틱이면 10초) */
const CLOCK_WINDOW = 10;
/** ACT 경과가 화면 숫자보다 이만큼(초) 넘게 작으면 새 전투로 보고 처음부터 센다 */
const CLOCK_NEW_COMBAT_GAP = 10;

function createCombatClock() {
  let starts = [];
  let shown = -1;
  let lastDamage = 0;
  const reset = () => {
    starts = [];
    shown = -1;
    lastDamage = 0;
  };
  return {
    tick(actSeconds, damage, now) {
      if (!(actSeconds >= 0) || !Number.isFinite(now)) return Math.max(shown, 0);
      if (shown >= 0 && (damage < lastDamage || actSeconds + CLOCK_NEW_COMBAT_GAP < shown)) reset();
      lastDamage = damage;
      starts.push(now - actSeconds * 1000);
      if (starts.length > CLOCK_WINDOW) starts.shift();
      const start = Math.min(...starts);
      shown = Math.max(shown, Math.floor((now - start) / 1000));
      return shown;
    },
    reset,
  };
}

/** 경과 초 → ACT duration과 같은 모양 (mm:ss, 1시간부터 hh:mm:ss) */
function formatCombatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const two = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const mmss = `${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  return h > 0 ? `${two(h)}:${mmss}` : mmss;
}

  return { createCombatClock, formatCombatClock };
})();
