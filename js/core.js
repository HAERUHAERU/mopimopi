// 모피모피 데이터: 계산은 모두 공용 코어(shared/haeru-core.js)가 하고, 여기서는 화면이 쓰는 이름으로 옮겨 담는다
let lastCombatRaw = null;
let lastCombat = null;
let previewDPS = null;
let previewHPS = null;
let preview24DPS = null;
let preview24HPS = null;
let myName = '';
const sortKey = 'encdps';

// 공용 코어 역할 → 모피모피 역할 이름 (설정 · 색상 키). ETC는 리미트 브레이크 · 주인을 모르는 소환수 (DPS 칸에 보인다).
// 직업이 없는 적 · NPC는 공용 코어(analyze)가 처음부터 빼고 넘긴다
const ROLE_NAME = {
    TANK: 'Tanker',
    HEALER: 'Healer',
    DPS: 'DPS',
    CRAFTER: 'Crafter',
    GATHER: 'Gathering',
    ETC: 'DPS'
};

/**
 * 전투원 한 줄. c: HaeruCore.analyze의 전투원 (own: 자기 값, total: 소환수까지 합친 값)
 * merged*로 시작하는 값과 DPS · 비율은 소환수 합산 여부에 따라 total 또는 own을 담는다 (applyStats)
 */
class Person {
    constructor(c, parent) {
        const jobMeta = HaeruCore.meta(c.job);
        this.parent = parent;
        this.core = c;
        this.name = c.name;
        this.displayName = c.name;
        this.Job = c.job;
        this.Class = c.cls;
        this.petOwner = c.owner;
        this.isPet = c.isPet;
        this.role = ROLE_NAME[c.role] || 'DPS';
        this.isLower = !!(jobMeta && jobMeta.baseJob);
        this.rank = 0;
        this.maxdamage = 0;
        this.visible = true;
        this.EncounterDuration = parent.Encounter.duration;
        this.duration = c.own.duration;
        this.DURATION = c.own.seconds;
        // 자기 값: 소환수 몫 막대(합친 값 - 자기 값)에 쓴다
        this.damage = c.own.damage;
        this.healed = c.own.healed;
        this.effHealed = c.own.effHealed;
        this.maxhitval = c.own.maxHit.value;
        this.maxhitstr = c.own.maxHit.name;
        this.maxhealval = c.own.maxHeal.value;
        this.maxhealstr = c.own.maxHeal.name;
        this.applyStats(c.total);
    }

    applyStats(s) {
        this.mergedDamage = s.damage;
        this.mergedSwings = s.swings;
        this.mergedHits = s.hits;
        this.mergedMisses = s.misses;
        this.mergedCrithits = s.critHits;
        this.mergedDirectHitCount = s.directHits;
        this.mergedCritDirectHitCount = s.critDirectHits;
        this.mergedDamagetaken = s.damageTaken;
        this.mergedHealstaken = s.healsTaken;
        this.mergedHeals = s.heals;
        this.mergedHealed = s.healed;
        this.mergedEffHealed = s.effHealed;
        this.mergedCures = s.cures;
        this.mergedCritheals = s.critHeals;
        this.mergedDamageShield = s.damageShield;
        this.mergedOverHeal = s.overHeal;
        this.mergedAbsorbHeal = s.absorbHeal;
        this.mergedLast10DPS = s.last10;
        this.mergedLast30DPS = s.last30;
        this.mergedLast60DPS = s.last60;
        this.mergedLast180DPS = s.last180;
        this.hitfailed = s.hitsFailed;
        this.powerheal = s.powerHeal;
        this.deaths = s.deaths;
        this.ParryPct = s.parryPct;
        this.BlockPct = s.blockPct;
        this.mergedmaxhitval = s.maxHit.value;
        this.mergedmaxhitstr = s.maxHit.name;
        this.mergedmaxhealval = s.maxHeal.value;
        this.mergedmaxhealstr = s.maxHeal.name;

        this.dps = s.dps;
        this.hps = s.hps;
        this.encdps = s.encdps;
        this.enchps = s.enchps;
        // DPS · HPS는 소수까지 그대로 둔다. 화면에 보일 자릿수는 그릴 때 설정(소수점)으로 정한다
        this.DPS = s.dps;
        this.ENCDPS = s.encdps;
        this.ENCHPS = s.enchps;
        this.damagePct = s.damagePct;
        this.healedPct = s.healedPct;
        this.overHealPct = s.overHealPct;
        this.crithitPct = s.critPct;
        this.DirectHitPct = s.directPct;
        this.CritDirectHitPct = s.critDirectPct;
        this.crithealPct = s.critHealPct;
        this.tohit = s.toHit;
    }
}

