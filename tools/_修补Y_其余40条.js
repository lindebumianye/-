// 描述与机制 第 5 批：剩余 40 条模板句（风/月/血/魂/律/光/毒/骨/木/土/冰/暗/偷/星/智/音/雷/水/变化）
// 原则：机制本来合理的只换文案；纯伤害无附加的补一个小辨识点。
// 用法：node tools\_修补Y_其余40条.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补Y_其余40_20261214');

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
  // ===== 风道 =====
  伤风蛊: {
    效果: '一阵怪风灌进伤口，人就发起热来。',
    描述: '一阵怪风灌进伤口，风里带着湿冷的邪气，人当场发起热，手脚也慢了。造成 124 点伤害，目标速度 -10，自身命中 +10%，持续 2 回合；冷却 1 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 124, raw: '造成 124 点伤害' },
      { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' },
      { type: 'buff', stat: '命中', delta: 10, unit: '%', target: 'self', raw: '自身命中 +10%' }
    ]
  },
  风花蛊: {
    效果: '风卷着花絮扑一脸，睁不开眼也站不稳。',
    描述: '风卷着花絮扑一脸，睁不开眼也站不稳，自己却顺着风势轻了。对敌方全体各造成 100 点伤害，自身速度 +2、命中 +10%，持续 1 回合；冷却 1 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 100, raw: '敌方全体各受 100 点伤害' },
      { type: 'buff', stat: '速度', delta: 2, unit: '点', target: 'self', raw: '自身速度 +2' },
      { type: 'buff', stat: '命中', delta: 10, unit: '%', target: 'self', raw: '自身命中 +10%' }
    ]
  },
  龙卷蛊: {
    效果: '一道龙卷贴着地扫过去，站着的都卷起来。',
    描述: '一道龙卷贴着地扫过去，土石草木都卷上天，站着的也站不住。对敌方全体各造成 950 点伤害，自身速度 +10、命中 +14%、闪避 +10%，持续 2 回合；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 950, raw: '敌方全体各受 950 点伤害' },
      { type: 'buff', stat: '速度', delta: 10, unit: '点', target: 'self', raw: '自身速度 +10' },
      { type: 'buff', stat: '命中', delta: 14, unit: '%', target: 'self', raw: '命中 +14%' },
      { type: 'buff', stat: '闪避', delta: 10, unit: '%', target: 'self', raw: '闪避 +10%' }
    ]
  },
  追风蛊: {
    效果: '脚底生风，追着风跑，越快越难被打到。',
    描述: '脚底生风，人追着风跑，跑得越快越难被打到，出手也跟着密。造成 2,850 点伤害，自身速度 +20，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '速度', delta: 20, unit: '点', target: 'self', raw: '自身速度 +20' }
    ]
  },

  // ===== 月道 =====
  月光蛊: {
    效果: '借一缕月光，光越盛打得越重。',
    描述: '借一缕月光凝在指尖，月色越盛，这一下越重；月亏时便轻了。造成 124 点伤害，伤害随当日月相涨落；无冷却。',
    effects: []
  },
  月痕蛊: {
    效果: '一道月痕划过，留下一线白。',
    描述: '一道月痕划过，皮肉上只留一线白，过一会儿才渗出血来。造成 240 点伤害，随当日月相涨落；冷却 2 回合。',
    effects: [{ type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' }]
  },
  月芒蛊: {
    效果: '月芒细而利，像一根银线。',
    描述: '月芒细而利，像一根拉直的银线，扫过去无声无息。造成 240 点伤害，随当日月相涨落；冷却 2 回合。',
    effects: [{ type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' }]
  },
  月影蛊: {
    效果: '月光下的影子动了，人还没动。',
    描述: '月光下的影子先动了，人还没动，等看清时已经挨了一下。造成 2,850 点伤害，随当日月相涨落；冷却 4 回合。',
    effects: [{ type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' }]
  },
  月旋蛊: {
    效果: '月华绕着身子转一圈，转完就是一下。',
    描述: '月华绕着身子转一圈，转完顺势就是一下，风也跟着旋起来。造成 240 点伤害，随当日月相涨落；冷却 2 回合。',
    effects: [{ type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' }]
  },

  // ===== 血道 =====
  血影: {
    效果: '一道血影扑上去，撕开的血往自己身上流。',
    描述: '一道血影扑上去，撕开的口子里血不落地，倒着往自己身上流。造成 9,500 点伤害，其中 30% 转化为自身生命；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'lifesteal', value: 0.3, raw: '伤害的 30% 转化为自身生命' }
    ]
  },
  血手印: {
    效果: '一巴掌按上去，血手印留在身上洗不掉。',
    描述: '一巴掌按上去，血手印留在身上洗不掉，印子底下的皮肉先烂。造成 9,500 点伤害，目标减伤 -15%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '减伤', delta: -15, unit: '%', target: 'enemy', raw: '目标减伤 -15%' }
    ]
  },
  血月蛊: {
    效果: '一轮血月升起，照到的地方血往外渗。',
    描述: '一轮血月升起，照到的地方血往外渗，渗出来的都归自己。造成 600 点伤害，其中 30% 转化为自身生命，随当日月相涨落；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 600, raw: '造成 600 点伤害' },
      { type: 'lifesteal', value: 0.3, raw: '伤害的 30% 转化为自身生命' }
    ]
  },
  血月凝蛊: {
    效果: '血月的光凝成一线，扎进去就不出来。',
    描述: '血月的光凝成一线，扎进去就不出来，血顺着光往回走。造成 950 点伤害，其中 30% 转化为自身生命，随当日月相涨落；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' },
      { type: 'lifesteal', value: 0.3, raw: '伤害的 30% 转化为自身生命' }
    ]
  },

  // ===== 魂道 =====
  魂爆蛊: {
    效果: '一团魂火炸开，炸到的魂魄先散一半。',
    描述: '一团魂火在半空炸开，炸到的魂魄先散一半，人跟着发懵。对敌方全体各造成 2,400 点伤害，目标命中 -10%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 2400, raw: '敌方全体各受 2,400 点伤害' },
      { type: 'buff', stat: '命中', delta: -10, unit: '%', target: 'enemy', raw: '当前目标命中 -10%' }
    ]
  },
  百鬼夜行蛊: {
    效果: '百鬼夜里出行，围上来一只只往身上扑。',
    描述: '百鬼夜里出行，黑压压围上来，一只只往身上扑，扑到的人手脚都软了。对敌方全体各造成 8,000 点伤害，目标攻击 -15%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' },
      { type: 'buff', stat: '攻击', delta: -15, unit: '%', target: 'enemy', raw: '当前目标攻击 -15%' }
    ]
  },
  潜魂兽衣蛊: {
    效果: '披上一件兽魂织的衣，衣裳比人还凶。',
    描述: '披上一件用兽魂织成的衣，衣裳比人还凶，扑上去先咬一口，人跟着长了力气。造成 9,500 点伤害，自身力量 +20%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  },

  // ===== 律道 =====
  破釜沉舟蛊: {
    效果: '锅砸了船沉了，退路一断，出手就不要命。',
    描述: '锅砸了、船沉了，退路自己断掉，出手便不要命——只是护不住自己。对敌方全体各造成 8,000 点伤害，自身减伤 -10%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' },
      { type: 'buff', stat: '减伤', delta: -10, unit: '%', target: 'self', raw: '自身减伤 -10%' }
    ]
  },
  金刚怒目蛊: {
    效果: '金刚怒目，瞪着谁谁不敢动。',
    描述: '金刚怒目，眼一瞪，对面心里先怯了三分，什么邪祟手段都压不上来。造成 9,500 点伤害，自身获得 1 层威慑免疫；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'status', name: '威慑免疫', layers: 1, target: 'self', raw: '获得 1 层威慑免疫' }
    ]
  },
  闭门蛊: {
    效果: '门一关，外面的打不进来，里面的也出不去。',
    描述: '门一关，外面的打不进来，自己也堵在门后硬顶，顶得越久身板越沉。造成 9,500 点伤害，自身力量 +20% 并获得 2,000 点护盾，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' },
      { type: 'shield', target: 'self', value: 2000, raw: '获得 2,000 点护盾' }
    ]
  },

  // ===== 光道 =====
  闪光蛊: {
    效果: '猛地一闪，眼前白了一片。',
    描述: '猛地一闪，眼前白了一片，半天看不清人在哪。造成 124 点伤害，目标命中 -10%，持续 2 回合；冷却 1 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 124, raw: '造成 124 点伤害' },
      { type: 'buff', stat: '命中', delta: -10, unit: '%', target: 'enemy', raw: '目标命中 -10%' }
    ]
  },
  小光蛊: {
    效果: '一点小光在眼前炸开，刺得人睁不开。',
    描述: '一点小光在眼前炸开，不大，但刺得人睁不开眼，手上就慢了。造成 174 点伤害，目标命中 -10%，持续 2 回合；冷却 1 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 174, raw: '造成 174 点伤害' },
      { type: 'buff', stat: '命中', delta: -10, unit: '%', target: 'enemy', raw: '目标命中 -10%' }
    ]
  },
  曝光蛊: {
    效果: '把全身的光一次放干净，亮到看不见别的。',
    描述: '把全身的光一次放干净，天地间白得看不见别的东西，蛊壳也跟着烧没了。对敌方全体各造成 2,400 点伤害；用后消耗自身，本场不能再放。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 2400, raw: '敌方全体各受 2,400 点伤害' },
      { type: 'consume', raw: '使用后消耗自身' }
    ]
  },

  // ===== 毒道 =====
  毒针蛊: {
    效果: '一根毒针扎进去，针眼小，毒走得快。',
    描述: '一根毒针扎进去，针眼小得看不见，毒却顺着血走得飞快。造成 240 点伤害，附加 2 层中毒；冷却 2 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' },
      { type: 'status', name: '中毒', layers: 2, target: 'enemy', raw: '附加 2 层中毒' }
    ]
  },
  毒蝎蛊: {
    效果: '一只毒蝎爬上身，尾钩往肉里一送。',
    描述: '一只毒蝎爬上身，尾钩往肉里一送，钩上的毒又浓又烈。造成 950 点伤害，附加 2 层中毒；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' },
      { type: 'status', name: '中毒', layers: 2, target: 'enemy', raw: '附加 2 层中毒' }
    ]
  },

  // ===== 骨道 =====
  骨枪蛊: {
    效果: '一根骨枪从臂骨里长出来，尖得能钻甲。',
    描述: '一根骨枪从臂骨里长出来，枪尖细而硬，专往甲缝里钻。造成 124 点伤害，无视目标 20% 减伤；冷却 1 回合。',
    effects: [
      { type: 'pierce', value: 0.2, raw: '无视目标 20% 减伤' },
      { type: 'damage', target: 'enemy', value: 124, raw: '造成 124 点伤害' }
    ]
  },
  螺旋骨枪蛊: {
    效果: '骨枪带螺旋纹，扎进去还要转半圈。',
    描述: '骨枪上带着螺旋纹，扎进去不算完，还要在肉里转半圈，伤口撕得更开。造成 240 点伤害，无视目标 30% 减伤；冷却 2 回合。',
    effects: [
      { type: 'pierce', value: 0.3, raw: '无视目标 30% 减伤' },
      { type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' }
    ]
  },

  // ===== 木道 / 土道 / 冰道 =====
  青藤蛊: {
    效果: '青藤从地里窜出来，缠住腿就往土里拽。',
    描述: '青藤从地里窜出来，缠住腿就往土里拽，挣得越狠勒得越紧。造成 950 点伤害，目标速度 -10，自身命中 +14%，持续 2 回合；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' },
      { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' },
      { type: 'buff', stat: '命中', delta: 14, unit: '%', target: 'self', raw: '自身命中 +14%' }
    ]
  },
  石窍蛊: {
    效果: '石气钻进空窍，把人的底子一点点堵死。',
    描述: '石气顺着伤口钻进空窍，把人的底子一点点堵死，越堵越虚。造成 950 点伤害，目标防御 -10%，持续 2 回合；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 950, raw: '造成 950 点伤害' },
      { type: 'buff', stat: '防御', delta: -10, unit: '%', target: 'enemy', raw: '目标防御 -10%' }
    ]
  },
  霜箭蛊: {
    效果: '一支霜箭射出去，中箭处先冻住。',
    描述: '一支霜箭射出去，中箭的地方先结霜再冻住，冻住的人动一下就裂。造成 2,850 点伤害，目标速度 -10，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' }
    ]
  },
  镇岳甲蛊: {
    效果: '把一座山的气压在身上，撞过去像推山。',
    描述: '把一座山的气压在身上，皮肉沉得像石头，撞过去像推着一座山。造成 2,850 点伤害，自身获得 1,500 点护盾；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'shield', target: 'self', value: 1500, raw: '获得 1,500 点护盾' }
    ]
  },

  // ===== 暗道 =====
  影殇蛊: {
    效果: '影子从背后贴上来，捅一刀就没影了。',
    描述: '影子从背后贴上来，捅一刀就没影了，回头连人都找不到。造成 240 点伤害，自身闪避 +15%，持续 2 回合；冷却 2 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' },
      { type: 'buff', stat: '闪避', delta: 15, unit: '%', target: 'self', raw: '自身闪避 +15%' }
    ]
  },
  叠影蛊: {
    效果: '影子一层叠一层，七八个人影里只有一个是真的。',
    描述: '影子一层叠一层，七八个人影里只有一个是真的，砍空的就被反手一刀。造成 2,850 点伤害，自身闪避 +20%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '闪避', delta: 20, unit: '%', target: 'self', raw: '自身闪避 +20%' }
    ]
  },

  // ===== 偷道 / 星道 / 智道 / 音道 / 雷道 / 水道 =====
  偷袭蛊: {
    效果: '从看不见的地方来一下，专挑最软处。',
    描述: '从看不见的地方来一下，专挑颈侧、肋下这些最软的地方。造成 240 点伤害，无视目标 30% 减伤；冷却 2 回合。',
    effects: [
      { type: 'pierce', value: 0.3, raw: '无视目标 30% 减伤' },
      { type: 'damage', target: 'enemy', value: 240, raw: '造成 240 点伤害' }
    ]
  },
  星河蛊: {
    效果: '一条星河倒挂下来，星星一颗颗砸下来。',
    描述: '一条星河倒挂下来，星星一颗颗砸下来，砸到的地方都是坑。对敌方全体各造成 8,000 点伤害；冷却 5 回合。',
    effects: [{ type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' }]
  },
  星念蛊: {
    效果: '一个念头升上去，天上的星就应了一声。',
    描述: '一个念头升上去，天上的星应了一声，星光便成片压下来。对敌方全体各造成 8,000 点伤害；冷却 5 回合。',
    effects: [{ type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' }]
  },
  鬼叫蛊: {
    效果: '一声鬼叫，声音钻进脑子里搅。',
    描述: '一声鬼叫，声音不往耳朵里走，直往脑子里钻，搅得人站不稳。对敌方全体各造成 2,400 点伤害；冷却 4 回合。',
    effects: [{ type: 'damage', target: 'enemy_all', value: 2400, raw: '敌方全体各受 2,400 点伤害' }]
  },
  雷锤蛊: {
    效果: '一柄雷凝成的锤子砸下来，落地一声炸。',
    描述: '一柄雷凝成的锤子砸下来，落地一声炸，炸开的电弧四处乱窜。对敌方全体各造成 8,000 点伤害；冷却 5 回合。',
    effects: [{ type: 'damage', target: 'enemy_all', value: 8000, raw: '敌方全体各受 8,000 点伤害' }]
  },
  水箭蛊: {
    效果: '一道水箭射出去，看着软，打上生疼。',
    描述: '一道水箭射出去，看着软，打上生疼，力道全在箭头上。造成 124 点伤害；冷却 1 回合。',
    effects: [{ type: 'damage', target: 'enemy', value: 124, raw: '造成 124 点伤害' }]
  },
  溪流蛊: {
    效果: '一道溪流绕过去，水一层层浸上来。',
    描述: '一道溪流绕过去，水一层层浸上来，浸得越久越沉，打上去也越重。造成 124 点水道伤害，每次命中叠一层潮湿（越湿伤害越高）；无冷却。',
    effects: []
  },
  泉蛋蛊: {
    效果: '一枚泉蛋砸开，水裹着石头一起冲。',
    描述: '一枚泉蛋砸开，里面的水裹着碎石一起冲出来，冲得人站不住。造成 9,500 点伤害，自身力量 +20%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  }
};

function fixCodex(arr) {
  const idx = {}; arr.forEach(x => { idx[x['名称']] = x; });
  let n = 0; const miss = [];
  for (const nm in P) {
    const x = idx[nm]; if (!x) { miss.push(nm); continue; }
    x['效果'] = P[nm].效果; x['描述'] = P[nm].描述; x['机制陈述'] = P[nm].描述; x['简介'] = P[nm].效果;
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