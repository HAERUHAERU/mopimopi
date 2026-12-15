// 모피모피 화면: 시작, 설정 저장, 버튼 · 메뉴 명령, 알림(toast), 자동 숨김, 창 크기, 이벤트 연결.
// 설정 화면의 항목 그리기 · 값 바꾸기는 settings.js, 전투 표는 process.js, 디자인 입히기는 theme.js

const STORAGE_KEY = 'Mopi2_HAERU';
const BACKUP_KEY = 'backup';
const HANDLE_IMAGE = 'url(./images/handle.svg)';
const FADE_MS = 150;
const TOAST_MS = 3000;
const MENU_HEIGHT = '23.8rem'; // 드롭다운 메뉴 항목이 5개보다 많으면 이 높이로 스크롤
const MENU_VISIBLE_ITEMS = 5;

let settings = {}; // 저장된 설정 (Mopi2_HAERU)
let lang = null; // 화면 언어 (KR · JP · EN · DE · FR · CN · ES · TW)
let view = 'main'; // main · history · settings. 미리보기를 잠깐 다시 그릴 때 preview24 · ani
let backTarget = ['Back', 'main']; // 설정 화면 뒤로 버튼이 실행할 명령
let autoHideTimer = 0;
let toastTimers = [];
/** 설정 화면 스크롤 위치: now 지금, pre 한 단계 위 화면, old 설정 첫 화면 */
const scrollMemory = { now: 0, pre: 0, old: 0 };

const dom = {
    wrap: document.getElementById('wrap'),
    dropdown: qs('.dropdown'),
    menu: qs('.dropdown ul'),
    blackBg: document.getElementById('blackBg'),
    tooltip: document.getElementById('tooltip'),
    toast: qs('.toast'),
    scrollArea: qs('.scrollArea'),
    previewArea: qs('.previewArea'),
    tabArea: qs('.tabArea'),
};

// ── 설정 저장 ─────────────────────────────────────────────────

function saveSettings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function loadSettings() {
    if (localStorage.getItem(STORAGE_KEY) == null) {
        localStorage.clear();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Mopi2));
    }
    settings = JSON.parse(localStorage.getItem(STORAGE_KEY));
    addMissingSettings();
    lang = settings.q.Lang;
    // 2024-12-09 레이드 변환 인원수 늘림
    if (settings.q.view24_Number == 10) settings.q.view24_Number = 14;
}

const clone = (value) => JSON.parse(JSON.stringify(value));

/** 저장된 설정에 없는 항목(새 설정 · 새 직업 색)은 기본값으로 채우고, 없어진 항목은 지운 뒤 저장한다 */
function addMissingSettings() {
    for (const group of ['q', 'Range', 'Color']) {
        for (const key of Object.keys(Mopi2[group])) {
            if (settings[group][key] == undefined) settings[group][key] = Mopi2[group][key];
        }
    }
    // 열 너비가 없던 옛 열 설정은 기본 열로
    if (!Object.prototype.hasOwnProperty.call(settings.ColData.Class, 'width')) {
        settings.ColData = clone(Mopi2.ColData);
        settings.Order = clone(Mopi2.Order);
    }
    removeOldSettings();
}

/** 옛 열 설정(이름에 Cell이 들어간 항목)을 지우고 저장한다 */
function removeOldSettings() {
    for (const group of ['q', 'Range']) {
        for (const key of Object.keys(settings[group])) {
            if (key.indexOf('Cell') > -1) delete settings[group][key];
        }
    }
    saveSettings();
}

function resetSettings() {
    const savedLang = settings.q.Lang;
    if (!confirm(l.msg.initConfirm.m[lang])) return;
    callToast('init', 0, TOAST_MS);
    setTimeout(() => {
        localStorage.clear();
        const defaults = clone(Mopi2);
        defaults.q.Lang = savedLang;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
        settings = JSON.parse(localStorage.getItem(STORAGE_KEY));
        lang = settings.q.Lang;
        runCommand('settings');
        dom.scrollArea.scrollTop = 0;
    }, 100);
}

