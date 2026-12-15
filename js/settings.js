// 설정 화면: 메뉴 정의(lang.js의 l)로 항목을 그리고, 누르거나 값을 넣으면 설정을 바꾼다.
// 항목 종류(e): li_checkbox · li_radio · li_slider · li_color · li_text ... (createElement)

const PREVIEW_TOGGLE_OFF = 'rgba(189,189,189,.5)';
const TAB_TITLE_COLOR = '#bdbdbd';
const ORDER_SCROLL_STEP = 62; // 열 순서를 한 칸 옮기면 스크롤도 한 줄만큼
const COLOR_PICKER_OPTIONS = "{onFineChange:'jsColorUpdate(this)', width:240, height:160, position:'bottom', borderColor:'#212121', insetColor:'#161616', backgroundColor:'#212121'}";

// ── 그리기 ────────────────────────────────────────────────────

/** 화면 한 부분을 그린다. type: preview · dr_nav · dr_radio · dr_checkbox(드롭다운) · page · tab · list_remove · list_order */
function createDOM(type, obj, id) {
    switch (type) {
        case 'preview':
            if (settings.q.preview == 1) {
                dom.previewArea.innerHTML = previewHtml();
                if (previewDPS) update(previewDPS, previewHPS);
            }
            break;
        case 'dr_nav':
            dom.menu.innerHTML = Object.entries(l.NAV[id].dr).map(([key, item]) => createElement(item.e, item, key)).join('');
            resizeDropdown();
            break;
        case 'dr_radio':
            dom.menu.innerHTML = createElement('dr_radio', obj, id);
            resizeDropdown();
            break;
        case 'dr_checkbox':
            dom.menu.innerHTML = Object.entries(obj).map(([key, item]) => createElement(type, item, key)).join('');
            resizeDropdown();
            break;
        case 'page':
            // 탭 안의 화면이면 탭은 그대로 둔다
            if (id != undefined && id.indexOf('tab_') > -1) dom.scrollArea.innerHTML = '';
            else setHtml('.tabArea, .scrollArea', '');
            dom.scrollArea.insertAdjacentHTML('beforeend', groupsHtml(obj, id));
            break;
        case 'tab': {
            setHtml('.tabArea, .scrollArea', '');
            dom.tabArea.innerHTML = Object.entries(obj).map(([key, item]) => createElement(item.e, item, key)).join('');
            const first = dom.tabArea.firstElementChild;
            first.querySelector('.tab_title').classList.add('on');
            first.querySelector('.tab_underBar').classList.add('on_bar');
            return first.getAttribute('name');
        }
        case 'list_remove': {
            const header = `<li class="li_box"><table><tr><td rowspan="2" class="gIcon"><i class="material-icons">arrow_right</i></td><td class="gTitle">${l.abbset.in_abbOld.m[lang].split('(')[0]}</td></tr><tr><td class="gVal ac">${l.abbset.in_abbNew.m[lang]}</td></tr></table></li>`;
            const rows = Object.entries(obj).map(([skill, alias]) => createElement('li_remove_list', null, skill, alias)).join('');
            dom.scrollArea.insertAdjacentHTML('beforeend', `<ul class="remove group shadow">${header}${rows}</ul>`);
            break;
        }
        case 'list_order': {
            const rows = settings.Order[id].filter((n) => settings.ColData[n][id] == 1).map((n) => createElement('li_2btn', settings.ColData[n], n, id)).join('');
            dom.scrollArea.innerHTML = `<ul class="group shadow">${rows}</ul>`;
            break;
        }
    }
    installColorPickers();
    ui();
}

/** 항목들을 묶음(ul)으로: ul이 1인 항목에서 새 묶음이 시작된다 */
function groupsHtml(obj, id) {
    const flag = id == 'tab_DPS' || id == 'tab_HPS' ? id.split('_')[1] : undefined;
    let html = '';
    let group = null;
    for (const [key, item] of Object.entries(obj)) {
        if (item.ul == 1) {
            if (group !== null) html += `<ul class="group shadow">${group}</ul>`;
            group = '';
        }
        group = (group ?? '') + (createElement(item.e, item, key, flag) ?? '');
    }
    if (group !== null) html += `<ul class="group shadow">${group}</ul>`;
    return html;
}

