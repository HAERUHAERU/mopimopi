// 디자인 설정을 화면에 입힌다 (ui).
// 옛 코드는 부를 때마다 요소 수백 개에 인라인 스타일을 다시 썼다. 지금은 설정 값으로 스타일시트 하나를 만들어
// 글자가 바뀌었을 때만 갈아 끼운다. 규칙마다 !important를 붙여 옛 인라인 스타일처럼 mopimopi.css보다 앞선다.
// 규칙 순서와 선택자는 옛 ui()의 순서 그대로다 (뒤 규칙이 앞 규칙을 덮는 곳이 있다)

const themeStyle = document.head.appendChild(document.createElement('style'));
let themeCss = '';
let htmlStyleKey = '';

/** 디자인 설정 전부를 다시 입힌다 (스타일시트는 resizeWindow가 갈아 끼운다) */
function ui() {
    applyPageStyle();
    const q = settings.q;
    for (const name of ['Capture', 'RequestEnd', 'History']) fadeToggle(`nav[name=main] div[name=${name}]`, q['btn_' + name]);
    fadeToggle('[name=ACT_2line]', q.act == 2);
    fadeToggle('[name=ACT_1line]', q.act != 2);
    if (q.preview24) for (const td of qsa('#preview24 td:first-child')) td.style.color = '#' + settings.Color.accent;
    sizePreviewTables();
    resizeWindow(view);
}

/** 설정 값으로 스타일시트를 만들어, 바뀌었으면 갈아 끼운다 */
function updateThemeStyle() {
    const css = themeRules().join('\n');
    if (css === themeCss) return;
    themeCss = css;
    themeStyle.textContent = css;
}

/** 화면 전체 글자 크기(해상도)와 배경 그림 */
function applyPageStyle() {
    const q = settings.q;
    const image = q.overlayBg ? q.overlayBgImg : '';
    const key = [q.resolution, image, q.overlayBgSize, q.overlayBgRepeat].join('\n');
    if (key === htmlStyleKey) return;
    htmlStyleKey = key;
    const style = document.documentElement.style;
    style.fontSize = q.resolution;
    style.backgroundImage = 'url(' + image + ')';
    style.backgroundSize = q.overlayBgSize;
    style.backgroundRepeat = q.overlayBgRepeat;
}

/** 배경 그림을 고르면 바로 보인다 (다음 ui()에서 크기 · 반복 설정이 다시 붙는다) */
function showBackgroundImage(dataUrl) {
    htmlStyleKey = '';
    document.documentElement.style.background = 'url(' + dataUrl + ')';
}

/**
 * 설정 단위(1 = 0.1rem) 길이를 화면 픽셀에 맞춘 CSS px.
 * 줄 높이 · 줄 사이 선을 이렇게 맞춰 두면 해상도 · Windows 배율이 소수점이어도 모든 줄의 선 굵기가 같다 (공용 코어 snapRem)
 */
const snapUnits = (value) => HaeruCore.snapRem(parseFloat(value) / 10);
const snapLength = (value) => snapUnits(value) + 'px';

/** 일반 표 한 줄이 차지하는 높이(CSS px): 줄 + 아래 선 */
const rowPitch = () => snapUnits(settings.Range.sizeBody) + snapUnits(settings.Range.sizeLine);

/** 설정 화면 미리보기 표 높이: 줄 수만큼, 설정한 줄 수까지 */
function sizePreviewTables() {
    const q = settings.q;
    if (q.preview24 || q.view24_Number == 1 || view != 'settings') return;
    for (const flag of ['DPS', 'HPS']) {
        const body = document.getElementById(flag + 'Body_P');
        const rows = document.getElementById(flag + 'oldBody_P');
        if (!body || !rows) continue;
        const limit = settings.Range['size' + flag + 'Table'];
        body.style.height = rowPitch() * Math.min(limit, rows.childElementCount) + 'px';
    }
}

/** 규칙 하나. declarations: { 속성: 값 } 또는 [[속성, 값], ...] (같은 속성을 두 번 쓸 때: 뒤 값이 틀리면 앞 값이 남는다) */
function cssRule(selector, declarations) {
    const list = Array.isArray(declarations) ? declarations : Object.entries(declarations);
    return `${selector}{${list.map(([name, value]) => `${name}:${value} !important`).join(';')}}`;
}

