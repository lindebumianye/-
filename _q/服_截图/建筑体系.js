/* 建筑体系（v0.5.42）
 * 作用：把全图 352+ 个建筑格（商铺/客栈/酒肆/蛊室/学堂/演武/悬赏/藏蛊楼/赌石…）
 *       从「装饰 + 功能挂起」变成「有掌柜、有台词、有真功能」。
 * 口径：
 *   - 匹配按地块名包含「匹配」键，长键优先（城门税卡 > 城门；蛊虫商铺 > 商铺）。
 *   - 城档：一城5 / 二城4 / 三城3 / 四城2 / 五城1 / 外城0；显式「三转/二转/一转/低转/高转/藏蛊楼」优先于城档。
 *   - 台词三档按好感：冷 0~19 / 常 20~59 / 熟 60+。
 *   - 好感：每次交谈 +2，上限 100；≥20 才肯说情报（情报取自建筑总表，全是真数据口径的闲话）。
 * 本模块只做数据与纯函数，不直接收发消息，避免与 index.js 的世界状态耦合。
 */
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;

function rd(f) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
}

const T = rd('建筑总表.json');
const MAT_SUMMARY = (() => {
  try {
    const d = rd('材料总表.json');
    const arr = Array.isArray(d['材料']) ? d['材料'] : Object.values(d['材料'] || {});
    const out = {};
    arr.forEach(m => { if (m && m['名称']) out[m['名称']] = m; });
    return out;
  } catch (e) { return {}; }
})();

const RULES = [];
(T['建筑'] || []).forEach(b => (b['匹配'] || []).forEach(k => RULES.push({ k: k, b: b })));
RULES.sort((a, b) => b.k.length - a.k.length);

const 城档 = T['城档'] || { 一城: 5, 二城: 4, 三城: 3, 四城: 2, 五城: 1, 外城: 0 };
const 姓池 = (T.meta && T.meta['姓池']) || ['赵'];
const 名池 = (T.meta && T.meta['名池']) || ['三'];

/** 按地块名找建筑定义（长键优先） */
function find(name) {
  const s = String(name == null ? '' : name);
  if (!s) return null;
  for (const r of RULES) if (s.indexOf(r.k) >= 0) return r.b;
  return null;
}

/** 城档：显式转数优先，其次城号前缀，最后 null（寨内不限档） */
function tierOf(name) {
  const s = String(name == null ? '' : name);
  if (/藏蛊楼|顶级商铺/.test(s)) return 5;
  if (/三转/.test(s)) return 3;
  if (/二转/.test(s)) return 2;
  if (/一转|低转/.test(s)) return 1;
  if (/高转/.test(s)) return 4;
  const m = /^(一城|二城|三城|四城|五城|外城)/.exec(s);
  if (m) return 城档[m[1]];
  return null;
}

function hashOf(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
  return h >>> 0;
}

/** 掌柜姓名：按（建筑名, 坐标）确定性生成，同一格永远是同一个人 */
function npcName(b, r, c) {
  const h = hashOf(String(b['键'] || '') + ':' + r + ':' + c);
  return 姓池[h % 姓池.length] + 名池[Math.floor(h / 7) % 名池.length];
}

function favorOf(p, key) { return Number(((p && p.npcFavor) || {})[key] || 0); }
function talkCountOf(p, key) { return Number(((p && p.npcTalk) || {})[key] || 0); }
function tierName(fv) { return fv >= 60 ? '熟' : (fv >= 20 ? '常' : '冷'); }

function pickLine(b, fv, p, key) {
  const pool = (b['台词'] || {})[tierName(fv)] || [];
  if (!pool.length) return '……';
  const n = talkCountOf(p, key);
  return pool[n % pool.length];
}

function pickInfo(b, p, key) {
  const pool = (b['情报'] || []);
  if (!pool.length) return null;
  const n = talkCountOf(p, key);
  return pool[Math.floor(n / 2) % pool.length];
}

/** 当前建筑视图（下发给客户端渲染用，客户端不自己存表） */
function viewFor(p, tileName, r, c) {
  const b = find(tileName);
  if (!b) return null;
  const key = b['键'];
  const fv = favorOf(p, key);
  return {
    k: key,
    标签: b['标签'],
    npc: { n: npcName(b, r, c), t: b['称'] },
    fv: fv,
    台词档: tierName(fv),
    line: pickLine(b, fv, p, key),
    acts: (b['功能'] || []).map(x => ({ id: x.id, t: x.t })),
    tier: tierOf(tileName)
  };
}

/** 交谈：+2 好感（上限 100），返回本轮台词 / 是否给情报 / 新好感 */
function talk(p, tileName, r, c) {
  const b = find(tileName);
  if (!b) return null;
  const key = b['键'];
  p.npcFavor = p.npcFavor || {};
  p.npcTalk = p.npcTalk || {};
  const old = favorOf(p, key);
  const fv = Math.min(100, old + 2);
  p.npcFavor[key] = fv;
  p.npcTalk[key] = (Number(p.npcTalk[key]) || 0) + 1;
  const line = pickLine(b, fv, p, key);
  const info = fv >= 20 ? pickInfo(b, p, key) : null;
  return {
    k: key, 标签: b['标签'], npc: { n: npcName(b, r, c), t: b['称'] },
    line: line, info: info, fv: fv, 台词档: tierName(fv),
    新档: tierName(fv) !== tierName(old)
  };
}

/** 材料总表查询（建筑进货 / 铸器都用同一份真源） */
function matOf(name) { return MAT_SUMMARY[name] || null; }
function materialsOfTurn(turn, onlyShop) {
  return Object.values(MAT_SUMMARY).filter(m => {
    if (!m || !m['名称']) return false;
    if (Number(m['转数']) !== Number(turn)) return false;
    if (onlyShop && !(m['商铺'] && Number(m['商铺']['买价']) > 0)) return false;
    return true;
  });
}

module.exports = {
  TABLE: T, RULES: RULES, find: find, tierOf: tierOf,
  npcName: npcName, favorOf: favorOf, tierName: tierName,
  viewFor: viewFor, talk: talk,
  matOf: matOf, materialsOfTurn: materialsOfTurn
};