function previewHtml() {
    return '<div><nav name="main"><table name="ACT_2line"><tr><td rowspan="2" name="time">00:00</td><td name="target"></td></tr><tr><td name="rps"></td></tr></table>'
        + '<table name="ACT_1line" style="display:none;"><tr><td name="time">00:00</td><td name="target"></td><td name="rps"></td></tr></table>'
        + '<div class="right btn_wrap" style="top:0"><div name="Capture" class="btn flex" style="display: none"><i class="material-icons">camera</i></div>'
        + '<div name="History" class="btn flex" style="display: none" ><i class="material-icons">history</i></div>'
        + '<div name="RequestEnd" class="btn flex" style="display: none" ><i class="material-icons">timer_off</i></div>'
        + '<div name="More" class="btn flex"><input type="checkbox" /><i class="material-icons">more_vert</i></div></div></nav>'
        + '<div name="main_P"></div> <table id="preview24"><tr><td style="color:rgba(189,189,189,.5); font-size:1.2rem">' + l.raid.tab_general.inner.view24_Number.tt[lang] + '</td>'
        + '<td><div class="switch"><div class="toggle"></div></div><input type="checkbox"/></td></tr></table></div>';
}

/** 켜짐 표시 클래스: 값이 참이면 hover */
const switchClass = (value) => (value != undefined && value == true ? 'hover' : '');
const icon = (name) => `<i class="material-icons">${name}</i>`;

function sliderUnit(id) {
    if (id.indexOf('size') > -1) return id == 'sizeDPSTable' || id == 'sizeHPSTable' || id == 'size24TableSlice' ? '' : 'px';
    return id == 'autoHideTime' ? 'min' : '%';
}