function backupSettings() {
    settings.q.backupDate = new Date();
    localStorage.setItem(BACKUP_KEY, JSON.stringify(settings));
    saveSettings();
    setText('#backup .gVal', String(settings.q.backupDate));
    callToast('backup', 500, TOAST_MS);
}

function restoreSettings() {
    if (!localStorage.getItem(BACKUP_KEY)) {
        callToast('noData', 0, TOAST_MS);
        return;
    }
    callToast('restore', 500, TOAST_MS);
    setTimeout(() => {
        settings = JSON.parse(localStorage.getItem(BACKUP_KEY));
        addMissingSettings();
        lang = settings.q.Lang;
        runCommand('settings');
        dom.scrollArea.scrollTop = 0;
    }, 100);
}

// ── 첫 화면 ───────────────────────────────────────────────────

/** 첫 화면을 그린다. langCode를 주면(알림 화면의 언어 링크) 그 언어로 바꾼다 */
function initOverlay(langCode) {
    if (langCode != undefined) {
        settings.q.Lang = langCode;
        lang = langCode;
        saveSettings();
        callToast('submit', 0, TOAST_MS);
    }
    if (lastCombat == null) {
        setText('[name=time]', '00:00');
        setText('[name=target]', l.NAV.main.tt.target[lang]);
        setText('[name=rps]', l.NAV.main.tt.rps[lang]);
        fadeIn('.btn_wrap');
        // 알림 글: 그 언어 글이 없으면 영어 (머리글 · 버전 줄은 한국어와 영어만 있다)
        for (const id of Object.keys(l.Notice)) document.getElementById(id).innerHTML = l.Notice[id][lang] ?? l.Notice[id].EN;
    } else {
        fadeOut('[name=notice]');
        fadeIn('.btn_wrap');
        update(lastDPS, lastHPS);
    }
    resizeWindow(view);
    hiddenTable();
    if (settings.q.arrow) dom.wrap.style.backgroundImage = HANDLE_IMAGE;
    ui();
}

// ── 창 크기 ───────────────────────────────────────────────────

/** 스크롤 영역 높이를 창 높이에 맞춘다 (위쪽 막대 · 미리보기 · 탭을 뺀 나머지) */
function resizeWindow(flag) {
    updateThemeStyle();
    const height = (...elements) => `calc(100vh - ${elements.map((el) => el.offsetHeight + 'px').join(' - ')})`;
    if (flag == 'settings') {
        dom.scrollArea.style.height = height(qs('nav[name=settings]'), dom.previewArea, dom.tabArea);
    } else if (flag == 'history') {
        document.getElementById('HISTORYBody').style.height = height(qs('nav[name=history]'), document.getElementById('HISTORYHeader'));
    } else {
        document.getElementById('update').style.height = height(qs('nav[name=main]'), document.getElementById('strong'), document.getElementById('tip'));
    }
}

let resizeFrame = 0;
/** 창 크기 이벤트는 한 프레임에 한 번만 */
function onWindowResize() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        resizeWindow(view);
    });
}

function toggleFullScreen() {
    const doc = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (doc.requestFullscreen) doc.requestFullscreen();
        else if (doc.webkitRequestFullscreen) doc.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT);
    } else if (document.exitFullscreen) document.exitFullscreen();
    else if (document.webkitCancelFullScreen) document.webkitCancelFullScreen();
}

// ── 알림 · 자동 숨김 ──────────────────────────────────────────

/** 알림: start ms 뒤에 보이고 end ms에 사라진다 (설정에서 알림을 끄면 안 보인다) */
function callToast(id, start, end) {
    if (!settings.q.toast) return;
    dom.toast.classList.remove('on');
    toastTimers.forEach(clearTimeout);
    toastTimers = [
        setTimeout(() => {
            fadeIn(dom.toast);
            dom.toast.innerHTML = l.msg[id].m[lang];
            dom.toast.classList.add('on');
        }, start),
        setTimeout(hideToast, end),
    ];
}

