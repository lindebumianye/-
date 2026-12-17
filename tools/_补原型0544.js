// v0.5.44：给「已实装但缺原型」的蛊补自由合炼原型（否则这些蛊永远炼不出来）
// 数值取同流派同转数原型的均值，E 用单流派主元素，舍利系/未实装/重复条目不补
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const RF = path.join(ROOT, 'server', '自创蛊_运行时.json');
const rt = rd('server/自创蛊_运行时.json');
const P = rt.原型;
const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const GU = {}; CX.forEach(g => GU[String(g.名称).trim()] = g);
const CN = ['', '一', '二', '三', '四', '五'];

// 明确排除：舍利系（只走野外/秘境）、未实装、重复条目
const SKIP = /舍利/;
const SKIP_ST = /未实装|重复条目/;

const rows = CX.filter(g => {
  const n = String(g.名称).trim(), T = Number(g.转数) || 1;
  if (T > 5 || P[n]) return false;
  if (SKIP.test(n)) return false;
  if (n === '书虫') return true;            // 图鉴标着未实装，但服务端抄录配方已实装
  if (SKIP_ST.test(String(g.状态 || ''))) return false;
  return true;
});
console.log('待补原型 ' + rows.length + ' 只：' + rows.map(g => g.名称).join('、'));

// 同流派同转数原型均值（无则同流派任意转，再退全局）
const all = Object.values(P);
const med = arr => { const a = arr.slice().sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
function statsOf(派, T) {
  let pool = all.filter(p => String(p.主元素 || '').replace(/道$/, '') === 派.replace(/道$/, '') && Number(p.T) === T);
  if (pool.length < 3) pool = all.filter(p => String(p.主元素 || '').replace(/道$/, '') === 派.replace(/道$/, ''));
  if (pool.length < 3) pool = all.filter(p => Number(p.T) === T);
  const pick = f => Math.round(med(pool.map(p => Number(p[f]) || 0)) * 10) / 10;
  return { F: Math.max(3, Math.min(5, pick('F'))), M: Math.max(2, Math.min(4, pick('M'))),
           R: Math.max(1, Math.min(5, pick('R'))), S: Math.max(0, Math.min(5, pick('S'))) };
}

const added = [];
rows.forEach(g => {
  const n = String(g.名称).trim(), T = Number(g.转数) || 1;
  const 派 = String(g.流派 || '').replace(/道$/, '') || '通用';
  const st = statsOf(派, T);
  const 战斗 = /可用·战斗/.test(String(g.状态 || ''));
  P[n] = {
    名称: n, 来源表: '图鉴补录', 可产出: true,
    产物类别: 战斗 ? '战斗蛊' : '功能蛊', 转数原文: CN[T] + '转', T, 流派: 派 + '道',
    E: { [派 + '道']: 5 }, 主元素: 派 + '道', 主元素值: 5, 必需元素: [派 + '道'],
    元素需求数: 1, 复合元素蛊: false, 元素推导: '图鉴补录·单流派',
    F: st.F, 形态: 战斗 ? '攻击' : '辅助', M: st.M, 作用方式: 战斗 ? '单体' : '持续',
    R: st.R, S: st.S,
    基础数值: null, 数值来源: '同流派同转数原型均值（v0.5.44 补录）',
    effects数: 0, 词条: '', 简介: String(g.描述 || g.简介 || '').slice(0, 120),
    机制: String(g.机制陈述 || '').slice(0, 200),
    变体池: [], 隐藏原型: [], 启用钩子: '—',
    补录: 'v0.5.44 · 缺原型导致不可自由合炼'
  };
  added.push(n + '(' + T + '转/' + 派 + ')');
});
fs.writeFileSync(RF, JSON.stringify(rt, null, 2), 'utf8');
console.log('已补 ' + added.length + ' 条：' + added.join('、'));
console.log('原型总数 ' + Object.keys(P).length + '，文件 ' + fs.statSync(RF).size + ' 字节');