/** 항목 하나의 HTML. type: 메뉴 정의의 e, obj: 메뉴 정의, id: 설정 키, flag: 열 항목이면 DPS · HPS (지우기 목록이면 줄임말) */
function createElement(type, obj, id, flag) {
    const q = settings.q;
    switch (type) {
        case 'dr_checkbox':
            return `<li id=${id}>${obj.tt[lang]}<input type="checkbox"/><div class="switch ${switchClass(q[id])}"><div class="toggle"></div></div></li>`;
        case 'dr_radio':
            return Object.keys(obj.m).map((value) => `<li>${obj.m[value][lang]}<input type="radio" name="${id}" value="${value}"/><div class="switch ${value == q[id] ? 'hover' : ''}"><div class="toggle"></div></div></li>`).join('');
        case 'dr_link':
            return `<li id=${id}>${obj.tt[lang]}</li>`;
        case 'tab_btn':
            return `<div name="${id}" p="${obj.p}" class="tab_box" style="width:${obj.w}%"><div class="tab_title">${obj.tt[lang]}</div><div class="tab_underBar"></div></div>`;
        case 'li_2line':
            return `<li id="${id}"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td></tr><tr><td class="gVal ac">${obj.m[lang]}</td></tr></table></li>`;
        case 'li_2line_empty':
            return `<li id="${id}" p="${obj.p}"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td></tr><tr><td class="gVal ac"></td></tr></table></li>`;
        case 'li_link':
            return `<li id="${id}"><table><tr><td class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td><td class="gIcon">${icon('arrow_forward')}</td></tr></table></li>`;
        case 'li_radio':
            return `<li id="${id}" class="radio" p="${obj.p}"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td></tr><tr><td class="gVal ac">${obj.m[q[id]][lang]}</td></tr></table></li>`;
        case 'li_radio_change':
            return `<li id="${id}" class="radio" p="${obj.p}"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td></tr><tr><td class="gVal ac">${obj.msg[lang].replace('★', obj.m[q[id]][lang])}</td></tr></table></li>`;
        case 'li_checkbox':
            return `<li id=${id}><table><tr><td class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td><td style="padding:0 1.4rem"><div class="switch ${switchClass(q[id])}"><div class="toggle"></div></div></td></tr></table><input type="checkbox"/></li>`;
        case 'li_2line_checkbox':
            return `<li id="${flag}-${id}"><table><tr><td rowspan="2" class="gIcon">${icon('arrow_right')}</td><td class="gTitle">${obj.tt}</td><td rowspan="2"  style="padding:0 1.4rem"><div class="switch ${switchClass(settings.ColData[id][flag])}"><div class="toggle"></div></div><input type="checkbox"/></td></tr><tr><td class="gVal ex">${obj.m[lang]}</td></tr></table></li>`;
        case 'li_2line_checkbox_normal':
            return `<li id="${id}"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td><td rowspan="2"  style="padding:0 1.4rem"><div class="switch ${switchClass(q[id])}"><div class="toggle"></div></div></td></tr><tr><td class="gVal ac">${obj.m[lang]}</td></tr></table><input type="checkbox"/></li>`;
        case 'li_2btn':
            return `<li style="cursor:default" id="${id}" flag="${flag}"class="listBox"><table><tr><td class="gIcon">${icon('arrow_right')}</td><td class="gTitle">${obj.tt}</td><td class="UBtn">${icon('arrow_upward')}</td><td style="padding:0 1.4rem"></td><td class="DBtn">${icon('arrow_downward')}</td></tr></table></li>`;
        case 'li_box':
            return `<li class="li_box"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td></tr><tr><td class="gVal ex" style="padding-right:1.4rem; text-align:justify">${obj.m[lang]}</td></tr></table></li>`;
        case 'li_text':
            return `<li class="li_text" style="border:0"><table><tr><td class="gIcon">${icon(obj.i)}</td><td style="width:100%; padding-right:1.4rem"><div class="inputBox"><input class="inputEff" type="text" placeholder="${obj.m[lang]}" id="${id}"><span class="focus-border"></span></div></td></tr></table></li>`;
        case 'li_full_btn':
            return `<li class="gTitle sendBtn" style="text-align:center; border-top:solid .1rem rgba(255,255,255,.07)">${obj.tt[lang]}</li>`;
        case 'li_remove_list':
            return `<li class="li_box" name="${id}"><table><tr><td rowspan="2" class="gIcon">${icon('arrow_right')}</td><td class="gTitle">${id}</td><td rowspan="2" class="gIcon removeBtn">${icon('remove_circle_outline')}</td></tr><tr><td class="gVal ac">${flag}</td></tr></table></li>`;
        case 'li_pn': {
            const value = id == 'share' || id == 'apply' ? obj.m[lang] : q[id];
            return `<li class="li_box" name="${id}"><table><tr><td rowspan="2" class="gIcon">${icon('arrow_right')}</td><td class="gTitle">${obj.tt[lang]}</td></tr><tr><td class="gVal ac">${value}</td></tr></table></li>`;
        }
        case 'li_text_inbtn':
            return `<li class="li_text" style="border:0"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td style="width:100%;"><div class="inputBox"><input class="inputEff" type="text" placeholder="${obj.m[lang]}" id="${id}"><span class="focus-border"></span></div></td><td rowspan="2" class="gIcon ft sendBtn">${icon('send')}</td></tr></table></li>`;
        case 'li_color': {
            // 색 선택기(jscolor)는 class 글자에서 설정을 읽는다
            const input = `<input id="${id}" value="${settings.Color[id]}" style="text-align:center;" maxlength="6" class="shadow inputEff jscolor ${COLOR_PICKER_OPTIONS}">`;
            return `<li id="${id}" class="li_box"><table><tr><td class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td><td style="padding:0 1.4rem">${input}</td></tr></table></li>`;
        }
        case 'li_slider':
            return `<li id="${id}" class="li_box"><table><tr><td rowspan="2" class="gIcon">${icon(obj.i)}</td><td class="gTitle">${obj.tt[lang]}</td><td rowspan="2" style="padding:0 1.4rem"><input class="shadow" type="range" min="${obj.min}" max="${obj.max}" value="${settings.Range[id]}"></td></tr><tr><td class="gVal ac">${settings.Range[id]}${sliderUnit(id)}</td></tr></table></li>`;
        case 'li_file':
            return `<li style="padding:0; text-align:center; border:0"><input type="file" name="uploadFile" accept="image/*" /><button>${obj.tt[lang]}</button></li>`;
    }
}