function themeRules() {
    const q = settings.q;
    const R = settings.Range;
    const C = settings.Color;
    const rules = [];
    const add = (selector, declarations) => rules.push(cssRule(selector, declarations));
    const accent = '#' + C.accent;
    /** 색 + 투명도 설정(0~100) → rgba */
    const alpha = (colorKey, rangeKey) => oHexColor(C[colorKey], parseFloat(R[rangeKey] / 100));
    const corners = (prefix, size, which = ['TL', 'TR', 'BL', 'BR']) => Object.fromEntries(which.map((c) => [CORNER[c], rem(q[prefix + c] * size)]));
    const italic = (on) => (on ? 'italic' : 'normal');
    // 굵게를 끄면 옛 코드는 인라인 값을 지웠다 → 물려받는 값
    const weight = (on) => (on ? 'bold' : 'inherit');
    const line = (size, colorKey, rangeKey) => `${rem(size)} solid ${alpha(colorKey, rangeKey)}`;
    // 줄 아래 선: border 대신 아래 여백에 그린다. 브라우저가 얇은 border를 다시 반올림해 줄 높이가 소수점 화면 픽셀로 돌아가는 것을 막는다
    const bottomLine = (background) => {
        const width = snapLength(R.sizeLine);
        const color = alpha('tableLine', 'tableLine');
        return { 'padding-bottom': width, background: `linear-gradient(${color}, ${color}) bottom / 100% ${width} no-repeat${background ? ', ' + background : ''}` };
    };

    add('.ac, .tab_title.on, nav[name=settings] i, input[type="range"]', { color: accent });
    add('.on_bar, .focus-border, .toggle', { background: accent });
    add('.switch', { 'border-color': accent });

    // 위쪽 막대(nav)
    add('nav[name=main], nav[name=history]', [['background', navBackground()], ['color', alpha('accent', 'accent')], ['height', rem(R.sizeNav)],
        ['background-size', `${rem(R.sizePattern)} ${rem(R.sizePattern)}`], ['background-repeat', 'repeat']]);
    if (R.navBg != 100) add('.btn_wrap', { background: 'transparent' });
    if (R.edge != 0) {
        add('nav[name=main], nav[name=history]', { border: `${rem(R.sizeEdge)} ${q.edgeType} ${alpha('edge', 'edge')}` });
        add('nav[name=main] .btn_wrap, nav[name=history] .btn_wrap', { right: rem(R.sizeEdge), top: rem(R.sizeEdge) });
        add('.previewArea nav[name=main] .btn_wrap', { right: '0', top: '0' });
    }
    add('nav[name=main] div[name=More]', corners('rd_nav', R.sizeRadius, ['TR', 'BR']));
    add('nav[name=main], nav[name=history]', corners('rd_nav', R.sizeRadius));

    // 표 모서리: 1 헤더만, 2 줄 배경만, 3 둘 다
    const left = corners('rd_table', R.sizeRadiusTable, ['TL', 'BL']);
    const right = corners('rd_table', R.sizeRadiusTable, ['TR', 'BR']);
    if (q.applyScope == 1) {
        add('.tableHeader td:first-child', left);
        add('.tableHeader td:last-child', right);
    } else if (q.applyScope == 2) {
        add('.barBg', left);
        add('.barBg', right);
    } else {
        add('.tableHeader td:first-child, .barBg', left);
        add('.tableHeader td:last-child, .barBg', right);
    }
    add('.bar, .mini div', corners('rd_graph', R.sizeRadiusGraph));
    add('nav[name=main] i, nav[name=history] i', { color: alpha('accent', 'navIcon'), 'font-size': rem(R.sizeIcon) });

    // 시간 · 대상 · 요약 줄
    add('[name=time]', [['color', alpha('accent', 'navTime')], ['font-family', `'${q.fTime}', 'DS-Digital', 'sans-serif'`], ['font-size', rem(R.sizeTime)], ['font-style', italic(q.time_italic)],
        ...(R.navTime == 0 ? [['padding-left', '0'], ['font-size', '0']] : [['padding-left', '1rem'], ['font-size', rem(R.time)]])]);
    add('[name=target]', { color: alpha('target', 'target'), 'font-family': `'${q.fTarget}', 'Segoe UI', 'sans-serif'`, 'font-size': rem(R.sizeTarget), 'font-style': italic(q.target_italic) });
    add('[name=rps]', { color: alpha('rps', 'rps'), 'font-family': `'${q.fRPS}', 'Roboto Condensed', 'Segoe UI', 'sans-serif'`, 'font-size': rem(R.sizeRPS), 'font-style': italic(q.rps_italic) });
    if (q.act == 2) {
        add('[name=ACT_2line] [name=target]', { 'padding-bottom': rem(R.sizeGap), 'vertical-align': 'bottom' });
        add('[name=ACT_2line] [name=rps]', { 'padding-top': rem(R.sizeGap), 'vertical-align': 'top' });
    } else {
        add('[name=ACT_1line] [name=target]', { 'padding-bottom': '0', 'vertical-align': 'middle' });
        add('[name=ACT_1line] [name=rps]', { 'padding-top': '0', 'vertical-align': 'middle' });
    }
    add('[name=target]', R.target == 0 ? { 'padding-left': '0', 'font-size': '0' } : { 'padding-left': '1rem', 'font-size': rem(R.sizeTarget) });

    // 표 글자: 남 → 나(내 소환수 줄 포함). 글자 테두리는 남 · 나 색이 따로
    const textShadow = (colorKey) => {
        const c = '#' + C[colorKey];
        return q.borderTextType == 'outline' ? `-.1rem 0 ${c}, 0 .1rem ${c}, .1rem 0 ${c}, 0 -.1rem ${c}` : `0 0 .3rem ${c}`;
    };
    const bodyFont = `'${q.fBody}', 'Segoe UI', 'sans-serif'`;
    add('.tableBody td', { color: '#' + C.tableOther, opacity: parseFloat(R.tableOther / 100), 'font-family': bodyFont, 'font-weight': weight(q.boldOther), 'font-size': rem(R.sizeBodyText), 'text-shadow': textShadow('tableBorderOther') });
    add('.tableBody td .ex', { color: '#' + C.tableExOther, opacity: parseFloat(R.tableOther / 100), 'text-shadow': textShadow('tableBorderOther') });
    add('#YOU .tableBody td, .myPet .tableBody td', { color: '#' + C.tableYOU, opacity: parseFloat(R.tableYOU / 100), 'font-family': bodyFont, 'font-weight': weight(q.boldYOU), 'font-size': rem(R.sizeBodyText), 'text-shadow': textShadow('tableBorderYOU') });
    add('#YOU .tableBody td .ex', { color: '#' + C.tableExYOU, opacity: parseFloat(R.tableYOU / 100), 'text-shadow': textShadow('tableBorderYOU') });

    // 24인 표 (글자 테두리는 남 · 나 모두 내 색: 옛 코드 그대로)
    const bodyItalic = italic(q.body_italic);
    add(':not(#YOU).rCell', { ...bottomLine(alpha('view24BgOther', 'view24BgOther')), 'border-bottom': '0', height: snapLength(R.size24TableHeight) });
    add('#YOU.rCell', { ...bottomLine(alpha('view24BgYOU', 'view24BgYOU')), 'border-bottom': '0', height: snapLength(R.size24TableHeight) });
    add(':not(#YOU).rCell td', { 'font-weight': weight(q.boldOther), color: '#' + C.view24TableOther, opacity: parseFloat(R.view24TableOther / 100), 'font-family': bodyFont, 'font-style': bodyItalic, 'font-size': rem(R.size24BodyText), 'text-shadow': textShadow('tableBorderYOU') });
    add('#YOU.rCell td', { 'font-weight': weight(q.boldYOU), color: '#' + C.view24TableYOU, opacity: parseFloat(R.view24TableYOU / 100), 'font-family': bodyFont, 'font-style': bodyItalic, 'text-shadow': textShadow('tableBorderYOU') });
    add(':not(#YOU).rCell td.rName, #YOU.rCell td.rName', { 'font-size': rem(R.size24BodyNameText) });
    add(':not(#YOU).rCell td.rData, #YOU.rCell td.rData', { 'font-size': rem(R.size24BodyDataText) });
    add('.rRow:first-child .rCell', { 'border-top': line(R.sizeLine, 'tableLine', 'tableLine') });
    add('.rRow .rCell:last-child', { 'border-right': line(R.sizeLine, 'tableLine', 'tableLine') });
    add(':not(#YOU).rCell td.rIdx, #YOU.rCell td.rIdx', { width: rem(R.size24TableIdxWd), opacity: parseFloat(R.bar / 100) });
    add('.rIcon, .rIcon img', { width: rem(R.size24BodyIcon) });

    // 일반 표
    add('.Class img', { width: rem(R.sizeBodyIcon) });
    add('.tableBody td .ex', { 'font-size': rem(R.sizeBodyText - 1) });
    add('.tableHeader', { margin: `${rem(R.sizeHdGap)} 0` });
    add('.tableHeader td', { background: alpha('tableHd', 'tableHd'), color: alpha('tableHdText', 'tableHdText'), 'font-family': `'${q.fHd}', 'Roboto Condensed', 'sans-serif'`, height: rem(R.sizeHd), 'font-size': rem(R.sizeHdText) });
    add('.barBg', { background: alpha('tableBg', 'tableBg') });
    add('.tableBody td:not(:last-child)', { 'border-right': line(R.sizeLineVer, 'tableLineVer', 'tableLineVer') });
    add('.tableHeader td:not(:last-child)', { 'border-right': line(R.sizeLineVer, 'tableHd', 'tableHd') });
    // 막대 굵기: 줄 아래쪽에 붙는다 (sizeGraph_bar → .bar)
    for (const key of Object.keys(l.size.tab_graph.inner)) {
        const bar = key.split('_')[1];
        const barHeight = Math.min(snapUnits(R[key]), snapUnits(R.sizeBody));
        add('.' + bar, { height: barHeight + 'px', 'margin-top': snapUnits(R.sizeBody) - barHeight + 'px', opacity: parseFloat(R[bar] / 100) });
    }
    add('.tableWrap', { ...bottomLine(''), height: snapLength(R.sizeBody), 'margin-top': rem(0) });
    add('#HPSBody .pet, #HPSBody .ds, #HPSBody .oh, #HPSBody_P .pet, #HPSBody_P .ds, #HPSBody_P .oh', { float: q.bar_position });
    add('#DPSBody .pet, #DPSBody_P .pet', { float: q.bar_position_DPS });
    add('#DPSHeader, #DPSHeader_P', { 'margin-top': rem(R.sizeDPSGap) });
    add('#HPSHeader, #HPSHeader_P', { 'margin-top': rem(R.sizeHPSGap) });

    // 열마다 너비 · 여백 · 정렬. 순서를 저장하면 꺼 둔 열은 Order에서 빠지지만, 다음 데이터가 올 때까지
    // 화면에 남은 표의 그 열은 옛 코드에서 인라인 너비를 지녔다 → 순서에 없는 열도 규칙을 둔다
    for (const [n, column] of Object.entries(settings.ColData)) {
        add(`.${n}.cell`, { width: rem(column.width), padding: `0 ${rem(column.padding)}` });
        add(`.tableBody .${n}.cell`, { 'text-align': column.alignBody, 'font-style': bodyItalic });
        add(`.tableHeader .${n}.cell`, { 'text-align': column.alignHeader, 'font-style': italic(q.header_italic) });
    }
    add('.name.cell', { width: '100%' });
    // 끝난 전투에서는 직업 아이콘을 눌러 이름을 숨길 수 있다
    add('.Class, .rIcon', { cursor: lastCombat != null && String(lastCombat.isActive) == 'false' ? 'pointer' : 'default' });
    // 24인 표 칸 너비: 24인 표로 보는 전투면 격자로
    if (q.view24 && lastCombat != null && lastCombat.partys >= q.view24_Number) {
        add('.rRow', { display: 'grid', 'grid-template-columns': `repeat(${R.size24TableSlice}, 1fr)` });
        add('.rRow .rCell', { width: '100%' });
    } else {
        add('.rRow .rCell', { width: parseFloat(100 / R.size24TableSlice) + '%' });
    }

    // 올리면 강조색 (옛 코드는 mouseover · mouseleave로 인라인 색을 썼다)
    add('[name=swapBtn]:hover, .UBtn:hover, .DBtn:hover, .sendBtn:hover, .removeBtn:hover, .tab_box:hover, button:hover', { color: accent });
    add('#HISTORYBody .tableWrap:hover .barBg', { background: oHexColor(C.accent, parseFloat((R.bar == 0 ? 25 : R.bar) / 100)) });
    add('#HISTORYBody td.ac', { color: accent });
    return rules;
}

