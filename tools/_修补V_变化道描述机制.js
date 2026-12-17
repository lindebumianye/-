// 描述与机制 第 3 批：变化道 37 条（35 战斗 + 2 图鉴）
// 核心：变化道 = 变成别的形态。原来「16,000 护盾 + 15% 减伤」7 条一模一样，
//       现在按「变成什么」拆开，每张皮有自己的活法（反伤/闪避/增伤/降命中/属性）。
//       另外把 假蛊、鬃甲蛊 两个 flavor 空壳做实。
// 用法：node tools\_修补V_变化道描述机制.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补V_变化道_20261214');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  if (WRITE) fs.writeFileSync(file, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : ''), 'utf8');
}
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

const P = {
  // ===== 1 转 =====
  背甲蛊: {
    效果: '背甲一翻，半边身子就藏到壳后。',
    描述: '背甲一翻，半边身子就藏到壳后，刀砍上去只听见一声脆响。获得 80 点护盾，持续 3 回合；冷却 1 回合。',
    effects: [{ type: 'shield', target: 'self', value: 80, raw: '获得 80 点护盾' }]
  },
  青丝蛊: {
    效果: '青丝缠上去，越挣越紧，人便慢了半拍。',
    描述: '青丝缠上去，越挣越紧，人便慢了半拍，自己反倒看得更准。目标速度 -15，自身命中 +10%，持续 2 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: -15, unit: '点', target: 'enemy', raw: '目标速度 -15' },
      { type: 'buff', stat: '命中', delta: 10, unit: '%', target: 'self', raw: '自身命中 +10%' }
    ]
  },
  兽皮蛊: {
    效果: '剥一张兽皮裹身，糙是糙，扛得住。',
    描述: '剥一张兽皮裹身，糙是糙，扛得住，皮上的筋络还能卸力。获得 120 点护盾与 8% 伤害减免，持续 3 回合；冷却 2 回合。',
    effects: [{ type: 'shield', target: 'self', value: 120, 减伤: 0.08, raw: '获得 120 点护盾与 8% 伤害减免' }]
  },
  衍化蛊: {
    效果: '剥去一层旧皮，底下已经长好新的。',
    描述: '剥去一层旧皮，底下已经长好新的，旧的病、旧的毒都留在那层皮上。净化自身 1~2 个减益；冷却 1 回合。',
    effects: [{ type: 'cleanse', count: 2, target: 'self', raw: '净化自身 1~2 个减益' }]
  },

  // ===== 2 转 =====
  黑鬃蛊: {
    效果: '一层黑鬃贴着皮长，刀砍上去滑开半寸。',
    描述: '一层黑鬃贴着皮长，密得看不见肉，刀砍上去滑开半寸。被动：获得 5% 伤害减免，一直有效。',
    effects: [{ type: 'damage_reduce', value: 0.05, raw: '5% 伤害减免' }, { type: 'passive', raw: '被动' }]
  },
  假蛊: {
    效果: '披上别人的皮相，认错的人一刀砍空。',
    描述: '披上别人的皮相，连气息都学了个七八分，认错的人一刀砍空。目标命中 -20%，持续 2 回合；冷却 2 回合。',
    effects: [{ type: 'buff', stat: '命中', delta: -20, unit: '%', target: 'enemy', raw: '目标命中 -20%' }]
  },
  鳞甲蛊: {
    效果: '细鳞叠生，一层压一层，砍上去只崩口。',
    描述: '细鳞叠生，一层压一层，砍上去只崩口，砍不进去。被动：获得 10% 伤害减免，一直有效。',
    effects: [{ type: 'damage_reduce', value: 0.1, raw: '10% 伤害减免' }, { type: 'passive', raw: '被动' }]
  },
  青鬃蛊: {
    效果: '鬃毛一夜转青，硬得能扎手。',
    描述: '鬃毛一夜转青，硬得能扎手，人往那一站就像多了层壳。获得 10% 伤害减免（本场战斗内一直有效）；冷却 2 回合。',
    effects: [{ type: 'damage_reduce', value: 0.1, raw: '10% 伤害减免' }]
  },
  鱼鳞蛊: {
    效果: '鱼鳞又滑又韧，力打上去先卸一半。',
    描述: '鱼鳞又滑又韧，力打上去先卸一半，剩下的也滑到一边去了。被动：获得 5% 伤害减免，一直有效。',
    effects: [{ type: 'damage_reduce', value: 0.05, raw: '5% 伤害减免' }, { type: 'passive', raw: '被动' }]
  },
  鬃甲蛊: {
    效果: '鬃毛结成甲，挨打时还会反过来扎人。',
    描述: '鬃毛结成甲，硬得挡住刀，挨打时毛发倒竖，反过来扎人一手。获得 400 点护盾，受击反弹 10% 伤害，持续 3 回合；冷却 2 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 400, raw: '获得 400 点护盾' },
      { type: 'reflect', value: 0.1, raw: '受击反弹 10% 伤害' }
    ]
  },

  // ===== 3 转 =====
  钢鬃蛊: {
    效果: '鬃毛炼成钢针，一根根竖着。',
    描述: '鬃毛炼成钢针，一根根竖着，打上去先被扎一手。获得 15% 伤害减免（本场战斗内一直有效）；冷却 3 回合。',
    effects: [{ type: 'damage_reduce', value: 0.15, raw: '15% 伤害减免' }]
  },
  金背狼皮蛊: {
    效果: '狼背那一片金毛最厚，裹住就是一层甲。',
    描述: '狼背那一片金毛最厚，剥下来裹在身上，硬得能挡刀。获得 1,800 点护盾与 12% 伤害减免，持续 3 回合；冷却 3 回合。',
    effects: [{ type: 'shield', target: 'self', value: 1800, 减伤: 0.12, raw: '获得 1,800 点护盾与 12% 伤害减免' }]
  },
  巨灵心蛊: {
    效果: '生出一颗巨灵的心，跳一下，气力就涨一分。',
    描述: '生出一颗巨灵的心，跳一下气力就涨一分，身量也跟着撑大。力量 +30、生命上限 +10%，持续 3 回合；冷却 3 回合。',
    effects: [
      { type: 'buff', stat: '力量', delta: 30, unit: '点', target: 'self', raw: '力量 +30' },
      { type: 'buff', stat: '生命上限', delta: 10, unit: '%', target: 'self', raw: '生命上限 +10%' }
    ]
  },
  手刃蛊: {
    效果: '小臂化成一柄骨刃，捅进去不必费力。',
    描述: '小臂化成一柄骨刃，刃口薄得透光，捅进去不必费力。造成 950 点伤害，无视目标 20% 减伤；冷却 3 回合。',
    effects: [
      { type: 'pierce', value: 0.2, raw: '无视目标 20% 减伤' },
      { type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' }
    ]
  },
  鹰翼蛊: {
    效果: '背后生出鹰翼，一振就上了半空。',
    描述: '背后生出鹰翼，一振就上了半空，俯冲下来又快又准。速度 +20、命中 +18%、闪避 +15%，持续 3 回合；冷却 3 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: 20, unit: '点', target: 'self', raw: '速度 +20' },
      { type: 'buff', stat: '命中', delta: 18, unit: '%', target: 'self', raw: '命中 +18%' },
      { type: 'buff', stat: '闪避', delta: 15, unit: '%', target: 'self', raw: '闪避 +15%' }
    ]
  },
  游龙蝶蛊: {
    效果: '化出一对蝶翅，身形飘忽，抓不住。',
    描述: '化出一对游龙蝶的翅，身形飘忽，一眨眼就换了个位置。闪避 +25%，持续 3 回合；冷却 3 回合。',
    effects: [{ type: 'buff', stat: '闪避', delta: 25, unit: '%', target: 'self', raw: '闪避 +25%' }]
  },

  // ===== 4 转 · 攻 =====
  龟胎蛊: {
    效果: '缩进龟胎里蓄一回，再撑出来就是一撞。',
    描述: '缩进龟胎里蓄一回，再撑出来就是一撞，壳也跟着硬了。造成 2,850 点伤害，自身力量 +20%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  },
  虹变蛊: {
    效果: '身上虹彩一变再变，叫人看花了眼。',
    描述: '身上虹彩一变再变，七色轮着换，叫人看花了眼。造成 2,850 点伤害，自身闪避 +15%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '闪避', delta: 15, unit: '%', target: 'self', raw: '自身闪避 +15%' }
    ]
  },
  虎牙蛊: {
    效果: '生出一对虎牙，咬合处连甲都穿得透。',
    描述: '生出一对虎牙，牙尖带着倒钩，咬合处连甲都穿得透。造成 2,850 点伤害，无视目标 20% 减伤；冷却 4 回合。',
    effects: [
      { type: 'pierce', value: 0.2, raw: '无视目标 20% 减伤' },
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' }
    ]
  },
  虎爪蛊: {
    效果: '十指化爪，一抓就把人腿筋带住。',
    描述: '十指化爪，一抓下去连皮带肉，被抓住的人腿脚先乱。造成 2,850 点伤害，目标速度 -10，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' }
    ]
  },

  // ===== 4 转 · 皮 =====
  虎皮蛊: {
    效果: '披一张虎皮，毛色一竖就唬人。',
    描述: '披一张虎皮，毛色一竖就唬人，皮子本身也厚。获得 4,800 点护盾与 15% 伤害减免，持续 3 回合；冷却 4 回合。',
    effects: [{ type: 'shield', target: 'self', value: 4800, 减伤: 0.15, raw: '获得 4,800 点护盾与 15% 伤害减免' }]
  },
  虎尾蛊: {
    效果: '长出一条虎尾，抽出去比鞭子还狠。',
    描述: '长出一条虎尾，抽出去比鞭子还狠，谁贴近谁挨一下。获得 4,800 点护盾，受击反弹 15% 伤害，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 4800, raw: '获得 4,800 点护盾' },
      { type: 'reflect', value: 0.15, raw: '受击反弹 15% 伤害' }
    ]
  },
  天青狼皮蛊: {
    效果: '天青狼皮披身，毛针倒竖如铁甲。',
    描述: '一层天青色的狼皮披上身，毛针倒竖，硬得能挡刀。获得 6,000 点护盾与 18% 伤害减免，持续 3 回合；冷却 4 回合。',
    effects: [{ type: 'shield', target: 'self', value: 6000, 减伤: 0.18, raw: '获得 6,000 点护盾与 18% 伤害减免' }]
  },
  象牙白甲蛊: {
    效果: '皮肉外翻成一层白甲，厚得看不出原来的样子。',
    描述: '皮肉外翻成一层白甲，厚得看不出原来的样子，重锤砸上去只留一个白印。获得 4,800 点护盾与 20% 伤害减免，持续 3 回合；冷却 4 回合。',
    effects: [{ type: 'shield', target: 'self', value: 4800, 减伤: 0.2, raw: '获得 4,800 点护盾与 20% 伤害减免' }]
  },

  // ===== 4 转 · 巨灵 =====
  巨灵身蛊: {
    效果: '骨节一节节撑开，人当场高出一头。',
    描述: '骨节一节节撑开，人当场高出一头，皮肉也跟着厚了。全属性 +20%，并获得 1,500 点护盾，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '全属性', delta: 20, unit: '%', target: 'self', raw: '全属性 +20%' },
      { type: 'shield', target: 'self', value: 1500, raw: '获得 1,500 点护盾' }
    ]
  },
  巨灵意蛊: {
    效果: '生出一股巨灵的意，站着就压人一头。',
    描述: '生出一股巨灵的意，站着不动也压人一头，心里的杂念被这股意碾平。全属性 +20%，并净化自身 1 个减益，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '全属性', delta: 20, unit: '%', target: 'self', raw: '全属性 +20%' },
      { type: 'cleanse', count: 1, target: 'self', raw: '净化自身 1 个减益' }
    ]
  },

  // ===== 5 转 =====
  不坏钢鬃蛊: {
    效果: '鬃毛炼成钢针又淬过火，几乎打不坏。',
    描述: '鬃毛炼成钢针又淬过火，密得像一只刺猬，几乎打不坏。获得 16,000 点护盾与 20% 伤害减免，持续 3 回合；冷却 5 回合。',
    effects: [{ type: 'shield', target: 'self', value: 16000, 减伤: 0.2, raw: '获得 16,000 点护盾与 20% 伤害减免' }]
  },
  风虎云龙蛊: {
    效果: '一半是风虎、一半是云龙，跑起来两样都占。',
    描述: '一半化成风虎、一半化成云龙，虎的脚力、龙的身法，跑起来两样都占。速度 +30、命中 +26%、闪避 +16%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: 30, unit: '点', target: 'self', raw: '速度 +30' },
      { type: 'buff', stat: '命中', delta: 26, unit: '%', target: 'self', raw: '命中 +26%' },
      { type: 'buff', stat: '闪避', delta: 16, unit: '%', target: 'self', raw: '闪避 +16%' }
    ]
  },
  龟玉狼皮蛊: {
    效果: '龟玉做里、狼皮做面，硬里带韧。',
    描述: '龟玉做里、狼皮做面，硬里带韧，打上去像砸在玉上又弹回来。获得 16,000 点护盾，受击反弹 15% 伤害，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 16000, raw: '获得 16,000 点护盾' },
      { type: 'reflect', value: 0.15, raw: '受击反弹 15% 伤害' }
    ]
  },
  豪烈乱舞蛊: {
    效果: '化成一头豪烈，四蹄乱踩，越打越狂。',
    描述: '化成一头豪烈，四蹄乱踩、横冲乱舞，越打越是来劲。造成 9,500 点伤害，自身力量 +20%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  },
  狐皮蛊: {
    效果: '一张狐皮披上，人便滑得像条影子。',
    描述: '一张狐皮披上，人便滑得像条影子，抓不住也砍不着。获得 16,000 点护盾，自身闪避 +25%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 16000, raw: '获得 16,000 点护盾' },
      { type: 'buff', stat: '闪避', delta: 25, unit: '%', target: 'self', raw: '自身闪避 +25%' }
    ]
  },
  金雄狮毛蛊: {
    效果: '金狮毛披身，鬃毛一抖，气势先压过去。',
    描述: '金狮毛披身，鬃毛一抖，气势先压过去，出手也跟着重了。获得 16,000 点护盾，自身伤害 +15%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 16000, raw: '获得 16,000 点护盾' },
      { type: 'buff', stat: '伤害', delta: 15, unit: '%', target: 'self', raw: '自身伤害 +15%' }
    ]
  },
  芒刺在背蛊: {
    效果: '背上生满倒刺，谁贴近谁扎手。',
    描述: '背上生满倒刺，一根根朝外，谁贴近谁扎一手。获得 16,000 点护盾，受击反弹 25% 伤害，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 16000, raw: '获得 16,000 点护盾' },
      { type: 'reflect', value: 0.25, raw: '受击反弹 25% 伤害' }
    ]
  },
  梦魇尸蛊: {
    效果: '化作一具梦魇里的尸，看它的人先乱了心神。',
    描述: '化作一具梦魇里才有的尸，站在那儿就叫人心神发慌，刀都拿不稳。获得 16,000 点护盾，目标命中 -20%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 16000, raw: '获得 16,000 点护盾' },
      { type: 'buff', stat: '命中', delta: -20, unit: '%', target: 'enemy', raw: '目标命中 -20%' }
    ]
  },
  五行熊皮蛊: {
    效果: '熊皮上五行轮转，五种硬法换着来。',
    描述: '熊皮上五行轮转，金木水火土五种硬法换着来，砍哪儿都不顺。获得 16,000 点护盾，全属性 +10%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'shield', target: 'self', value: 16000, raw: '获得 16,000 点护盾' },
      { type: 'buff', stat: '全属性', delta: 10, unit: '%', target: 'self', raw: '全属性 +10%' }
    ]
  },

  // ===== 只在图鉴 =====
  移步换形蛊: {
    效果: '一步一换形，走三步就没人认得出。',
    描述: '一步一换形，走三步就没人认得出，连身高样貌都跟着变。已收录·未实装（玩法层尚无「形态伪装」通道，本作暂按未实装处理）。',
    effects: []
  },
  鬼脸蛊: {
    效果: '脸上浮出一张鬼脸，笑一下对面腿就软。',
    描述: '脸上浮出一张鬼脸，笑一下对面腿就软，气势全消。已收录·未实装（玩法层尚无「威慑判定」独立通道，本作暂按未实装处理）。',
    effects: []
  }
};

