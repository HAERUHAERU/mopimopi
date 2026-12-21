// 전투 표: 데이터가 올 때마다 DPS · HPS 표(또는 24인 표)와 위쪽 요약을 그리고, 끝난 전투를 기록한다.
// 계산은 core.js(공용 코어)가 한다. 여기서는 화면에 옮긴다.
// 다른 파일이 쓰는 것: update, lastDPS · lastHPS, resetBarWidths, onCombatViewClick, onHistoryClick, toggleSwap

let lastDPS = null;
let lastHPS = null;
let firstCombat = false; // 전투 화면으로 넘어갔는지 (전투가 기록되면 다시 false)
let combatRunning = false; // 진행 중인 전투를 받았는지 (끝난 데이터는 한 번만 그린다)
let tableSuffix = ''; // 미리보기 표는 id 끝에 _P가 붙는다
let lastRendered = [null, null]; // 마지막으로 그린 [DPS, HPS] (MaxHit · MaxHeal 바꾸기 버튼이 다시 그린다)
let encounterCount = 1;
const encounters = []; // 전투 기록, 최근 것이 앞

/** 막대마다 지난 너비(%). 새로 그리는 막대는 지난 너비에서 새 너비로 늘어난다 */
let barWidths = new Map();
function resetBarWidths() {
    barWidths = new Map();
}

const BAR_ANIMATION_MS = 400;
const FLAGS = ['DPS', 'HPS'];

function onOverlayDataUpdate(e) {
    lastDPS = lastCombat;
    lastHPS = new Combatant(e, 'enchps');
    // OverlayPlugin은 진행 여부를 글자 'true' · 'false'로 보낸다
    const active = lastDPS.isActive == 'true';
    if (!active && !combatRunning) return;
    if (view != 'settings') {
        if (!firstCombat) showCombatView();
        if (!active) saveLog();
        update(lastDPS, lastHPS);
        hiddenTable();
    }
    combatRunning = active;
}

function showCombatView() {
    fadeOut('[name=notice], [name=history]');
    fadeIn('[name=main]');
    view = 'main';
    firstCombat = true;
}

/** 전투 하나를 화면에 그린다. 미리보기 기록(previewDPS · previewHPS)은 설정 화면의 미리보기 표에 그린다 */
function update(dps, hps) {
    lastRendered = [dps, hps];
    // 설정 화면은 미리보기 기록(previewDPS · previewHPS)으로 부른다: 그때만 미리보기 칸에 그린다
    tableSuffix = dps === previewDPS ? '_P' : '';
    mergePets(dps, hps, settings.q.pets != 0);
    // 헤더는 그리는 쪽에만: 미리보기 데이터는 설정 화면 미리보기의 헤더, 실제 전투는 홈 헤더 (홈 헤더에 목업 값이 남지 않게)
    const header = tableSuffix ? dom.previewArea : qs('#wrap > nav[name=main]');
    const setHeaderText = (name, text) => {
        for (const el of header.querySelectorAll(`[name=${name}]`)) el.textContent = text;
    };
    setHeaderText('target', dps.Encounter.title);
    setHeaderText('time', dps.Encounter.duration);

    const sections = tableSections(document.querySelector(`div[name=main${tableSuffix}]`));
    const you = dps.Combatant.YOU;
    if (you == null) {
        setHeaderText('rps', l.NAV.main.tt.rps[lang]);
        for (const section of sections) clearSection(section);
    } else {
        for (const el of header.querySelectorAll('[name=rps]')) el.innerHTML = summaryHtml(dps, hps);
        const raid = (dps.partys >= settings.q.view24_Number && settings.q.view24) || view == 'preview24';
        for (const section of sections) {
            const combat = section.flag == 'DPS' ? dps : hps;
            if (settings.q['view' + section.flag] != 1) clearSection(section);
            else if (raid) renderRaid(section, combat);
            else renderTable(section, combat);
        }
    }
    ui();
}