/**
 * 정렬 기준: 회복 표는 HPS, 그 밖은 DPS (해루스킨 · HaeruBoard와 같다).
 * 피해량 · 회복량으로 정렬하면 ACT가 보낸 두 값이 한 장면 안에서 살짝 어긋날 때(값이 붙어 있을 때) 보이는 DPS · HPS 순서가 뒤집힌다.
 * 소환수 합산 여부는 applyStats가 넣은 encdps · enchps에 이미 들어 있다
 */
const isHealKey = (key) => /heal|hps/i.test(String(key));
const sortField = (key) => (isHealKey(key) ? 'enchps' : 'encdps');
/** 막대 길이의 기준(가장 긴 막대): 피해량 · 회복량 (drawBars가 이 값으로 나눈다) */
const barField = (key) => (isHealKey(key) ? 'mergedHealed' : 'mergedDamage');

/** 전투 하나. Combatant[이름]: Person (정렬된 순서), persons는 같은 것 */
class Combatant {
    constructor(e, sortkey) {
        const result = HaeruCore.analyze(e.detail);
        const enc = result.encounter;
        this.Encounter = {
            title: enc.title,
            duration: enc.duration,
            CurrentZoneName: enc.zone,
            DURATION: enc.seconds,
            damage: enc.damage,
            healed: enc.healed,
            ENCDPS: enc.encdps,
            ENCHPS: enc.enchps
        };
        this.Combatant = {};
        for (const key of Object.keys(result.combatants))
            this.Combatant[key] = new Person(result.combatants[key], this);
        this.maxdamage = 0;
        this.maxValue = 0;
        this.zone = enc.zone;
        this.title = enc.title;
        this.duration = enc.duration;
        this.DURATION = enc.seconds;
        this.summonerMerge = true;
        this.sortkey = sortkey ?? 'encdps';
        this.sortvector = true;
        this.isActive = e.detail.isActive;
        this.combatKey = result.combatKey;
        this.persons = this.Combatant;
        this.sort();
    }

    sort() {
        const field = sortField(this.sortkey);
        const bar = barField(this.sortkey);
        const list = Object.keys(this.Combatant).map((key) => this.Combatant[key]);
        // 소환수 합산을 켜면 소환수는 주인에게 합쳐져 있으므로 표에서 숨긴다
        for (const p of list) p.visible = !(p.isPet && this.summonerMerge);
        list.sort((a, b) => (this.sortvector ? b[field] - a[field] : a[field] - b[field]));
        let max = 0;
        for (const p of list) {
            if (this.summonerMerge && p.Job == HaeruCore.PET) continue;
            if (max < p[bar]) max = p[bar];
        }
        this.maxdamage = max;
        this.maxValue = max;
        this.Combatant = {};
        let rank = 0;
        for (const p of list) {
            this.Combatant[p.name] = p;
            if (!p.visible) continue;
            p.rank = rank++;
            p.maxdamage = max;
        }
        this.partys = rank;
        this.persons = this.Combatant;
    }

    AttachPets() {
        this.summonerMerge = true;
        for (const key of Object.keys(this.Combatant)) this.Combatant[key].applyStats(this.Combatant[key].core.total);
    }

    DetachPets() {
        this.summonerMerge = false;
        for (const key of Object.keys(this.Combatant)) this.Combatant[key].applyStats(this.Combatant[key].core.own);
    }

    resort(key, vector) {
        this.sortkey = key ?? this.sortkey;
        this.sortvector = vector ?? this.sortvector;
        this.sort();
    }
}

function onCombatData(data) {
    lastCombatRaw = data;
    myName = HaeruCore.myName();
    lastCombat = new Combatant({ detail: data }, sortKey);
    if (lastCombat.Combatant.YOU && myName !== '')
        lastCombat.Combatant.YOU.displayName = myName;
    onOverlayDataUpdate({ detail: data });
}

function hexColor(str) {
    str = str.replace('#', '');
    if (str.length == 6)
        return [parseInt(str.substr(0, 2), 16), parseInt(str.substr(2, 2), 16), parseInt(str.substr(4, 2), 16)];
    if (str.length == 3)
        return [parseInt(str.substr(0, 1), 16), parseInt(str.substr(1, 1), 16), parseInt(str.substr(2, 1), 16)];
    return [0, 0, 0];
}
function oHexColor(str, opacity) {
    const data = hexColor(str);
    return `rgba(${data[0]},${data[1]},${data[2]},${opacity})`;
}

// 설정 화면 미리보기용 전투 기록 (js/previewLog.js)
previewDPS = new Combatant({ detail: PREVIEW_LOG }, 'encdps');
previewHPS = new Combatant({ detail: PREVIEW_LOG }, 'enchps');

// 화면 준비(ui.js 끝의 bindEvents · loadSettings · initOverlay)가 끝난 뒤 받기 시작한다
window.addEventListener('load', () => HaeruCore.start(onCombatData));