function fixCodex(arr) {
  const idx = {}; arr.forEach(x => { idx[x['名称']] = x; });
  let n = 0; const miss = [];
  for (const nm in P) {
    const x = idx[nm]; if (!x) { miss.push(nm); continue; }
    const p = P[nm];
    x['效果'] = p.效果; x['描述'] = p.描述; x['机制陈述'] = p.描述; x['简介'] = p.效果;
    n++;
  }
  if (miss.length) console.log('    ! 图鉴缺 ' + miss.join('、'));
  return n;
}
for (const f of ['修订图鉴数据.json', 'runtime\\修订图鉴数据.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 同步 ' + n + ' 条');
}
{
  const file = path.join(ROOT, 'runtime', '修订图鉴数据.js');
  if (fs.existsSync(file)) {
    const src = fs.readFileSync(file, 'utf8');
    const i = src.indexOf('window.GU_REV_CODEX = ');
    if (i > 0) {
      const gs = src.indexOf('{', i);
      let d = 0, ge = -1;
      for (let k = gs; k < src.length; k++) {
        const c = src[k];
        if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
      }
      const doc = JSON.parse(src.slice(gs, ge + 1));
      const n = fixCodex(doc['蛊虫']);
      backup(file);
      if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc) + src.slice(ge + 1), 'utf8');
      console.log('  runtime\\修订图鉴数据.js'.padEnd(28) + ' 同步 ' + n + ' 条');
    }
  }
}