/** 열 꾸미기 화면 (제목 · 너비 · 여백 · 정렬): 보이는 열마다 항목 */
function createCellPageDOM(tab) {
    const groups = [];
    let group = '';
    let first = true;
    const columnLabel = (key, column, extra = '') => `${column.tt}<font class="ex">　❙ ${d[key].tt}${extra}</font>`;
    for (const [key, column] of Object.entries(settings.ColData)) {
        if (!(column.DPS == 1 || column.HPS == 1)) continue;
        if (tab == 'tab_width' && key != 'name') {
            group += cellSliderHtml('sizeWidth' + key, columnLabel(key, column), 200, column.width);
        } else if (tab == 'tab_padding') {
            group += cellSliderHtml('sizePadding' + key, columnLabel(key, column), 10, column.padding);
        } else if (tab == 'tab_align') {
            if (!first) {
                groups.push(group);
                group = '';
            }
            group += cellAlignHtml('alignHeader', key, column, columnLabel(key, column, ' ❯ ' + d.header[lang]));
            group += cellAlignHtml('alignBody', key, column, columnLabel(key, column, ' ❯ ' + d.body[lang]));
        } else if (tab == 'tab_title') {
            if (first) group += `<li class="li_box"><table><tr><td rowspan="2" class="gIcon">${icon('priority_high')}</td><td class="gTitle">${d.caution_tt[lang]}</td></tr><tr><td class="gVal ex" style="padding-right:1.4rem; text-align:justify">${d.caution_m1[lang]}</td></tr></table></li>`;
            groups.push(group);
            group = `<li class="li_box" name="${key}"><table><tr><td rowspan="2" class="gIcon">${icon('arrow_right')}</td><td class="gTitle">${d[key].tt}</td></tr><tr><td class="gVal ac">${column.tt}</td></tr></table></li>`
                + `<li class="li_text" style="border:0"><table><tr><td rowspan="2" class="gIcon">${icon('text_fields')}</td><td style="width:100%;"><div class="inputBox"><input class="inputEff" type="text" placeholder="${d.headerText[lang]}" id="headerText_${key}"><span class="focus-border"></span></div></td><td rowspan="2" class="gIcon ft sendBtn">${icon('send')}</td></tr></table></li>`;
        }
        first = false;
    }
    groups.push(group);
    dom.scrollArea.innerHTML = groups.map((g) => `<ul class="group shadow">${g}</ul>`).join('');
    ui();
}

function cellSliderHtml(id, label, max, value) {
    return `<li id="${id}" class="li_box"><table><tr><td rowspan="2" class="gIcon">${icon('arrow_right')}</td><td class="gTitle">${label}</td><td rowspan="2" style="padding:0 1.4rem"><input class="shadow" type="range" min="0" max="${max}" value="${value}"></td></tr><tr><td class="gVal ac">${value}px</td></tr></table></li>`;
}

function cellAlignHtml(category, key, column, label) {
    return `<li id="${category}_${key}" class="radio" p="${column.p}"><table><tr><td rowspan="2" class="gIcon">${icon('arrow_right')}</td><td class="gTitle">${label}</td></tr><tr><td class="gVal ac ">${d.direction[column[category]][lang]}</td></tr></table></li>`;
}

