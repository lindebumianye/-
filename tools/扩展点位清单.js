/* L3 批次清单扩展：把本批点位追加进 styles/place_art/manifest.json
   跑法：node tools/扩展点位清单.js
   口径：blob = 点位名 + 点位名·深处；mode=land 整块源画直铺（硬切、不羽化、不模糊），
        mode=water 沿用内水外滩分层（既有 w01–w11）。
   批次表改这里即可；已有条目不会被覆盖。 */
const fs = require('fs');
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const W = E.WORLD;
const MAN = path.join(__dirname, '..', 'styles', 'place_art', 'manifest.json');

const BATCH = [
  { name: '凤凰山', slug: 'w12', mode: 'land' },
  { name: '百炼山', slug: 'w13', mode: 'land' },
  { name: '花果山', slug: 'w14', mode: 'land' },
  { name: '黄果山', slug: 'w15', mode: 'land' },
  { name: '云竹山脉', slug: 'w16', mode: 'land' },
  { name: '紫竹山', slug: 'w17', mode: 'land' },
  { name: '火炭山', slug: 'w18', mode: 'land' },
  { name: '栖凰顶', slug: 'w19', mode: 'land' },
  { name: '腐臭烂泥山', slug: 'w20', mode: 'land' },
  { name: '顽石滩', slug: 'w21', mode: 'land' },
  { name: '悲风山脉', slug: 'w22', mode: 'land' },
  { name: '龟背山', slug: 'w23', mode: 'land' },
  { name: '白骨原', slug: 'w24', mode: 'land' },
  { name: '黄金山', slug: 'w25', mode: 'land' },
  { name: '月兰花海', slug: 'w26', mode: 'land' },
  { name: '地下溶洞·灵泉', slug: 'w27', mode: 'land' },
  { name: '月兰花田', slug: 'w28', mode: 'land' },
  { name: '大瀑布', slug: 'w29', mode: 'land' },
  { name: '深潭·苦贝', slug: 'w30', mode: 'land' },
  { name: '溪流分支', slug: 'w31', mode: 'land' },
  { name: '野松林', slug: 'w32', mode: 'land' },
  { name: '狗熊岭', slug: 'w33', mode: 'land' },
  { name: '月下竹林', slug: 'w34', mode: 'land' },
  { name: '山鹿草甸', slug: 'w35', mode: 'land' },
  { name: '山溪瀑布', slug: 'w36', mode: 'land' },
  { name: '猴群石林', slug: 'w37', mode: 'land' },
  { name: '毒虫崖', slug: 'w38', mode: 'land' },
  { name: '狮子岭', slug: 'w39', mode: 'land' },
  { name: '黑棘林', slug: 'w40', mode: 'land' },
  { name: '寒潭', slug: 'w41', mode: 'land' },
  { name: '铁鳞坡', slug: 'w42', mode: 'land' },
  { name: '刺棘林', slug: 'w43', mode: 'land' },
  { name: '豺狼领地', slug: 'w44', mode: 'land' },
  { name: '赤炎坡', slug: 'w45', mode: 'land' },
  { name: '义天山', slug: 'w46', mode: 'land' },
  { name: '悬磁山·雷磁山', slug: 'w47', mode: 'land' },
  { name: '雷流山', slug: 'w48', mode: 'land' },
  { name: '百兽山', slug: 'w49', mode: 'land' },
  { name: '三叉山', slug: 'w50', mode: 'land' },
  { name: '飞猴山', slug: 'w51', mode: 'land' },
  { name: '蜈蚣峡谷', slug: 'w52', mode: 'land' },
  { name: '铁牙山', slug: 'w53', mode: 'land' },
  { name: '玄冥山', slug: 'w54', mode: 'land' },
  { name: '剑断山谷', slug: 'w55', mode: 'land' },
  { name: '白骨山', slug: 'w56', mode: 'land' },
  { name: '紫幽山', slug: 'w57', mode: 'land' },
  { name: '巴家', slug: 'w58', mode: 'land' },
  { name: '乔家', slug: 'w59', mode: 'land' },
  { name: '蟾鸣山·贾家', slug: 'w60', mode: 'land' },
  { name: '罗家·天蓝山', slug: 'w61', mode: 'land' },
  { name: '武家·武仪山', slug: 'w62', mode: 'land' },
  { name: '侯家', slug: 'w63', mode: 'land' },
  { name: '影宗', slug: 'w64', mode: 'land' },
  { name: '夏家', slug: 'w65', mode: 'land' },
  { name: '柴家·人烟山', slug: 'w66', mode: 'land' },
  { name: '池家', slug: 'w67', mode: 'land' },
  { name: '翼家', slug: 'w68', mode: 'land' },
  { name: '羊家·鬼手山', slug: 'w69', mode: 'land' },
  { name: '五毒教', slug: 'w70', mode: 'land' },
  { name: '姚家', slug: 'w71', mode: 'land' },
  { name: '飞家', slug: 'w72', mode: 'land' },
  { name: '西部群山', slug: 'w73', mode: 'land' },
  { name: '东南群山', slug: 'w74', mode: 'land' },
  { name: '人烟山脉', slug: 'w75', mode: 'land' },
  { name: '轰雷山·禁地', slug: 'w76', mode: 'land' },
  { name: '弑魂大凹地', slug: 'w77', mode: 'land' },
  { name: '江心大漩涡·尸皇芋顶天', slug: 'w78', mode: 'land' },
];

const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));

for (const it of BATCH) {
  if (man['点位'][it.name]) { console.log('跳过已存在', it.name); continue; }
  const deep = it.name + '·深处';
  let r0 = 1e9, r1 = -1, c0 = 1e9, c1 = -1, cnt = 0, deepCnt = 0;
  for (let r = 0; r < W.grid.length; r++) {
    for (let c = 0; c < W.grid[r].length; c++) {
      const t = W.grid[r][c];
      if (t !== it.name && t !== deep) continue;
      cnt++; if (t === deep) deepCnt++;
      if (r < r0) r0 = r; if (r > r1) r1 = r;
      if (c < c0) c0 = c; if (c > c1) c1 = c;
    }
  }
  const w = c1 - c0 + 1, h = r1 - r0 + 1;
  // land：整块都是内圈，mask 全 '#'；water 岸格判定留待清单脚本另算
  const mask = Array.from({ length: h }, () => '#'.repeat(w));
  man['点位'][it.name] = {
    slug: it.slug, r0, c0, w, h,
    边缘格数: cnt, 深处格数: deepCnt, 总格数: cnt,
    mask, mode: it.mode,
  };
  console.log('加入', it.name, it.slug, it.mode, `r${r0} c${c0} ${w}x${h} 格数=${cnt}`);
}

fs.writeFileSync(MAN, JSON.stringify(man, null, 2), 'utf8');
console.log('manifest 共', Object.keys(man['点位']).length, '处');