function patchOne(g, nm) {
  const p = P[nm]; if (!p) return false;
  if (Array.isArray(p.effects) && p.effects.length) g.effects = JSON.parse(JSON.stringify(p.effects));
  g['机制陈述'] = p.描述;
  return true;
}
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) {
    const g = doc['蛊虫'][nm];
    if (g && typeof g === 'object' && !Array.isArray(g) && patchOne(g, nm)) n++;
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(28) + ' 改 ' + n + ' 条');
}
for (const f of ['engine.js', 'runtime\\engine.js', 'app\\src\\main\\assets\\engine.js', 'runtime\\android\\app\\src\\main\\assets\\engine.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const B = '/* === GU_BATTLE_BEGIN ===', E2 = '/* === GU_BATTLE_END === */';
  const b = src.indexOf(B), e = src.indexOf(E2);
  if (b < 0 || e < 0) { console.log('  ! ' + f); continue; }
  const block = src.slice(b, e);
  const gs = block.indexOf('{', block.indexOf('gu: {'));
  let depth = 0, ge = -1;
  for (let k = gs; k < block.length; k++) {
    const c = block[k];
    if (c === '"') { k++; while (k < block.length && !(block[k] === '"' && block[k - 1] !== '\\')) k++; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { ge = k; break; } }
  }
  const obj = JSON.parse(block.slice(gs, ge + 1));
  let n = 0;
  for (const nm in obj) {
    const g = obj[nm];
    if (g && typeof g === 'object' && patchOne(g, nm)) n++;
  }
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, b) + block.slice(0, gs) + JSON.stringify(obj) + block.slice(ge + 1) + src.slice(e), 'utf8');
  console.log('  ' + f.padEnd(44) + ' 改 ' + n + ' 条');
}
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));