/** 열 정렬 드롭다운 (왼쪽 · 가운데 · 오른쪽) */
function createCellPageDropDown(key, category) {
    dom.menu.innerHTML = Object.keys(d.direction).map((value) => `<li>${d.direction[value][lang]}<input type="radio" name="${category}_${key}" value="${value}"/><div class="switch ${settings.ColData[key][category] == value ? 'hover' : ''}"><div class="toggle"></div></div></li>`).join('');
    resizeDropdown();
    ui();
}

function installColorPickers() {
    jscolor.installByClassName('jscolor');
}

// ── 미리보기 ──────────────────────────────────────────────────

/** 설정 화면 위쪽 미리보기 켜기 · 끄기 */
function ctrlPreview(on) {
    const q = settings.q;
    if (on == true) {
        q.preview = 1;
        if (dom.previewArea.innerHTML == '') createDOM('preview');
        else ui();
        if (q.view24_Number == 1) toggleRaidMode(1);
    } else {
        q.preview24 = 0;
        q.preview = 0;
        dom.previewArea.innerHTML = '';
        resizeWindow(view);
    }
}

function togglePreview() {
    ctrlPreview(settings.q.preview == 1 ? 1 : 0);
}

function setPreview24Switch(on) {
    const toggle = document.getElementById('preview24');
    toggle?.querySelector('.switch').classList.toggle('hover', on);
    const label = toggle?.querySelector('td:first-child');
    if (label) label.style.color = on ? '#' + settings.Color.accent : PREVIEW_TOGGLE_OFF;
    settings.q.preview24 = on ? 1 : 0;
    if (on) view = 'preview24';
}

/** 미리보기를 24인 표로 (또는 되돌리기) 하고 다시 그린다 */
function toggleRaidMode(on) {
    setPreview24Switch(Boolean(on));
    if (settings.q.preview) {
        update(previewDPS, previewHPS);
        view = 'settings';
    } else ui();
}

/** 미리보기 아래 "24인" 스위치 */
function onPreview24Click() {
    const on = !qs('#preview24 .switch').classList.contains('hover');
    setPreview24Switch(on);
    update(previewDPS, previewHPS);
    view = 'settings';
    resizeWindow(view);
}

/** 역할 거르기 항목 아래 글자: 켠 역할 이름들 */
function duCheckMsg(flag, page, tab) {
    const filter = l[page]['tab_' + tab].inner[flag + 'filter'];
    const comma = l.msg.comma.m[lang];
    const names = ['_T', '_H', '_D', '_M', '_C'].filter((role) => settings.q[flag + role] == 1).map((role) => filter.dr[flag + role].tt[lang] + comma).join('');
    // 끝의 쉼표를 뗀다. 쉼표 길이는 언어마다 다르다 (한국어 ', ' 두 글자, 일본어 '、' · 중국어 '，' 한 글자)
    setText(`li#${flag}filter .gVal`, names.slice(0, -comma.length));
    if (settings.q.preview) {
        update(previewDPS, previewHPS);
        resizeWindow(view);
    }
}

// ── 설정 공유 ─────────────────────────────────────────────────

/** 다른 사람과 나눌 설정: 디자인 값만 (언어 · 글꼴 · 배경 그림 · 화면 동작 같은 개인 설정은 뺀다) */
const PERSONAL_KEYS = ['Lang', 'fTime', 'fTarget', 'fRPS', 'fHd', 'fBody', 'resolution', 'overlayBg', 'overlayBgImg', 'overlayBgSize', 'overlayBgRepeat', 'backupDate', 'autoHide', 'hideNotice', 'tooltips', 'toast', 'keyboard', 'preview', 'preview24', 'swap', 'hideName', 'pets', 'view24', 'view24_Number'];

function createKeys() {
    // 저장된 순서 그대로 (q · Color · Range)
    const shared = {};
    for (const group of Object.keys(settings)) {
        if (group == 'q' || group == 'Color' || group == 'Range') shared[group] = clone(settings[group]);
    }
    for (const key of PERSONAL_KEYS) delete shared.q[key];
    delete shared.Range.autoHideTime;
    return shared;
}