const CORNER = { TL: 'border-top-left-radius', TR: 'border-top-right-radius', BL: 'border-bottom-left-radius', BR: 'border-bottom-right-radius' };

/** 위쪽 막대 배경: 무늬(격자 · 가로줄 · 세로줄 · 빗금) 또는 단색 */
function navBackground() {
    const pattern = oHexColor(settings.Color.pattern, parseFloat(settings.Range.pattern / 100));
    const nav = oHexColor(settings.Color.navBg, parseFloat(settings.Range.navBg / 100));
    switch (settings.q.pattern) {
        case 'cross': return `-webkit-linear-gradient(${pattern},transparent .1rem),-webkit-linear-gradient(0,${pattern},${nav} .1rem)`;
        case 'hStripe': return `-webkit-linear-gradient(${pattern},transparent .1rem),-webkit-linear-gradient(0,${pattern},${nav} 0)`;
        case 'vStripe': return `-webkit-linear-gradient(${pattern},transparent 0),-webkit-linear-gradient(0,${pattern},${nav} .1rem)`;
        case 'leftDig': return `repeating-linear-gradient(45deg, ${pattern} 0, ${pattern} 5%, ${nav} 0, ${nav} 50%) 0`;
        case 'rightDig': return `repeating-linear-gradient(135deg, ${pattern} 0, ${pattern} 5%, ${nav} 0, ${nav} 50%) 0`;
        default: return nav;
    }
}
