// 화면 도우미: jQuery 대신 쓰는 작은 함수들 (CEF 95 / Chromium 95 기준)

const qs = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => root.querySelectorAll(selector);

/** 같은 선택자에 맞는 요소 전부의 글자 · HTML을 바꾼다 (jQuery의 .text() · .html()처럼) */
function setText(selector, text) {
    for (const el of qsa(selector)) el.textContent = text;
}
function setHtml(selector, html) {
    for (const el of qsa(selector)) el.innerHTML = html;
}

// ── 보이기 · 숨기기 ───────────────────────────────────────────
// jQuery fadeIn · fadeOut처럼: 이미 보이는(숨은) 요소는 그대로 두고, ms가 0이면 바로 바꾼다.
// 요소마다 차례를 지킨다: 움직이는 중에 다시 부르면 지금 움직임이 끝난 뒤에 한다
// (예: fadeIn(150) 바로 뒤의 fadeOut(0)은 150ms 뒤에 숨긴다. 옛 코드의 검은 배경이 그랬다)

/** 요소 → 움직이는 동안 기다리는 일들 (요소가 있으면 움직이는 중) */
const fadeQueues = new WeakMap();

function isHidden(el) {
    return el.style.display === 'none' || (el.style.display === '' && getComputedStyle(el).display === 'none');
}

/** 할 일을 차례에 넣는다. 움직이는 중이 아니면 바로 한다 */
function queueFade(el, step) {
    const waiting = fadeQueues.get(el);
    if (waiting) waiting.push(step);
    else runFades(el, [step]);
}

/** 차례대로 한다. 움직임이 시작되면 끝날 때 나머지를 이어서 한다 */
function runFades(el, steps) {
    while (steps.length) {
        const animation = steps.shift()(el);
        if (!animation) continue;
        fadeQueues.set(el, steps);
        animation.addEventListener('finish', () => {
            fadeQueues.delete(el);
            runFades(el, steps);
        });
        return;
    }
}

const showStep = (ms) => (el) => {
    if (!isHidden(el)) return null;
    el.style.display = '';
    return ms > 0 ? el.animate([{ opacity: 0 }, { opacity: getComputedStyle(el).opacity }], ms) : null;
};

const hideStep = (ms) => (el) => {
    if (isHidden(el)) return null;
    if (ms <= 0) {
        el.style.display = 'none';
        return null;
    }
    const animation = el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], ms);
    animation.addEventListener('finish', () => (el.style.display = 'none'));
    return animation;
};

function fadeIn(target, ms = 0) {
    for (const el of toElements(target)) queueFade(el, showStep(ms));
}

function fadeOut(target, ms = 0) {
    for (const el of toElements(target)) queueFade(el, hideStep(ms));
}

/** 보이기 · 숨기기 한 번에: show가 참이면 fadeIn, 아니면 fadeOut */
function fadeToggle(target, show, ms = 0) {
    if (show) fadeIn(target, ms);
    else fadeOut(target, ms);
}

/** 선택자 문자열 · 요소 · 요소 목록 무엇이든 요소 배열로 */
function toElements(target) {
    if (typeof target === 'string') return qsa(target);
    if (target instanceof Element) return [target];
    return target ?? [];
}

// ── 그 밖 ─────────────────────────────────────────────────────

/** jQuery 기본 움직임(swing)과 같은 곡선: 0.5 - cos(p·π) / 2 */
const SWING = 'cubic-bezier(0.37, 0, 0.63, 1)';
const swing = (p) => 0.5 - Math.cos(p * Math.PI) / 2;

/** 스크롤 위치를 ms 동안 부드럽게 옮긴다 (jQuery animate({ scrollTop })) */
function animateScroll(el, to, ms) {
    const from = el.scrollTop;
    const start = performance.now();
    const step = (now) => {
        const p = Math.min(1, (now - start) / ms);
        el.scrollTop = from + (to - from) * swing(p);
        if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

/** 설정 값으로 길이 만들기: 10분의 1 rem (설정은 px처럼 저장된다: 21 → 2.1rem) */
const rem = (value) => parseFloat(value / 10) + 'rem';
