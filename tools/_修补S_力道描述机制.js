// 描述与机制 第 2 批：力道 46 条（43 战斗 + 3 图鉴）
// 原则：数值锚点不动（1转36/2转165/3转700/4转2800/5转11200，4转伤害 2850），
//       只拆同模板：原来 9 条「2850+力量20%」与 6 条「全属性+20%」，
//       各给一个引擎支持的小机制做辨识度（群体/破防/灼烧/护盾/净化/偷攻/消耗自身）。
// 用法：node tools\_修补S_力道描述机制.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补S_力道_20261214');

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
  // ============ 1 转 ============
  白豕蛊: {
    效果: '借白豕的蛮肉把身架撑开，皮肉绷紧，气力涨两成半。',
    描述: '借白豕的蛮肉把身架撑开，皮肉绷紧，气力涨两成半。力量 +25%，持续 3 回合；冷却 2 回合。',
    effects: [{ type: 'buff', stat: '力量', delta: 25, unit: '%', target: 'self', raw: '力量 +25%' }]
  },
  粉豕蛊: {
    效果: '养在空窍里慢慢长肉，日子越久底子越厚。',
    描述: '养在空窍里慢慢长肉，每过五日力气沉一分，长到十点便不再长。被动：每 5 游戏日力量 +1，最高 +10；不占战斗回合，不消耗自身。',
    effects: [{ type: 'buff', stat: '力量', delta: 1, unit: '点', target: 'self', raw: '力量 +1' }, { type: 'passive', raw: '被动' }]
  },
  花豕蛊: {
    效果: '花豕性温，养得越久，根骨越扎实。',
    描述: '花豕性温，养得越久根骨越扎实，力气是慢慢渗进骨头里的。被动：每 5 游戏日力量 +1，最高 +10；不占战斗回合，不消耗自身。',
    effects: [{ type: 'buff', stat: '力量', delta: 1, unit: '点', target: 'self', raw: '力量 +1' }, { type: 'passive', raw: '被动' }]
  },
  黄骆天牛蛊: {
    效果: '黄骆天牛的腿脚最耐，借它的脚力，跑得快也站得稳。',
    描述: '黄骆天牛腿脚最耐，借它的脚力，跑得快、站得也稳。速度 +6、闪避 +6%，持续 3 回合；冷却 2 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: 6, unit: '点', target: 'self', raw: '速度 +6' },
      { type: 'buff', stat: '闪避', delta: 6, unit: '%', target: 'self', raw: '闪避 +6%' }
    ]
  },
  龙丸蛐蛐蛊: {
    效果: '蛐蛐善蹦，一弹就是半丈远，落地便换了方位。',
    描述: '蛐蛐善蹦，一弹就是半丈远，落地时人已经换了方位。闪避 +15%，持续 2 回合；冷却 2 回合。',
    effects: [{ type: 'buff', stat: '闪避', delta: 15, unit: '%', target: 'self', raw: '闪避 +15%' }]
  },
  蛮力天牛蛊: {
    效果: '天牛顶树那股死力气，一头顶出去，树都得晃。',
    描述: '天牛顶树那股死力气，一头顶出去，树都得晃三晃。力量 +20%，持续 2 回合；冷却 2 回合。',
    effects: [{ type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '力量 +20%' }]
  },
  熊力蛊: {
    效果: '捏碎蛊壳，一股蛮力自筋骨里涨起来。',
    描述: '捏碎蛊壳，一股蛮力自筋骨里涨起来，抬手便多三分气力。力量 +30，持续 5 回合；冷却 5 回合。',
    effects: [{ type: 'buff', stat: '力量', delta: 30, unit: '点', target: 'self', raw: '力量 +30' }]
  },

  // ============ 2 转 ============
  搏斗蛊: {
    效果: '近身缠上就不撒手，越打越顺手。',
    描述: '近身缠上就不撒手，拳脚往同一处招呼，越打越顺手。自身伤害 +20%，持续 3 回合；冷却 2 回合。',
    effects: [{ type: 'buff', stat: '伤害', delta: 20, unit: '%', target: 'self', raw: '自身伤害 +20%' }]
  },
  大力蛊: {
    效果: '五十个呼吸里力气翻倍，过后手脚发软。',
    描述: '五十个呼吸里力气翻倍，过后手脚发软。力量 +100%，持续 1 回合；冷却 3 回合。',
    effects: [{ type: 'buff', stat: '力量', delta: 100, unit: '%', target: 'self', raw: '力量 +100%' }]
  },
  十斤之力蛊: {
    效果: '吞一只长十斤力，吞十只便是百斤。',
    描述: '吞一只长十斤力，吞十只便是百斤。力量永久 +10，最高叠到 +100；用完这只蛊就没了，不占战斗回合。',
    effects: [
      { type: 'buff', stat: '力量', delta: 10, unit: '点', target: 'self', raw: '力量永久 +10（上限 +100）' },
      { type: 'consume', raw: '使用后消耗自身' }
    ]
  },
  旋踵蛊: {
    效果: '脚尖一转就是半圈，转身快得看不清影子。',
    描述: '脚尖一转就是半圈，转身快得看不清影子。速度 +8、命中 +12%、闪避 +10%，持续 3 回合；冷却 2 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: 8, unit: '点', target: 'self', raw: '速度 +8' },
      { type: 'buff', stat: '命中', delta: 12, unit: '%', target: 'self', raw: '命中 +12%' },
      { type: 'buff', stat: '闪避', delta: 10, unit: '%', target: 'self', raw: '闪避 +10%' }
    ]
  },

  // ============ 3 转 ============
  白象元力蛊: {
    效果: '身后浮起一头白象虚影，象鼻一卷便是千钧。',
    描述: '身后浮起一头白象虚影，象鼻一卷便是千钧。力量 +30，持续 3 回合；冷却 3 回合。',
    effects: [{ type: 'buff', stat: '力量', delta: 30, unit: '点', target: 'self', raw: '力量 +30' }]
  },
  驰马骏力蛊: {
    效果: '一道马影踏空而来，四蹄生风。',
    描述: '一道马影踏空而来，四蹄生风，人跟着就轻了。速度 +15、命中 +16%、闪避 +10%，持续 3 回合；冷却 3 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: 15, unit: '点', target: 'self', raw: '速度 +15' },
      { type: 'buff', stat: '命中', delta: 16, unit: '%', target: 'self', raw: '命中 +16%' },
      { type: 'buff', stat: '闪避', delta: 10, unit: '%', target: 'self', raw: '闪避 +10%' }
    ]
  },
  黑蟒缠力蛊: {
    效果: '一条黑蟒虚影绕上身，绞杀之力越收越紧。',
    描述: '一条黑蟒虚影绕上身，缠住的地方一寸寸收紧，绞杀之力越缠越狠。自身伤害 +20%，持续 3 回合；冷却 3 回合。',
    effects: [{ type: 'buff', stat: '伤害', delta: 20, unit: '%', target: 'self', raw: '自身伤害 +20%' }]
  },
  石龟负力蛊: {
    效果: '石龟壳覆在身上，压得住千斤，也扛得住砸。',
    描述: '石龟壳覆在身上，压得住千斤，也扛得住砸。防御 +20%，持续 3 回合；冷却 3 回合。',
    effects: [{ type: 'buff', stat: '防御', delta: 20, unit: '%', target: 'self', raw: '防御 +20%' }]
  },
  熊豪蛊: {
    效果: '化出一头熊豪的悍劲，一撞之威，蛊壳当场就碎。',
    描述: '化出一头熊豪的悍劲，一撞之威，蛊壳当场就碎。力量 +40，持续 3 回合；用后消耗自身。',
    effects: [
      { type: 'buff', stat: '力量', delta: 40, unit: '点', target: 'self', raw: '力量 +40' },
      { type: 'consume', raw: '使用后消耗自身' }
    ]
  },
  大力屙屎蛊: {
    效果: '一泻千里，泼出去的东西带毒，沾上就烂。',
    描述: '一泻千里，泼出去的东西带毒，沾上就烂，眼睛里进了就更看不清。敌方全体各受 950 点伤害、叠 2 层中毒，速度 -10、命中 -14%，持续 2 回合；冷却 3 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 950, count: 1, raw: '敌方全体各受 950 点伤害' },
      { type: 'status', name: '中毒', layers: 2, target: 'enemy', raw: '附加 2 层中毒' },
      { type: 'buff', stat: '速度', delta: -10, unit: '点', target: 'enemy', raw: '目标速度 -10' },
      { type: 'buff', stat: '命中', delta: -14, unit: '%', target: 'enemy', raw: '目标命中 -14%' }
    ]
  },
  蓄力蛊: {
    效果: '蹲身蓄势，当回合不动，把气力一次砸出。',
    描述: '蹲身蓄势，当回合不动（自身定身 1 回合），把攒下的气力一次砸出 950 点伤害；冷却 3 回合。〔真延迟爆发尚未实装，当前为当回合结算〕',
    effects: [
      { type: 'damage', target: 'enemy', value: 950, 延迟: true, raw: '结算 950 点伤害' },
      { type: 'self_skip', turns: 1, raw: '使用当回合跳过行动进入蓄力' }
    ]
  },
  自力更生蛊: {
    效果: '不求人，靠自己把气血一寸寸挣回来。',
    描述: '不求人，靠自己把气血一寸寸挣回来。每回合结束恢复自身最大生命 10%，持续 3 回合；冷却 3 回合。',
    effects: [{ type: 'heal_pct', value: 0.1, raw: '每回合恢复自身最大生命 10%' }]
  },
  一钧之力蛊: {
    效果: '一钧三十斤，吞下去便是三十斤的力气。',
    描述: '一钧三十斤，吞下去便是三十斤的力气。力量永久 +30，最高叠到 +300；用完这只蛊就没了，不占战斗回合。',
    effects: [
      { type: 'buff', stat: '力量', delta: 30, unit: '点', target: 'self', raw: '力量永久 +30（上限 +300）' },
      { type: 'consume', raw: '使用后消耗自身' }
    ]
  },

  // ============ 4 转 · 伤害型 ============
  霸力蛊: {
    效果: '一股霸道力气灌进手臂，砸下去不讲道理。',
    描述: '一股霸道力气灌进手臂，砸下去不讲道理。对目标造成 2,850 点伤害，自身力量 +20%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  },
  暴力蛊: {
    效果: '只剩蛮横，先砸了再说。',
    描述: '什么都不想，只剩一股蛮横，先砸了再说。对目标造成 2,850 点伤害，自身力量 +20%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  },
  费力蛊: {
    效果: '把全身力气都灌进这一下，打完自己先喘。',
    描述: '把全身力气都灌进这一下，打完自己先喘。对目标造成 2,850 点伤害，自身力量 +20%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '力量', delta: 20, unit: '%', target: 'self', raw: '自身力量 +20%' }
    ]
  },
  横冲蛊: {
    效果: '横着撞过去，挡路的都得飞。',
    描述: '横着撞过去，挡路的都得飞，撞上的人脚下先乱了。对目标造成 2,850 点伤害，目标速度 -12，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '速度', delta: -12, unit: '点', target: 'enemy', raw: '目标速度 -12' }
    ]
  },
  横冲直撞蛊: {
    效果: '不管不顾一路撞到底，挡在前面的一起飞。',
    描述: '不管不顾，一路撞到底，挡在前面的一起飞。对敌方全体各造成 1,900 点伤害；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy_all', value: 1900, raw: '敌方全体各受 1,900 点伤害' }
    ]
  },
  龙象巨力蛊: {
    效果: '龙象之力，一象十牛。',
    描述: '龙象之力，一象十牛，抬手就把地面拍出个坑。对目标造成 2,850 点伤害，自身力量 +35%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '力量', delta: 35, unit: '%', target: 'self', raw: '自身力量 +35%' }
    ]
  },
  龙行虎步蛊: {
    效果: '龙行虎步，气势先压人三分。',
    描述: '龙行虎步，气势先压人三分，脚下也跟着轻快。对目标造成 2,850 点伤害，自身速度 +15，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'buff', stat: '速度', delta: 15, unit: '点', target: 'self', raw: '自身速度 +15' }
    ]
  },
  青牛劳力蛊: {
    效果: '青牛拉犁的笨力气，慢，但压得住。',
    描述: '青牛拉犁的笨力气，慢是慢，压得住。对目标造成 2,850 点伤害，自身获得 1,200 点护盾；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'shield', target: 'self', value: 1200, raw: '获得 1,200 点护盾' }
    ]
  },
  一蹴而就蛊: {
    效果: '一步踏出，力从地起，一击而就。',
    描述: '一步踏出，力从地起，一击而就——护甲再厚也挡不住这一下。对目标造成 2,850 点伤害，无视目标 30% 减伤；冷却 4 回合。',
    effects: [
      { type: 'pierce', value: 0.3, raw: '无视目标 30% 减伤' },
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' }
    ]
  },
  火力蛊: {
    效果: '力如火，一点就炸。',
    描述: '力如火，一点就炸，炸完还在烧。对目标造成 2,850 点伤害，附加 2 层灼烧；冷却 4 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 2850, raw: '造成 2,850 点伤害' },
      { type: 'status', name: '灼烧', layers: 2, target: 'enemy', raw: '附加 2 层灼烧' }
    ]
  },

  // ============ 4 转 · 属性型 ============
  地力蛊: {
    效果: '脚踩大地，借它的沉厚。',
    描述: '脚踩大地，借它的沉厚，站得越稳力越沉。全属性 +20%，并获得 800 点护盾，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '全属性', delta: 20, unit: '%', target: 'self', raw: '全属性 +20%' },
      { type: 'shield', target: 'self', value: 800, raw: '获得 800 点护盾' }
    ]
  },
  惯力蛊: {
    效果: '余力不停，一路惯下去，收都收不住。',
    描述: '余力不停，一路惯下去，收都收不住。全属性 +20%，持续 4 回合（比同转同类多撑一回合）；冷却 4 回合。',
    持续: 4,
    effects: [{ type: 'buff', stat: '全属性', delta: 20, unit: '%', target: 'self', raw: '全属性 +20%' }]
  },
  全力以赴蛊: {
    效果: '倾尽全力，把底子全掏出来。',
    描述: '倾尽全力，把底子全掏出来，不留余地。全属性 +25%，持续 3 回合；冷却 4 回合。',
    effects: [{ type: 'buff', stat: '全属性', delta: 25, unit: '%', target: 'self', raw: '全属性 +25%' }]
  },
  水力蛊: {
    效果: '力如水，柔而不断，冲得开也缠得住。',
    描述: '力如水，柔而不断，冲得开也缠得住，顺势把身上的杂气也冲走。全属性 +20%，并净化自身 1 个减益，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '全属性', delta: 20, unit: '%', target: 'self', raw: '全属性 +20%' },
      { type: 'cleanse', count: 1, target: 'self', raw: '净化自身 1 个减益' }
    ]
  },
  借力蛊: {
    效果: '借他人之力为己用，对面越用力，自己越占便宜。',
    描述: '借他人之力为己用，对面越用力，自己越占便宜。全属性 +20%，目标攻击 -15%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '全属性', delta: 20, unit: '%', target: 'self', raw: '全属性 +20%' },
      { type: 'buff', stat: '攻击', delta: -15, unit: '%', target: 'enemy', raw: '目标攻击 -15%' }
    ]
  },
  群力蛊: {
    效果: '众力合一，一个人的身上压着一群人的劲。',
    描述: '众力合一，一个人的身上压着一群人的劲。全属性 +25%，持续 3 回合；冷却 4 回合。',
    effects: [{ type: 'buff', stat: '全属性', delta: 25, unit: '%', target: 'self', raw: '全属性 +25%' }]
  },
  棕熊本力蛊: {
    效果: '棕熊的本力，一掌拍碎石头。',
    描述: '棕熊的本力，一掌拍碎石头，蛊壳也跟着碎。全属性 +25%，持续 3 回合；用后消耗自身。',
    effects: [
      { type: 'buff', stat: '全属性', delta: 25, unit: '%', target: 'self', raw: '全属性 +25%' },
      { type: 'consume', raw: '使用后消耗自身' }
    ]
  },

  // ============ 4 转 · 状态型 ============
  狂暴蛊: {
    效果: '狂性大发，出手快得没边。',
    描述: '狂性大发，出手快得没边，眼睛也毒。速度 +20、命中 +22%、闪避 +14%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'buff', stat: '速度', delta: 20, unit: '点', target: 'self', raw: '速度 +20' },
      { type: 'buff', stat: '命中', delta: 22, unit: '%', target: 'self', raw: '命中 +22%' },
      { type: 'buff', stat: '闪避', delta: 14, unit: '%', target: 'self', raw: '闪避 +14%' }
    ]
  },
  龙胆蛊: {
    效果: '龙胆入腹，什么都不怕。',
    描述: '龙胆入腹，什么都不怕，手上的劲也跟着涨。获得 1 层威慑免疫（遇定身/睡眠/沉默/麻痹/冻结/封印/失声时判定即消耗），自身伤害 +10%，持续 3 回合；冷却 4 回合。',
    effects: [
      { type: 'status', name: '威慑免疫', layers: 1, target: 'self', raw: '获得 1 层威慑免疫' },
      { type: 'buff', stat: '伤害', delta: 10, unit: '%', target: 'self', raw: '自身伤害 +10%' }
    ]
  },
  奋战蛊: {
    效果: '一声呐喊，先把自己喊热了。',
    描述: '一声呐喊，先把自己喊热了，出手一次比一次重。自身伤害 +30%，持续 2 回合；冷却 4 回合。',
    effects: [{ type: 'buff', stat: '伤害', delta: 30, unit: '%', target: 'self', raw: '自身伤害 +30%' }]
  },
  十钧之力蛊: {
    效果: '十钧三百斤，吞下去连骨头都沉了。',
    描述: '十钧三百斤，吞下去连骨头都沉了。力量永久 +100，最高叠到 +1,000；用完这只蛊就没了，不占战斗回合。',
    effects: [
      { type: 'buff', stat: '力量', delta: 100, unit: '点', target: 'self', raw: '力量永久 +100（上限 +1,000）' },
      { type: 'consume', raw: '使用后消耗自身' }
    ]
  },

  // ============ 5 转 ============
  背水一战蛊: {
    效果: '退无可退，反而生出十倍狠劲。',
    描述: '背水一战，退无可退，反而生出十倍狠劲。对目标造成 9,500 点伤害，自身力量 +30%，持续 3 回合；冷却 5 回合。',
    effects: [
      { type: 'damage', target: 'enemy', value: 9500, raw: '造成 9,500 点伤害' },
      { type: 'buff', stat: '力量', delta: 30, unit: '%', target: 'self', raw: '自身力量 +30%' }
    ]
  },
  龙力蛊: {
    效果: '真龙之力，判定必成。',
    描述: '真龙之力，压得人喘不过气，判定必成。下一次判定成功率 +30%（本场战斗内有效）；冷却 5 回合。',
    effects: [{ type: 'buff', stat: '判定成功率', delta: 30, unit: '%', target: 'self', raw: '下一次判定成功率 +30%' }]
  },

  // ============ 只在图鉴、不在战斗表 ============
  百战不殆蛊: {
    效果: '百战不殆，靠的是每一次都不出错。',
    描述: '百战不殆，靠的不是运气，是每一次都不出错。下一次判定成功率 +30%；用后消耗自身。',
    effects: []
  },
  兽力胎盘蛊: {
    效果: '一枚血肉胎盘里养着兽力，未长成前强催会反噬。',
    描述: '一枚血肉胎盘里养着兽力，脉络还连着蛊师自身，尚未长成，强行催动会反噬。当前版本暂不可使用。',
    effects: []
  },
  黑豕蛊: {
    效果: '黑豕最能熬，养久了力气自己往里长。',
    描述: '黑豕最能熬，养久了力气自己往里长，一天一分，长到十点为止。被动：每 5 游戏日力量 +1，最高 +10；不占战斗回合，不消耗自身。',
    effects: []
  }
};

// 力道里其它条目（未在 P 中出现）保持原样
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
  console.log('  ' + f.padEnd(30) + ' 同步 ' + n + ' 条');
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
      console.log('  runtime\\修订图鉴数据.js'.padEnd(30) + ' 同步 ' + n + ' 条');
    }
  }
}

function patchOne(g, nm) {
  const p = P[nm]; if (!p) return false;
  if (Array.isArray(p.effects) && p.effects.length) g.effects = JSON.parse(JSON.stringify(p.effects));
  if (p.持续 != null) g['持续'] = p.持续;
  g['机制陈述'] = p.描述;
  return true;
}
let cn = 0;
for (const f of ['蛊虫战斗表.json', 'runtime\\蛊虫战斗表.json']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  const doc = readJSON(file); let n = 0;
  for (const nm in doc['蛊虫']) {
    const g = doc['蛊虫'][nm];
    if (g && typeof g === 'object' && !Array.isArray(g) && patchOne(g, nm)) n++;
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + f.padEnd(30) + ' 改 ' + n + ' 条'); cn = n;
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