function hideToast() {
    dom.toast.classList.remove('on');
    fadeOut(dom.toast, FADE_MS);
}

/** 첫 화면 공지사항을 숨기는가 (설정 › 오버레이 › 공지사항 숨기기). 숨기면 대기 모드로 숨긴 것처럼 헤더만 보인다 */
const noticeHidden = () => settings.q.hideNotice == 1;

/**
 * 자동 숨김: 전투가 끝나고(또는 전투 전) 설정한 분이 지나면 표를 숨긴다. 화면을 누르면 다시 보이고 시간을 다시 잰다.
 * 전투 중에는 숨기지 않는다
 */
function hiddenTable() {
    clearTimeout(autoHideTimer);
    dom.toast.classList.remove('on');
    fadeOut(dom.toast);
    if (view == 'settings') return;
    const panel = view == 'history' ? 'div[name=history]' : lastCombat != null ? 'div[name=main]' : 'div[name=notice]';
    // 공지사항을 숨겼으면 처음부터 대기 모드로 숨긴 모양 (잴 시간도 없다)
    if (panel == 'div[name=notice]' && noticeHidden()) {
        fadeOut(panel);
        return;
    }
    if (!settings.q.autoHide) return;
    if (lastCombat != null && String(lastCombat.isActive) == 'true') {
        if (view == 'history') fadeOut(panel);
        else fadeIn(panel);
        return;
    }
    fadeIn(panel);
    autoHideTimer = setTimeout(() => {
        if (view != 'history' && getComputedStyle(dom.blackBg).display == 'block') closeDropdown();
        fadeOut(panel, FADE_MS);
        callToast('hiddenTable', 0, TOAST_MS);
    }, settings.Range.autoHideTime * 60000);
}

function onPageClick() {
    if (settings.q.autoHide && view != 'settings') hiddenTable();
    else clearTimeout(autoHideTimer);
}

// ── 드롭다운 메뉴 ─────────────────────────────────────────────

function openDropdown() {
    fadeIn(dom.dropdown);
    fadeIn(dom.blackBg, FADE_MS);
}

function closeDropdown() {
    fadeOut(dom.dropdown);
    fadeOut(dom.blackBg);
    dom.menu.style.height = '';
    saveSettings();
}

/** 메뉴 항목을 넣은 뒤: 항목이 많으면 높이를 고정하고 아래로 더 있다는 그림자를 보인다 */
function resizeDropdown() {
    if (dom.menu.childElementCount > MENU_VISIBLE_ITEMS) {
        dom.menu.scrollTop = 0;
        dom.menu.style.height = MENU_HEIGHT;
        fadeIn('#gradD');
    } else fadeOut('#gradU, #gradD');
}

/** 메뉴를 스크롤하면 위 · 아래에 더 있는지 그림자로 */
function onMenuScroll() {
    const menu = dom.menu;
    if (menu.childElementCount <= MENU_VISIBLE_ITEMS) return;
    const atTop = menu.scrollTop == 0;
    const atBottom = menu.scrollHeight <= Math.ceil(menu.getBoundingClientRect().height) + Math.ceil(menu.scrollTop);
    fadeToggle('#gradU', !atTop);
    fadeToggle('#gradD', atTop || !atBottom);
}

// ── 명령 (버튼 · 메뉴 항목) ───────────────────────────────────

const settingsTitle = (text) => setText('nav[name=settings] table td', text);
const isCombatActive = () => lastCombat != null && String(lastCombat.isActive) == 'true';
const isCombatEnded = () => lastCombat != null && String(lastCombat.isActive) == 'false';