function applyKeys(text) {
    let obj;
    try {
        obj = JSON.parse(text);
    } catch {
        callToast(text == '' ? 'noInput' : 'notData', 500, TOAST_MS);
        return;
    }
    // 배열 · 글자는 설정이 아니다
    if (obj != null && obj[0] != null) {
        callToast('notData', 500, TOAST_MS);
        return;
    }
    for (const group of ['q', 'Color', 'Range']) {
        if (obj && obj[group]) Object.assign(settings[group], obj[group]);
    }
    removeOldSettings();
    callToast('submit', 500, TOAST_MS);
}

// ── 배경 그림 ─────────────────────────────────────────────────

const IMAGE_FILE = /(jpg|png|gif|jpeg)$/i;

function loadBackgroundImage(input) {
    const path = input.value;
    const ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
    if (!IMAGE_FILE.test(ext) && ext != '') {
        callToast('overlayBg', 500, TOAST_MS);
        return;
    }
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        settings.q.overlayBgImg = reader.result;
        showBackgroundImage(reader.result);
        if (!settings.q.overlayBg) {
            settings.q.overlayBg = 1;
            for (const sw of qsa('li#overlayBg .switch')) sw.classList.add('hover');
            for (const box of qsa('li#overlayBg input')) box.checked = true;
        }
        callToast('ok', 500, TOAST_MS);
    };
    reader.readAsDataURL(file);
}

// ── 항목 누르기 ───────────────────────────────────────────────

/** 색 선택기에서 색을 고르는 동안 (jscolor가 class 글자의 onFineChange로 부른다) */
function jsColorUpdate(picker) {
    settings.Color[picker.valueElement.id] = picker.valueElement.value;
    toggleRaidMode(settings.q.preview24);
    ui();
}

/** 켜고 끄는 항목 (열 켜기 · 끄기 포함: id가 DPS-열 · HPS-열) */
function onSwitchItem(li, id) {
    const sw = li.querySelector('.switch');
    const box = li.querySelector('input');
    const on = !sw.classList.contains('hover');
    sw.classList.toggle('hover', on);
    box.checked = on;
    if (id.indexOf('DPS-') > -1 || id.indexOf('HPS-') > -1) {
        const [flag, column] = id.split('-');
        settings.ColData[column][flag] = on ? 1 : 0;
        if (on) settings.Order[flag].push(column);
        else settings.Order[flag].splice(settings.Order[flag].indexOf(column), 1);
    } else settings.q[id] = on ? 1 : 0;

    if ((id == 'pets' || id == 'hideName' || id == 'view24') && view != 'settings') {
        if (lastCombat != null) update(lastDPS, lastHPS);
    } else if (id.indexOf('DPS_') > -1 || id.indexOf('HPS_') > -1) {
        const flag = id.slice(0, -2);
        duCheckMsg(flag, 'format', flag);
    } else if (id == 'preview') togglePreview();
    else {
        // 막대 움직임을 바꾸면 미리보기 막대가 처음부터 다시 늘어난다
        if (id == 'ani') {
            resetBarWidths();
            view = 'ani';
        }
        toggleRaidMode(settings.q.preview24);
    }
}

/** 드롭다운에서 값 하나 고르기 */
function onRadioItem(li) {
    for (const sw of qsa('li .switch', li.parentElement)) sw.classList.remove('hover');
    li.querySelector('.switch').classList.add('hover');
    const radio = li.querySelector('input[type=radio]');
    const { name, value } = radio;
    if (name.indexOf('align') > -1) {
        const [category, column] = name.split('_');
        settings.ColData[column][category] = value;
    } else settings.q[name] = value;

    const label = qsa(`li#${CSS.escape(name)} .gVal`);
    if (name == 'view24_Number') {
        for (const el of label) el.textContent = l.raid.tab_general.inner.view24_Number.msg[lang].replace('★', li.textContent);
        toggleRaidMode(settings.q.view24_Number == 1 ? 1 : 0);
    } else for (const el of label) el.textContent = li.textContent;

    if (name == 'Lang') {
        lang = settings.q.Lang;
        createDOM('page', l.Settings);
        settingsTitle(l.NAV.settings.tt[lang]);
        setText('#preview24 td:first-child', l.raid.tab_general.inner.view24_Number.tt[lang]);
    } else if (name == 'palette') runCommand('tab_graph', 'color');
    toggleRaidMode(settings.q.preview24);
}