function mergePets(dps, hps, merge) {
    dps.summonerMerge = merge;
    hps.summonerMerge = merge;
    if (merge) {
        dps.AttachPets();
        hps.AttachPets();
    } else {
        dps.DetachPets();
        hps.DetachPets();
    }
    // 합산 여부는 AttachPets · DetachPets가 encdps · enchps에 넣는다
    dps.resort('encdps', 1);
    hps.resort('enchps', 1);
}

/** 위쪽 요약 줄: Total DPS · HPS, 내 DPS · HPS, 순위, 가장 센 공격(MaxHit) 또는 회복(MaxHeal) */
/** DPS · HPS 숫자: 표의 DPS 열과 같은 소수 자릿수 설정 */
const rateText = (value) => addComma(value, null, settings.q.ns * settings.q.dpsType);

function summaryHtml(dps, hps) {
    const myDps = dps.Combatant.YOU;
    const myHps = hps.Combatant.YOU;
    const q = settings.q;
    // MaxHit 글자에서 작은 글씨(font.ex) 태그를 앞에서부터 한 쌍씩 뺀다
    const plain = (html) => html.replace('<font class="ex">', '').replace('</font>', '');
    const max = q.swap == 0
        ? '<span name="swapBtn">MaxHit </span>' + plain(addData('maxhit', null, myDps))
        : '<span name="swapBtn">MaxHeal </span>' + plain(addData('maxheal', null, myHps));
    let html = '';
    if (q.act_rd) html += 'Total DPS ' + rateText(dps.Encounter.ENCDPS) + '　';
    if (q.act_rh) html += 'Total HPS ' + rateText(hps.Encounter.ENCHPS) + '　';
    if (q.act_md) html += 'My DPS ' + rateText(myDps.encdps) + '　';
    if (q.act_mh) html += 'My HPS ' + rateText(myHps.enchps) + '　';
    if (q.act_rank) html += 'Rank ' + parseInt(myDps.rank + 1) + '/' + parseInt(myHps.rank + 1) + '/' + dps.partys + '　';
    if (q.act_max) html += plain(max);
    return html;
}

/** MaxHit ↔ MaxHeal 바꾸기 (요약 줄의 글자를 누르면) */
function toggleSwap() {
    settings.q.swap = settings.q.swap == 0 ? 1 : 0;
    saveSettings();
    update(...lastRendered);
}

// ── 표 영역 ───────────────────────────────────────────────────
// 표 하나 = 헤더(#DPSHeader > #DPSoldHeader > table) + 본문(#DPSBody > #DPSoldBody > 줄들).
// 줄은 이름마다 하나를 계속 다시 쓴다 (매번 새로 만들지 않는다)

const sectionsByContainer = new WeakMap();

/** 표 영역의 DPS · HPS 두 칸 (처음이면 만든다). 설정의 표 순서대로 놓는다 */
function tableSections(container) {
    if (!container) return [];
    let sections = sectionsByContainer.get(container);
    if (!sections) {
        sections = FLAGS.map(createSection);
        sectionsByContainer.set(container, sections);
    }
    const ordered = settings.q.tableOrder == 1 ? sections : [...sections].reverse();
    const elements = ordered.flatMap((s) => [s.header, s.body]);
    if (elements.some((el, i) => container.children[i] !== el)) container.replaceChildren(...elements);
    return sections;
}

function createSection(flag) {
    const div = (id) => {
        const el = document.createElement('div');
        el.id = id + tableSuffix;
        return el;
    };
    const section = { flag, header: div(flag + 'Header'), oldHeader: div(flag + 'oldHeader'), body: div(flag + 'Body'), oldBody: div(flag + 'oldBody'), rows: new Map(), rowLayout: '', headerHtml: '' };
    section.header.append(section.oldHeader);
    section.body.append(section.oldBody);
    return section;
}

/** 표를 비운다 (그 표를 보지 않거나, 내 캐릭터가 없을 때) */
function clearSection(section) {
    setHeader(section, '');
    section.rows.clear();
    section.oldBody.replaceChildren();
    section.body.replaceChildren(section.oldBody);
    section.body.style.height = '';
}