/** 버튼 · 메뉴 항목 id로 하는 일. direction: 어디서 왔는지(Back) 또는 탭이 속한 화면 */
function runCommand(id, direction) {
    switch (id) {
        case 'init': resetSettings(); break;
        case 'refresh': location.reload(); break;
        case 'backup': backupSettings(); break;
        case 'restore': restoreSettings(); break;
        case 'home':
            runCommand('Back', 'main');
            fadeOut('.dropdown, #blackBg');
            break;
        case 'fullscreen': toggleFullScreen(); break;
        case 'Capture': capture(); break;
        case 'RequestEnd':
            flashButton(id);
            HaeruCore.endEncounter();
            break;
        case 'History': openHistory(); break;
        case 'Back':
            if (direction == 'main') goHome();
            break;
        case 'settings':
        case 'Settings': openSettingsHome(); break;
        case 'Design':
        case 'Overlay':
        case 'Tool': openSettingsSection(id, direction); break;
        case 'font':
        case 'custom': openTextPage(id); break;
        case 'Data':
        case 'color':
        case 'opacity':
        case 'size':
        case 'advanced':
        case 'cells':
        case 'shape':
        case 'raid': openTabbedPage(id); break;
        case 'format':
        case 'order':
        case 'abbset': openDataPage(id); break;
        case 'tab_DPS':
        case 'tab_HPS':
        case 'tab_nav':
        case 'tab_table':
        case 'tab_graph':
        case 'tab_general':
        case 'tab_color':
        case 'tab_opacity':
        case 'tab_size':
        case 'tab_number':
        case 'tab_name':
        case 'tab_mhh': showTab(id, direction); break;
        case 'tab_width':
        case 'tab_align':
        case 'tab_padding':
        case 'tab_title': createCellPageDOM(id); break;
        case 'DPSfilter':
        case 'HPSfilter':
            openDropdown();
            createDOM('dr_checkbox', l.format['tab_' + id.split('f')[0]].inner[id].dr);
            break;
    }
}

/** 누른 버튼 아이콘을 깜빡인다 */
function flashButton(name) {
    for (const icon of qsa(`[name=${name}] i`)) {
        icon.classList.remove('flash', 'animated');
        icon.classList.add('flash', 'animated');
        icon.addEventListener('animationend', () => icon.classList.remove('flash', 'animated'), { once: true });
    }
}

/** 캡처: 1초 뒤 버튼을 숨기고 화면을 하얗게 번쩍인 뒤 찍는다 */
function capture() {
    flashButton('Capture');
    setTimeout(() => {
        fadeOut('.btn_wrap div:not(:last-child)');
        dom.tooltip.style.display = 'none';
        fadeIn('#whiteBg', FADE_MS);
    }, 1000);
    setTimeout(() => fadeOut('#whiteBg'), 1150);
    setTimeout(() => HaeruCore.screenshot(), 1300);
    callToast('Capture', 1500, 8000);
}

function openHistory() {
    view = 'history';
    fadeOut('[name=main], [name=notice]');
    fadeIn('[name=history]');
    resizeWindow(view);
    setText('nav[name=history] table td', l.NAV.history.tt[lang]);
}

/** 설정 · 전투 기록에서 첫 화면으로 */
function goHome() {
    view = 'main';
    scrollMemory.old = 0;
    scrollMemory.pre = 0;
    fadeOut('[name=history], [name=settings]');
    fadeIn(lastCombat != null ? '[name=main]' : noticeHidden() ? 'nav[name=main]' : 'nav[name=main], [name=notice]');
    if (settings.q.arrow) dom.wrap.style.backgroundImage = HANDLE_IMAGE;
    ctrlPreview(0);
    saveSettings();
    setHtml('.previewArea, .tabArea, .scrollArea', '');
    // 지난 전투는 지금 설정(소수점 · 열 · 색 등)으로 다시 그린다
    if (lastCombat != null) {
        update(lastDPS, lastHPS);
        hiddenTable();
    } else initOverlay();
}