/** 값을 고르는 항목: 드롭다운을 연다 */
function openRadioMenu(li, id) {
    openDropdown();
    if (id.indexOf('alignHeader') > -1 || id.indexOf('alignBody') > -1) {
        const [category, column] = id.split('_');
        createCellPageDropDown(column, category);
        return;
    }
    const page = li.getAttribute('p');
    let obj;
    if (id == 'palette') obj = l.Graph[settings.q.palette][id];
    else if (page.indexOf('_') > -1) {
        const [section, tab] = page.split('_');
        obj = l[section]['tab_' + tab].inner[id];
    } else obj = l[page][id];
    createDOM('dr_radio', obj, id);
}

function onItemClick(li, target) {
    if (target.tagName == 'A') return;
    const type = li.querySelector('input')?.type;
    if (type == 'checkbox') onSwitchItem(li, li.id);
    else if (type == 'radio') onRadioItem(li);
    else if (li.classList.contains('radio')) openRadioMenu(li, li.id);
    else runCommand(li.id);
}

function onTabClick(tab) {
    for (const title of qsa('.tab_title', dom.tabArea)) {
        title.classList.remove('on');
        title.style.color = TAB_TITLE_COLOR;
    }
    // 꺼지는 밑줄은 줄어드는 동안 강조색을 지닌다 (옛 코드의 인라인 색)
    for (const bar of qsa('.tab_underBar.on_bar', dom.tabArea)) {
        bar.classList.remove('on_bar');
        bar.style.background = '#' + settings.Color.accent;
    }
    tab.querySelector('.tab_title').classList.add('on');
    tab.querySelector('.tab_underBar').classList.add('on_bar');
    dom.scrollArea.scrollTop = 0;
    runCommand(tab.getAttribute('name'), tab.getAttribute('p'));
}

/** 열 순서 한 칸 옮기기 (step: -1 위, 1 아래) */
function moveColumn(li, step) {
    const neighbor = step < 0 ? li.previousElementSibling : li.nextElementSibling;
    if (neighbor) {
        if (step < 0) neighbor.before(li);
        else neighbor.after(li);
    }
    settings.Order[li.getAttribute('flag')] = [...qsa('.listBox', dom.scrollArea)].map((el) => el.id);
    animateScroll(dom.scrollArea, scrollMemory.now + step * ORDER_SCROLL_STEP, 150);
    update(previewDPS, previewHPS);
}

/** 기술 줄임말 넣기 */
function addAlias() {
    const skill = document.getElementById('in_abbOld');
    const alias = document.getElementById('in_abbNew');
    settings.Alias[skill.value] = alias.value;
    qs('ul.remove').insertAdjacentHTML('beforeend', createElement('li_remove_list', null, skill.value, alias.value));
    skill.value = '';
    alias.value = '';
    callToast('ok', 500, TOAST_MS);
}

function onAliasSubmit() {
    const skill = document.getElementById('in_abbOld')?.value;
    const alias = document.getElementById('in_abbNew')?.value;
    if (skill != '' && alias != '' && skill != undefined && alias != undefined) addAlias();
    else callToast('noInput', 500, TOAST_MS);
    ui();
}

