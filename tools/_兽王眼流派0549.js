// v0.5.49：兽王眼带流派属性（单元素，跟首领本身的路数走）
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const wr = (f, o) => fs.writeFileSync(W + f, JSON.stringify(o, null, 2), 'utf8');

// 眼 → 流派（按首领的路数定，不是按点位）
const EL = {
  '蜂王眼': '毒', '白骨骷髅王眼': '骨', '金豪鹿王眼': '金', '玄螺王眼': '水', '水蜗王眼': '水',
  '赤须松王眼': '木', '铁牙犬王眼': '骨', '月兰蝶后眼': '月', '银背猿王眼': '力', '老蚌精眼': '水',
  '青竹狐王眼': '魅', '黑棘猪王眼': '土', '碎石猿王眼': '力', '铁球刺王眼': '金', '蓝翼蝶母眼': '月',
  '百足王眼': '毒', '寒螭王眼': '冰', '铁甲犀王眼': '金',
  '金甲犀王眼': '金', '金鬃狮王眼': '力', '银月狼王眼': '月', '花酒行者眼': '食', '炎犀王眼': '火',
  '玄水蟒王眼': '水', '雷冠兽王眼': '雷',
  '狼王眼': '力'
};

const doc = rd('材料总表.json');
const M = doc.材料;
const CN = ['', '一', '二', '三', '四', '五'];
let n = 0;
Object.keys(EL).forEach(name => {
  const m = M[name];
  if (!m) { console.log('✗ 缺 ' + name); return; }
  const T = Number(m.转数) || 1;
  const el = EL[name], v = 3 + 2 * T;
  m.E = { [el]: v };
  m.主元素 = el;
  m.元素档 = '单流派';
  m.转数依据 = (m.转数依据 || '') + '；v0.5.49 带上流派：' + el + '（跟' + (m.首领 || '首领') + '的路数走）';
  m.获取文案 = m.获取文案.replace(/通用/, el);
  n++;
});
doc.口径.兽王眼 = '每个首领一只「XX眼」，转数=该首领所在点位转数，元素=首领流派（单元素）；只走首领掉落，不上架；九眼酒虫需任意九颗';
wr('材料总表.json', doc);

const by = {};
Object.keys(EL).forEach(k => { by[EL[k]] = (by[EL[k]] || 0) + 1; });
console.log('兽王眼带流派 ' + n + ' 只：' + JSON.stringify(by));
Object.keys(EL).slice(0, 6).forEach(k => console.log('  ' + k + ' → ' + JSON.stringify(M[k].E) + ' ' + M[k].转数 + '转'));