function openSettingsHome() {
    ctrlPreview(0);
    scrollMemory.pre = 0;
    view = 'settings';
    dom.wrap.style.backgroundImage = '';
    settingsTitle(l.NAV.settings.tt[lang]);
    backTarget = ['Back', 'main'];
    fadeOut('[name=main], [name=notice]');
    fadeIn('[name=settings]');
    fadeOut('.dropdown, #blackBg');
    createDOM('page', l.Settings);
    dom.scrollArea.scrollTop = scrollMemory.old;
    resizeWindow(view);
}

/** 설정 첫 화면의 항목 (디자인 · 오버레이 · 도구) */
function openSettingsSection(id, direction) {
    ctrlPreview(0);
    if (direction != 'Back') scrollMemory.old = scrollMemory.now;
    dom.scrollArea.scrollTop = 0;
    settingsTitle(l.Settings[id].tt[lang]);
    backTarget = [l.back[id]];
    createDOM('page', l[id]);
    dom.scrollArea.scrollTop = scrollMemory.pre;
    if (id == 'Tool') setText('#backup .gVal', String(settings.q.backupDate));
    resizeWindow(view);
}

/** 글꼴 · 설정 공유 화면 (글자를 넣는 화면) */
function openTextPage(id) {
    ctrlPreview(id == 'font' ? 1 : 0);
    enterSubPage(id, l[l.back[id]][id].tt[lang]);
    createDOM('page', l[id], id);
    if (id == 'custom') document.getElementById('in_share').value = JSON.stringify(createKeys());
    resizeWindow(view);
}

/** 탭이 있는 화면: 첫 탭을 연다 */
function openTabbedPage(id) {
    ctrlPreview(1);
    if (id == 'raid') toggleRaidMode(1);
    enterSubPage(id, l[l.back[id]][id].tt[lang]);
    runCommand(createDOM('tab', l[id]), id);
    resizeWindow(view);
}

/** 데이터 화면 안의 화면 (열 고르기 · 열 순서 · 기술 줄임말) */
function openDataPage(id) {
    if (id == 'abbset') {
        scrollMemory.pre = scrollMemory.now;
        dom.scrollArea.scrollTop = 0;
        backTarget = [l.back[id], 'Back'];
        ctrlPreview(0);
        settingsTitle(l[l.back[id]].tab_mhh.inner[id].tt[lang]);
        createDOM('page', l[id], id);
        createDOM('list_remove', settings.Alias);
    } else {
        scrollMemory.pre = scrollMemory.now;
        dom.scrollArea.scrollTop = 0;
        backTarget = [l.back[id], 'Back'];
        ctrlPreview(1);
        settingsTitle(l[l.back[id]].tab_general.inner[id].tt[lang]);
        runCommand(createDOM('tab', l[id]), id);
    }
    resizeWindow(view);
}

function enterSubPage(id, title) {
    scrollMemory.pre = scrollMemory.now;
    dom.scrollArea.scrollTop = 0;
    settingsTitle(title);
    backTarget = [l.back[id], 'Back'];
}

function showTab(id, page) {
    const flag = id.split('_')[1];
    if (id == 'tab_graph' && page == 'color') createDOM('page', l.Graph[settings.q.palette], id);
    else if ((id == 'tab_DPS' || id == 'tab_HPS') && page == 'order') createDOM('list_order', null, flag);
    else {
        createDOM('page', l[page][id].inner, id);
        if ((id == 'tab_DPS' || id == 'tab_HPS') && page == 'format') duCheckMsg(flag, page, flag);
    }
}

// ── 이벤트 ────────────────────────────────────────────────────

/** 위쪽 막대 버튼 (첫 화면 · 전투 기록 · 설정) */
function onNavButton(button) {
    const nav = button.closest('nav').getAttribute('name');
    const name = button.getAttribute('name');
    if (name == 'More') {
        openDropdown();
        createDOM('dr_nav', null, nav);
        resizeWindow(view);
    } else if (name == 'Back') runCommand(...(nav == 'settings' ? backTarget : ['Back', 'main']));
    else runCommand(name);
}