/** 글자 넣기 (글꼴 이름 · 열 제목 · 설정 적용): 보내기 버튼이나 엔터 */
function applyTextInput(input) {
    const [category, id] = input.id.split('_');
    const value = input.value;
    if (id == 'apply') {
        applyKeys(value);
    } else if (value != '') {
        if (category.indexOf('headerText') > -1) {
            settings.ColData[id].tt = value;
            update(previewDPS, previewHPS);
        } else settings.q[id] = value;
        setText(`[name="${id}"] .gVal`, value);
        callToast('submit', 500, TOAST_MS);
        return true;
    } else callToast('noInput', 500, TOAST_MS);
    return false;
}

function onSendClick(button) {
    const input = button.parentElement.querySelector('.inputEff');
    if (applyTextInput(input)) ui();
    input.blur();
    input.value = '';
    ui();
}

function onSettingsClick(e) {
    const target = e.target;
    const removeButton = target.closest('.removeBtn');
    if (removeButton) {
        const li = removeButton.closest('li');
        delete settings.Alias[li.getAttribute('name')];
        li.remove();
    }
    if (target.closest('.gTitle.sendBtn')) onAliasSubmit();
    const sendButton = target.closest('.ft.sendBtn');
    if (sendButton) onSendClick(sendButton);
    if (target.closest('.UBtn')) moveColumn(target.closest('.listBox'), -1);
    if (target.closest('.DBtn')) moveColumn(target.closest('.listBox'), 1);
    const tab = target.closest('.tab_box');
    if (tab) onTabClick(tab);
    if (target.closest('#preview24')) onPreview24Click();
    if (target.id == 'in_share') target.select();
    if (target.closest('button')) qs('input[type=file]').click();
    // 색 칸을 누르면: 화면 키보드를 쓰면 미리보기를 두고, 아니면 미리보기를 닫아 색 선택기 자리를 만든다
    if (target.closest('.jscolor')) ctrlPreview(settings.q.keyboard ? 1 : 0);
    const li = target.closest('li');
    if (li && (dom.scrollArea.contains(li) || dom.menu.contains(li))) onItemClick(li, target);
}

/** 글자 칸에서 엔터 */
function onSettingsKeydown(e) {
    const input = e.target;
    if (e.keyCode != 13 || !input.matches('.inputEff:not(.jscolor)')) return;
    const id = input.id.split('_')[1];
    const category = input.id.split('_')[0];
    if (id == 'abbOld' || id == 'abbNew') {
        const skill = document.getElementById('in_abbOld').value;
        const alias = document.getElementById('in_abbNew').value;
        if (skill != '' && alias == '') {
            input.blur();
            document.getElementById('in_abbNew').focus();
        } else if (skill == '' && alias != '') {
            input.blur();
            document.getElementById('in_abbOld').focus();
        } else if (skill != '' && alias != '') addAlias();
        else callToast('noInput', 500, TOAST_MS);
    } else if (id.indexOf('f') > -1 || category.indexOf('headerText') > -1) {
        if (applyTextInput(input)) {
            input.blur();
            input.value = '';
        }
    } else if (id == 'apply') {
        applyKeys(input.value);
        input.blur();
        input.value = '';
    }
    ui();
}

/** 슬라이더 (Range 값, 열 너비 · 여백) */
function onSettingsInput(e) {
    const input = e.target;
    if (input.type != 'range') return;
    const li = input.closest('li');
    const id = li.id;
    const value = parseInt(input.value);
    if (id.indexOf('sizeWidth') > -1) settings.ColData[id.replace('sizeWidth', '')].width = value;
    else if (id.indexOf('sizePadding') > -1) settings.ColData[id.replace('sizePadding', '')].padding = value;
    else settings.Range[id] = value;
    li.querySelector('.gVal').innerHTML = input.value + sliderUnit(id);
    resizeWindow(view);
    ui();
}

function onSettingsChange(e) {
    if (e.target.matches('input[name=uploadFile]')) loadBackgroundImage(e.target);
}

function onSettingsFocusOut(e) {
    if (e.target.matches('.jscolor')) ctrlPreview(1);
}
