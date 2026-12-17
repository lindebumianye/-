// v0.5.36 版本戳：图鉴与机制（已剥离蛊铺/行商/赌石）
const fs = require('fs');
const ROOT = 'E:/安卓工程';
const VER = 'v0.5.36';
const PATCH = 36;
const 说明 = 'v0.5.36 图鉴与蛊虫机制上线（已剥离无关改动）：①图鉴 638 → 667 条：三气仙蛊拆成天气/地气/人气三只八转气道仙蛊、爱生离改名爱别离、补 24 条流派空位、新增浪子蛊、重名蛊按口径删除；②蛊虫数值改到新锚点（真元 36/165/700/2800…，纯伤 124/240/950/2850…），取消越转加价与转数硬门槛，越转只受真元总量限制；③豕系与熊力蛊按原著改为永久力量：白豕/黑豕每 2 游戏日 +1、上限 10，熊力每 3 游戏日 +1、上限 30，棕熊本力与十斤/一钧/十钧之力使用即加、用完即消，同名蛊不叠加；④四条玩法蛊落地：纸鹤蛊（世界频道前 50 条免费，之后每条耗一只）、幡然蛊与浪子蛊（两只即可拆蛊，幡然退部分材料、浪子退全部）、书虫（记录合炼并抄成「手抄配方」可交易）；⑤多转系列：驭兽蛊/奴隶蛊一至五转在图鉴标出转数范围，系统给蛊与战斗掉落都按玩家转数取不超出的最高档；⑥舍利蛊改回原著「同转连用三枚到本转巅峰」；⑦首领标记修正：野猪王补 boss（此后只有奴隶蛊能抓），普通怪不再被误判为首领。本版 engine.js 由线上 v0.5.33 基线逐段合并图鉴差异生成，未包含蛊铺/行商/赌石任何内容。';

const files = ['BUILD_ID.json', 'app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'];
for (const f of files) {
  const p = ROOT + '/' + f;
  if (!fs.existsSync(p)) { console.log('缺文件 ' + f); continue; }
  const d = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  d.build_id = VER; d.hotfix_version = VER; d.patch = PATCH; d.说明 = 说明;
  d['版本提升记录'] = {
    '日期': '2026-12-14',
    '从': 'v0.5.35',
    '到': VER,
    '依据': '只上线图鉴与蛊虫机制，剥离蛊铺/行商/赌石',
    'versionCode': PATCH,
    '备注': 'engine.js 以线上 v0.5.33 基线合并图鉴差异，逐段核对'
  };
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n', 'utf8');
  console.log('已写 ' + f + ' → ' + d.build_id);
}