function onWrapClick(e) {
    const target = e.target;
    const navButton = target.closest('#wrap > nav .btn');
    if (navButton) {
        onNavButton(navButton);
        return;
    }
    if (target === dom.blackBg) closeDropdown();
    if (target.closest('.toast')) hideToast();
    const languageLink = target.closest('#strong a[id]');
    if (languageLink) initOverlay(languageLink.id);
    if (target.closest('[name=swapBtn]')) toggleSwap();
    const icon = target.closest('.Class, .rIcon');
    if (icon && isCombatEnded()) onCombatViewClick(icon);
    const historyRow = target.closest('#HISTORYBody .tableWrap');
    if (historyRow) onHistoryClick(historyRow);
    onSettingsClick(e);
}

/** 말풍선: 버튼에 올리면 하는 일을, 끝난 전투의 직업 아이콘에 올리면 이름 숨기기를 알려 준다 */
function showTooltip(html) {
    if (!settings.q.tooltips || html == undefined) return;
    dom.tooltip.innerHTML = html;
    dom.tooltip.style.display = 'block';
}
const hideTooltip = () => (dom.tooltip.style.display = 'none');

/** 아이콘에 올렸다 뗄 때 (mouseover · mouseout은 안쪽 요소마다 생기므로 아이콘을 벗어날 때만) */
function onIconHover(e) {
    const icon = e.target.closest('.Class, .rIcon');
    if (!icon || icon.contains(e.relatedTarget) || !isCombatEnded()) return;
    if (e.type == 'mouseover') showTooltip('Name<font class="ex">　❙ On / Off</font>');
    else hideTooltip();
}

function bindEvents() {
    dom.wrap.addEventListener('click', onWrapClick);
    document.documentElement.addEventListener('click', onPageClick);
    dom.wrap.addEventListener('keydown', onSettingsKeydown);
    dom.wrap.addEventListener('input', onSettingsInput);
    dom.wrap.addEventListener('change', onSettingsChange);
    dom.wrap.addEventListener('focusout', onSettingsFocusOut);
    dom.wrap.addEventListener('mouseover', onIconHover);
    dom.wrap.addEventListener('mouseout', onIconHover);
    dom.scrollArea.addEventListener('scroll', () => (scrollMemory.now = dom.scrollArea.scrollTop));
    dom.menu.addEventListener('scroll', onMenuScroll);

    // 첫 화면 More에 올리면 숨겨 둔 버튼이 보인다 (전투 중에는 전투 기록 버튼은 빼고)
    const mainButtons = qs('nav[name=main] .btn_wrap');
    qs('nav[name=main] div[name=More]').addEventListener('mouseover', () => {
        fadeIn(qsa(isCombatActive() ? 'div:not([name=History])' : 'div', mainButtons), FADE_MS);
    });
    mainButtons.addEventListener('mouseleave', () => {
        for (const icon of qsa('div i', mainButtons)) icon.classList.remove('flash', 'animated');
        for (const name of ['Capture', 'RequestEnd', 'History']) fadeToggle(`nav[name=main] div[name=${name}]`, settings.q['btn_' + name] == 1, FADE_MS);
    });
    for (const button of qsa('#wrap > nav .btn_wrap div')) {
        button.addEventListener('mouseover', () => showTooltip(l.NAV[view]?.btn[button.getAttribute('name')]?.m[lang]));
        button.addEventListener('mouseleave', hideTooltip);
    }

    window.addEventListener('resize', onWindowResize);
    window.addEventListener('orientationchange', onWindowResize);
    // 화면 배율이 바뀌면 줄 높이 · 선을 다시 화면 픽셀에 맞춘다 (theme.js snapUnits)
    HaeruCore.onPixelRatioChange(() => {
        resizeWindow(view);
        if (lastCombat != null) update(lastDPS, lastHPS);
    });
    // 브라우저 뒤로 가기를 막는다 (모바일에서 스킨이 닫히지 않도록)
    history.pushState(null, null, location.href);
    window.addEventListener('popstate', () => history.go(1));
}

bindEvents();
loadSettings();
initOverlay();
