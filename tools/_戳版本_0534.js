// v0.5.34 版本戳：把 BUILD_ID 四处副本统一改成 v0.5.34，并写入本版说明
const fs = require('fs');
const ROOT = 'E:/安卓工程';
const VER = 'v0.5.34';
const PATCH = 34;
const 说明 = 'v0.5.34 图鉴与蛊虫机制整体上线（本地图鉴线首次上服）：①图鉴 638 → 667 条：三气仙蛊拆成三只八转气道仙蛊（天气/地气/人气）、爱生离改名爱别离、补 24 条流派空位、新增浪子蛊、重名蛊按口径删除（多胎蛊/草人蛊/火炉蛊/黑白豕蛊/豕蛊/冰刃蛊/五大飞僵等）；②蛊虫数值全线改到新锚点（真元 36/165/700/2800…，纯伤单体 124/240/950/2850…），取消越转加价倍率，越转只受真元总量限制；③豕系与熊力蛊按原著改为永久力量：白豕/黑豕每 2 游戏日 +1、上限 10（一猪之力），熊力蛊每 3 游戏日 +1、上限 30（一熊之力），棕熊本力蛊使用即 +30 永久力量，同名不叠加；④四条玩法蛊落地：纸鹤蛊（世界频道前 50 条免费，之后每条耗一只）、幡然蛊与浪子蛊（合炼可拆蛊：放入一只待拆蛊 + 一只幡然/浪子即可开炼，幡然退部分材料、浪子退全部材料）、书虫（记录本次合炼配方并抄成「手抄配方」可交易）；⑤首领标记修正：野猪王补 boss 标记（此后只有奴隶蛊能抓），普通怪不再被误判为首领（驭兽蛊可正常抓普通野兽）。热更包下发 engine.js + BUILD_ID.json（客户端读新字段）；服务端同步 engine.js / server/index.js / 图鉴数据。';

const files = ['BUILD_ID.json', 'app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'];
const bak = ROOT + '/.backup_v0534_20261214';
fs.mkdirSync(bak, { recursive: true });
for (const f of files) {
  const p = ROOT + '/' + f;
  if (!fs.existsSync(p)) { console.log('缺文件 ' + f); continue; }
  fs.copyFileSync(p, bak + '/' + f.replace(/[\/]/g, '_') + '.bak');
  const d = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  d.build_id = VER;
  d.hotfix_version = VER;
  d.patch = PATCH;
  d.说明 = 说明;
  d['版本提升记录'] = {
    '日期': '2026-12-14',
    '从': 'v0.5.33',
    '到': VER,
    '依据': '图鉴与蛊虫机制整体上线（用户：把图鉴和相关机制更新上去）',
    'versionCode': PATCH,
    '备注': '首次把图鉴线（667 条）同步到线上；热更包为 engine.js + BUILD_ID.json'
  };
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n', 'utf8');
  console.log('已写 ' + f + '  build_id=' + d.build_id + ' patch=' + d.patch);
}