function setHeader(section, html) {
    if (section.headerHtml === html) return;
    section.headerHtml = html;
    section.oldHeader.innerHTML = html;
}

/** 표에 넣을 사람: 소환수 합치기면 소환수(AVA)는 빼고, 설정에서 고른 역할만 */
function isListed(flag, p) {
    if (isHiddenPet(p)) return false;
    const q = settings.q;
    return (q[flag + '_T'] == 1 && p.role == 'Tanker')
        || (q[flag + '_H'] == 1 && p.role == 'Healer')
        || (q[flag + '_D'] == 1 && p.role == 'DPS')
        || (q[flag + '_C'] == 1 && p.Job == 'CBO')
        || (q[flag + '_M'] == 1 && (p.role == 'Crafter' || p.role == 'Gathering'));
}

const isHiddenPet = (p) => (settings.q.pets == 1 && p.Job == 'AVA') || p.Class == '';

/** 줄 id로 쓰는 이름: 빈칸 · 괄호 하나씩 · 작은따옴표를 뺀다 ("Eos (YOU)" → "EosYOU") */
const rowId = (p) => p.name.replace(/ /g, '').replace('(', '').replace(')', '').replace(/'/g, '_');

/** 일반 표: 헤더, 사람마다 한 줄, 본문 높이(설정한 줄 수까지) */
function renderTable(section, combat) {
    const { flag } = section;
    const order = settings.Order[flag];
    const columns = order.filter((n) => settings.ColData[n][flag] == true);
    const bars = flag == 'DPS' ? ['pet'].filter(() => settings.q.bar_pet == 1) : ['oh', 'ds', 'pet'].filter((b) => settings.q['bar_' + b] == 1);
    const layout = columns.join() + '|' + bars.join();
    if (section.rowLayout !== layout) {
        section.rowLayout = layout;
        section.rows.clear();
        section.oldBody.replaceChildren();
    }
    if (section.body.firstChild !== section.oldBody || section.body.childNodes.length !== 1) section.body.replaceChildren(section.oldBody);

    const limit = settings.Range['size' + flag + 'Table'];
    let index = 0;
    const seen = new Set();
    for (const p of Object.values(combat.persons)) {
        if (!isListed(flag, p)) continue;
        let row = section.rows.get(p.name);
        if (!row) {
            row = createRow(columns, bars);
            section.rows.set(p.name, row);
        }
        seen.add(p.name);
        fillRow(row, p, columns);
        const at = section.oldBody.children[index];
        if (at !== row.wrap) section.oldBody.insertBefore(row.wrap, at ?? null);
        index++;
    }
    for (const [name, row] of section.rows) {
        if (seen.has(name)) continue;
        row.wrap.remove();
        section.rows.delete(name);
    }
    // 줄 높이는 화면 픽셀에 맞춘 값 (theme.js rowPitch)
    const shown = Math.min(index, limit);
    section.body.style.height = shown ? rowPitch() * shown + 'px' : '';
    // 줄이 하나도 없으면 헤더도 비운다
    setHeader(section, shown ? headerHtml(order) : '');
    updateBarWidths(section, combat);
}

function headerHtml(order) {
    const cells = order.map((n) => `<td class="${n} cell">${settings.ColData[n].tt}</td>`).join('');
    return `<table class="tableHeader"><tbody><tr>${cells}</tr></tbody></table>`;
}

/** 줄 하나: 글자 표, 막대(.bar), 작은 막대 묶음(.mini: 소환수 · 보호막 · 넘친 회복), 줄 배경 */
function createRow(columns, bars) {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<table class="tableBody"><tbody><tr>${columns.map(() => '<td></td>').join('')}</tr></tbody></table>`
        + `<div class="bar"></div><div class="mini">${bars.map((b) => `<div class="${b}"></div>`).join('')}</div><div class="barBg"></div>`;
    const [table, bar, mini] = wrap.children;
    return { wrap, cells: [...table.rows[0].cells], html: [], bar, mini, pieces: Object.fromEntries([...mini.children].map((el) => [el.className, el])) };
}

function fillRow(row, p, columns) {
    const id = rowId(p);
    const className = (p.Job == 'AVA' || p.Job == 'CBO') && id.indexOf('YOU') > -1 ? 'tableWrap myPet' : 'tableWrap';
    if (row.wrap.id !== id) row.wrap.id = id;
    if (row.wrap.className !== className) row.wrap.className = className;
    columns.forEach((n, i) => {
        const td = row.cells[i];
        const html = addData(n, p[n], p);
        if (row.html[i] !== html) {
            row.html[i] = html;
            td.innerHTML = html;
        }
        // 이름 숨기기(.hidden)는 새로 그릴 때마다 풀린다
        if (td.className !== n + ' cell') td.className = n + ' cell';
    });
}

// ── 막대 ──────────────────────────────────────────────────────

/** 막대: 사람마다 (역할을 걸러 표에 없는 사람도 지난 너비는 기억한다) */
function updateBarWidths(section, combat) {
    for (const p of Object.values(combat.persons)) {
        if (!isHiddenPet(p)) drawBars(section.rows.get(p.name), section.flag, p, p.parent.maxdamage);
    }
}

function drawBars(row, flag, p, maxDamage) {
    const id = rowId(p);
    const percent = (part, whole) => Math.min(100, parseInt((part / whole) * 100));
    const width = parseInt(((flag == 'DPS' ? p.mergedDamage : p.mergedHealed) / maxDamage) * 100);
    drawBar(row && row.bar, id + 'bar' + flag, width, barBackground(p.Class, p.role, id));
    if (row) row.mini.style.width = Number.isNaN(width) ? '' : width + '%';

    const pieces = [];
    if (settings.q.pets == 1) {
        const petAmount = flag == 'DPS' ? p.mergedDamage - p.damage : parseInt(p.mergedEffHealed - p.effHealed);
        pieces.push(['pet', percent(petAmount, maxDamage)]);
    }
    if (flag == 'HPS') pieces.push(['ds', percent(p.mergedDamageShield, p.mergedHealed)], ['oh', percent(p.mergedOverHeal, p.mergedHealed)]);
    for (const [name, w] of pieces) drawBar(row && row.pieces[name], id + name + flag, w, barBackground(name, undefined, id));
    if (row) clearUndrawnPieces(row, pieces);
}

/** 이번에 안 그린 작은 막대는 새로 만든 칸처럼 비운다 (옛 코드는 줄을 매번 새로 만들었다) */
function clearUndrawnPieces(row, drawn) {
    for (const [name, el] of Object.entries(row.pieces)) {
        if (drawn.some(([n]) => n == name) || !el.style.cssText) continue;
        el.getAnimations().forEach((a) => a.cancel());
        el.removeAttribute('style');
    }
}

/**
 * 막대 하나를 지난 너비에서 새 너비로 (설정 화면에서는 바로).
 * 너비를 못 구하면(0으로 나눔) 0으로 둔다
 */
function drawBar(el, key, width, background) {
    const previous = barWidths.get(key);
    barWidths.set(key, width);
    if (!el) return;
    if (el.style.background !== background) el.style.background = background;
    const from = previous === undefined || Number.isNaN(previous) || Number.isNaN(width) ? 0 : parseInt(previous);
    const to = Number.isNaN(width) ? from : width;
    el.style.width = to + '%';
    if (settings.q.ani == 1 && view != 'settings' && from !== to)
        el.animate([{ width: from + '%' }, { width: to + '%' }], { duration: BAR_ANIMATION_MS, easing: SWING });
}

function barBackground(job, role, id) {
    const color = graphColor(job, role, id);
    return settings.q.gradient == 1 ? `-webkit-linear-gradient(${settings.q.direction}, rgba(0,0,0,0),${color})` : color;
}

// 저장된 색이 없는 코드(알 수 없음 등)는 HaeruBoard 색
function colorOf(key) {
    if (settings.Color[key] != undefined) return '#' + settings.Color[key];
    return HaeruCore.color(key) || '#757575';
}

const BAR_PIECES = ['ds', 'oh', 'pet'];

/** 막대 색: 팔레트(직업 · 역할 · 나와 남)에 따라. 내 막대 색을 따로 쓰면 내 줄은 그 색 */
function graphColor(job, role, id) {
    const isMine = id.indexOf('YOU') > -1;
    switch (settings.q.palette) {
        case 'job':
            if (settings.q.myColorUse == 1 && isMine && !BAR_PIECES.includes(job)) return '#' + settings.Color.myColor;
            return colorOf(job);
        case 'role':
            if (settings.q.myColorUse == 1 && isMine && !BAR_PIECES.includes(job)) return '#' + settings.Color.myColor;
            if (role == null || job == 'LMB') return colorOf(job);
            return colorOf(role);
        case 'meYou':
            if ([...BAR_PIECES, 'LMB', 'CBO'].includes(job)) return colorOf(job);
            return '#' + (id == 'YOU' ? settings.Color.YOU : settings.Color.Other);
    }
}

// ── 24인 표 ───────────────────────────────────────────────────

/** 24인 표: 한 줄에 설정한 칸 수만큼 사람 칸을 놓는다 (매번 새로 그린다) */
function renderRaid(section, combat) {
    const { flag } = section;
    setHeader(section, '');
    const perRow = Number(settings.Range.size24TableSlice);
    const cells = Object.values(combat.persons).filter((p) => isListed(flag, p)).map((p) => raidCellHtml(flag, p));
    let html = '';
    for (let i = 0; i < cells.length; i += perRow) html += `<div class="rRow">${cells.slice(i, i + perRow).join('')}</div>`;
    if (cells.length === 0) html = '<div class="rRow"></div>';
    section.body.innerHTML = html;
    section.body.style.height = '';
}

function raidCellHtml(flag, p) {
    const id = rowId(p);
    const key = 'enc' + flag.toLowerCase();
    return `<table id="${id}" class="rCell"><tbody><tr><td rowspan="2" class="rIdx" style="background:${graphColor(p.Class, p.role, id)}"></td>`
        + `<td class="rIcon">${addData('Class', p.Class, p)}</td><td class="rName">${addData('name', p.name, p)}</td></tr>`
        + `<tr><td colspan="2" class="rData">${addData(key, p[key], p)}</td></tr></tbody></table>`;
}

// ── 칸 글자 ───────────────────────────────────────────────────

/** 이름 줄이기: 1 그대로, 2 "이름 성.", 3 "이. 성", 4 "이. 성." */
function printName(name) {
    const [first, last] = name.split(' ');
    if (last === undefined) return name;
    switch (Number(settings.q.cnt)) {
        case 1: return name;
        case 2: return first + ' ' + last.substr(0, 1) + '.';
        case 3: return first.substr(0, 1) + '. ' + last;
        default: return first.substr(0, 1) + '. ' + last.substr(0, 1) + '.';
    }
}

/** "소환수 (주인)" 꼴이면 괄호 안 주인 이름을 줄인다. 주인이 나(YOU)면 내 이름으로 */
function cutName(name) {
    if (name.indexOf('(') < 0) return printName(name);
    const [pet, rest] = name.split('(');
    const owner = rest.substr(0, rest.length - 1);
    if (myName == '') myName = 'YOU';
    if (settings.q.myName == false && owner == 'YOU') return pet + ' (' + printName(myName) + ')';
    return pet + ' (' + printName(owner) + ')';
}

function petName(job, name) {
    if (job == 'CBO') return d.CBO.tt[lang] + ' (YOU)';
    return name.split('(')[0] + '(YOU)';
}

function nameText(a, p) {
    const q = settings.q;
    const myPet = p.petOwner == myName || p.petOwner == 'YOU';
    if (q.hideName == false) {
        if (a == 'YOU' && q.myName == false) return myName != '' ? cutName(myName) : a;
        if (myPet && p.petOwner != '' && q.myName == true) return petName(p.Job, a);
        return cutName(a);
    }
    // 이름 숨기기: 나 · 내 소환수 · 리미트 브레이크만 보인다
    if (a == 'YOU') return a;
    if (myPet && myName != '') return petName(p.Job, a);
    return p.Job == 'LMB' ? d.LMB.tt[lang] : '';
}

const RATE_COLUMNS = ['dps', 'mergedLast10DPS', 'mergedLast30DPS', 'mergedLast60DPS', 'mergedLast180DPS', 'encdps', 'enchps'];
const AMOUNT_COLUMNS = ['mergedDamage', 'mergedSwings', 'mergedHits', 'mergedDirectHitCount', 'mergedCrithits', 'mergedCritDirectHitCount', 'mergedMisses', 'hitfailed',
    'mergedDamagetaken', 'mergedHealstaken', 'mergedHealed', 'mergedEffHealed', 'mergedDamageShield', 'mergedOverHeal', 'mergedHeals', 'mergedCritheals', 'mergedCures',
    'mergedAbsorbHeal', 'powerheal', 'deaths'];

/** 칸 하나의 HTML. a: 값, p: 사람 */
function addData(colName, a, p) {
    const q = settings.q;
    if (colName == 'Class') return a != undefined ? '<img src="' + HaeruCore.iconSrc(p.Job) + '"/>' : '';
    if (colName == 'name') return (q.rank == 1 ? p.rank + 1 + '. ' : '') + nameText(a, p);
    if (colName == 'duration' || colName == 'EncounterDuration') return a;
    if (colName == 'ParryPct' || colName == 'BlockPct') return addComma(a) + '<font class="ex">%</font>';
    if (RATE_COLUMNS.includes(colName)) {
        if (a == 'Infinity') return '∞';
        return addComma(a, a >= 10000 && q.unit == 1 ? 1000 : null, q.ns * q.dpsType);
    }
    if (AMOUNT_COLUMNS.includes(colName)) {
        if (a >= 1000000 && q.unit == 1) return addComma(a, 1000000, q.ns * q.dmgType);
        if (a >= 10000 && q.unit == 1) return addComma(a, 1000, q.ns * q.dmgType);
        return addComma(a);
    }
    if (colName == 'maxhit' || colName == 'maxheal') return maxHitText(colName, p);
    return addComma(a, null, q.ns * q.perType) + '<font class="ex">%</font>';
}

/** 가장 센 공격 · 회복: 기술 이름(줄임말 설정 적용)과 값을 설정한 모양으로 */
function maxHitText(colName, p) {
    const q = settings.q;
    const value = p['merged' + colName + 'val'];
    const skill = p['merged' + colName + 'str'];
    const unit = p['merged' + colName + 'unit'];
    const abb = Object.prototype.hasOwnProperty.call(settings.Alias, skill) ? settings.Alias[skill] : skill;
    let data;
    if (unit == 'K') data = addComma(value, 1000, q.ns * q.dmgType);
    else if (unit == 'M') data = addComma(value, 1000000, q.ns * q.dmgType);
    else if (value >= 1000 && q.max_unit == 1) data = addComma(value, 1000, q.ns * q.dmgType);
    else data = addComma(value);
    switch (Number(q.mhh)) {
        case 1: return '<font class="ex">' + abb + ' ' + q.mhh_unit + ' </font>' + data;
        case 2: return data + '<font class="ex"> ' + q.mhh_unit + ' ' + abb + '</font>';
        case 3: return abb;
        default: return data;
    }
}

/** 숫자 글자: divisor로 나누고(k · M 단위) 소수 decimals자리, 설정한 소수점 · 천 단위 구분 기호 */
function addComma(num, divisor, decimals) {
    if (num == 'NaN' || num == undefined || num == Infinity || num == '--') return 0;
    divisor = divisor ?? 1;
    let text = HaeruCore.fixed(num / divisor, decimals ?? 0).toString();
    text = text.replace('.', settings.q.ds == '_' ? ' ' : settings.q.ds);
    const group = settings.q.gs == 0 ? '' : settings.q.gs == '_' ? ' ' : settings.q.gs;
    text = text.replace(/\B(?=(\d{3})+(?!\d))/g, group);
    if (divisor == 1000) return text + '<font class="ex">k</font>';
    if (divisor == 1000000) return text + '<font class="ex">M</font>';
    return text;
}

/** 끝난 전투에서 직업 아이콘을 누르면 그 줄 이름을 숨기거나 보인다 */
function onCombatViewClick(cell) {
    const nameCell = cell.parentElement.querySelector(cell.classList.contains('rIcon') ? '.rName' : '.name');
    if (nameCell) nameCell.classList.toggle('hidden');
}

// ── 전투 기록 ─────────────────────────────────────────────────

function saveLog() {
    if (lastDPS == null || String(lastCombat.isActive) != 'false') return;
    encounters.unshift({ lastDPS, lastHPS, combatKey: lastCombat.combatKey });
    if (encounters.length >= 2 && encounters[1].combatKey == lastDPS.combatKey) encounters.shift();
    else addHistoryRow();
}

const EYE_ICON = './images/menu/eye.svg';

function addHistoryRow() {
    const body = document.getElementById('HISTORYBody');
    for (const td of qsa('#HISTORYBody td#viewIcon')) td.innerHTML = '';

    const myDps = lastDPS.persons.YOU;
    const myHps = lastHPS.persons.YOU;
    const title = lastDPS.title != 'Encounter' ? lastDPS.title : 'No Data';
    const row = document.createElement('div');
    row.className = 'tableWrap';
    row.innerHTML = `<table id="${lastDPS.combatKey}" class="tableBody"><tbody><tr>`
        + `<td class="cell_5" id="viewIcon"><img src="${EYE_ICON}" style="width:1.5rem"/></td>`
        + `<td class="cell_1">${title}<span class="ex"> / ${lastDPS.zone}</span></td>`
        + `<td class="cell_5">${lastDPS.Encounter.duration}</td>`
        + `<td class="cell_6">${rateText(lastDPS.Encounter.ENCDPS)}</td>`
        + `<td class="cell_6">${rateText(lastHPS.Encounter.ENCHPS)}</td>`
        + `<td class="cell_6 ac">${myDps != null ? rateText(myDps.ENCDPS) : 'No Data'}</td>`
        + `<td class="cell_6 ac">${myHps != null ? rateText(myHps.ENCHPS) : 'No Data'}</td>`
        + '<td class="cell_5" id="CNT"></td></tr></tbody></table><div class="barBg"></div>';
    row.querySelector('#CNT').textContent = encounterCountText();
    // 기록 줄은 모두 id가 HISTORYoldBody이다 (옛 구조 그대로). 새 줄은 맨 위에
    row.id = 'HISTORYoldBody';
    body.insertBefore(row, body.querySelector('#HISTORYoldBody'));

    firstCombat = false;
    hiddenTable();
}

/** 같은 지역에서 이어서 몇 번째 전투인지 */
function encounterCountText() {
    if (encounters.length == 1) return 1;
    if (encounters[0].lastDPS.Encounter.CurrentZoneName == encounters[1].lastDPS.Encounter.CurrentZoneName) {
        encounterCount++;
        return addComma(parseInt(encounterCount));
    }
    encounterCount = 1;
    return encounterCount;
}

/** 전투 기록 한 줄을 누르면 그 전투를 표에 다시 보여 준다 */
function onHistoryClick(row) {
    for (const td of qsa('#HISTORYBody td#viewIcon')) td.innerHTML = '';
    const key = row.querySelector('table').id;
    const entry = encounters.find((e) => e.combatKey == key);
    if (!entry) return;
    lastDPS = entry.lastDPS;
    lastHPS = entry.lastHPS;
    row.querySelector('#viewIcon').innerHTML = `<img src="${EYE_ICON}" style="width:${rem(settings.Range.sizeBodyIcon)}"/>`;
    update(lastDPS, lastHPS);
    runCommand('Back', 'main');
}
