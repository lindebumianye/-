/* 从 engine.js WORLD.grid 提取格名，对照皮肤注册表统计适配；
   并把未命中格名按 山野外 / 水域江滩 / 势力驻地 三归类。 */
const fs=require('fs');
const e=fs.readFileSync('E:/安卓工程/engine.js','utf8');
const at=e.indexOf('grid: [', e.indexOf('const WORLD'));
const arrStart=e.indexOf('[',at);
let depth=0,i=arrStart,inStr=false,esc=false,arrEnd=-1;
for(;i<e.length;i++){const ch=e[i];
  if(inStr){if(esc)esc=false;else if(ch==='\\')esc=true;else if(ch==='"')inStr=false;continue;}
  if(ch==='"')inStr=true;else if(ch==='[')depth++;else if(ch===']'){depth--;if(depth===0){arrEnd=i;break;}}}
const grid=JSON.parse(e.slice(arrStart,arrEnd+1));
const freq=new Map();
for(const row of grid)for(const c of row)freq.set(c,(freq.get(c)||0)+1);
const total=grid.length*grid[0].length;
console.log(`WORLD.grid ${grid.length}x${grid[0].length} 总格 ${total} 不同格名 ${freq.size}`);

const MOUNTAIN=new Set(["山岩","凤凰山","剑断山谷","玄冥山","西部群山","黄果山","百炼山","百兽山","花果山","蜈蚣峡谷","弑魂大凹地","顽石滩","悲风山脉","栖凰顶","云竹山脉","紫竹山","火炭山","悬磁山·雷磁山","腐臭烂泥山","人烟山脉","白骨山","雷流山","东南群山","黄果山·深处","玄冥山·深处","悲风山脉·深处","剑断山谷·深处","百炼山·深处","栖凰顶·深处","人烟山脉·深处","云竹山脉·深处","凤凰山·深处","西部群山·深处","百兽山·深处","白骨山·深处","雷流山·深处","花果山·深处","紫竹山·深处","火炭山·深处","东南群山·深处","悬磁山·雷磁山·深处","腐臭烂泥山·深处","蜈蚣峡谷·深处","弑魂大凹地·深处","顽石滩·深处","赤炎坡","毒虫崖","龟背山","狮子岭","轰雷山·禁地","猴群石林","铁鳞坡","狗熊岭","黄金山","赤炎坡·深处","毒虫崖·深处","龟背山·深处","狮子岭·深处","轰雷山·禁地·深处","猴群石林·深处","铁鳞坡·深处","狗熊岭·深处","黄金山·深处", "紫幽山", "纯白雪山", "铁牙山", "三叉山", "飞猴山", "义天山", "紫幽山·深处", "纯白雪山·深处", "铁牙山·深处", "三叉山·深处", "飞猴山·深处", "义天山·深处"]);
const WATER=new Set(["赤龙江","黄龙江","碧龙江","黄龙江入海口","江心大漩涡·尸皇芋顶天","江心大漩涡·尸皇芋顶天·深处","黄龙江入海口·深处","大瀑布","山溪瀑布","地下溶洞·灵泉","深潭·苦贝","寒潭","溪流分支","渡口","大瀑布·深处","山溪瀑布·深处","地下溶洞·灵泉·深处","深潭·苦贝·深处","寒潭深处","溪流分支·深处","浅滩", "毒水瀑布", "毒水瀑布·深处", "碧口", "深水", "碧湾", "江湾", "深潭", "黄口", "黄湾", "深淤", "江口", "黄龙江支流"]);
const ROAD=new Set(['路']),BONE=new Set(['白骨原','白骨原·深处']);
const MEADOW=new Set(['豺狼领地','山鹿草甸','豺狼领地·深处','山鹿草甸·深处']);
const ORCHID=new Set(['月兰花海','月兰花田','月兰花海·深处','月兰花田·深处']);
const BLACKTHORN=new Set(['黑棘林','黑棘林·深处']),WILDPINE=new Set(['野松林','野松林·深处']);
const MOONBAMBOO=new Set(['月下竹林','月下竹林·深处']),THORN=new Set(['刺棘林','刺棘林·深处']);
const QINGMAO=new Set(['青茅山']);
const BUILDING=new Set(['蛊室','酒肆','学堂','客栈','商铺','家主阁','花酒行商','熊家聚材坊','熊家酒场','醉肆','东坡养鱼鳞盘','东坡蜂箱','白家聚材坊']);
const GATE=new Set(['寨门']),ARENA=new Set(['演武广场']),BOARD=new Set(['悬赏榜']),FALL=new Set(['后山瀑布']),CAVE=new Set(['花酒传承']);
const CITY_BASE={"石路":0,"城墙":1,"黑石城墙":1,"城门":2,"巷道":3,"石阶":3,"城外郊野":3,"城外山道":3,"民居":4,"破败民居":4,"石屋铁楼":4,"破败石屋":4,"高墙深院":4,"绿树假山":5,"铁松林":5,"山岩绿化":5,"山体":6,"山体边界":6,"树荫地摊":7,"街边小摊":7,"商队棚户":7,"黑区":8,"销赃黑市":8,"阵法光幕":9,"巡逻队":9};
function cat(n){
  if(CITY_BASE[n]!==undefined)return 'city_base';
  if(MOUNTAIN.has(n)||QINGMAO.has(n))return 'mountain';
  if(WATER.has(n))return 'water';
  if(ROAD.has(n))return 'road';
  if(BONE.has(n))return 'bone';
  if(MEADOW.has(n))return 'meadow';
  if(ORCHID.has(n))return 'orchid';
  if(BLACKTHORN.has(n))return 'blackthorn';
  if(WILDPINE.has(n))return 'wildpine';
  if(MOONBAMBOO.has(n))return 'bamboo_moon';
  if(THORN.has(n))return 'thorn';
  if(BUILDING.has(n))return 'building';
  if(GATE.has(n))return 'gate';
  if(ARENA.has(n))return 'arena';
  if(BOARD.has(n))return 'board';
  if(FALL.has(n))return 'waterfall';
  if(CAVE.has(n))return 'cave';
  if(n==='石墙')return 'stone_wall';
  if(n==='草地')return 'grass';
  if(n==='竹林')return 'bamboo';
  if(n==='竹林深处')return 'bamboo_deep';
  if(n==='寨墙')return 'wall';
  if(n==='桥')return 'bridge';
  return 'OTHER';
}
const cats={};const other=[];
for(const [n,c] of [...freq.entries()].sort((a,b)=>b[1]-a[1])){const k=cat(n);cats[k]=(cats[k]||0)+c;if(k==='OTHER')other.push([n,c]);}
console.log('\n== 分类命中格数 ==');
for(const [k,v] of Object.entries(cats).sort((a,b)=>b[1]-a[1]))console.log(`${k.padEnd(13)} ${String(v).padStart(7)} ${(v/total*100).toFixed(2)}%`);

// 势力驻地（更新说明 v0.5.57 名单，进出不遇怪，契约留白先不动）
const FACTION=new Set(["夏家","巴家","武家·武仪山","铁家·万程山","商家·商家城","侯家","翼家","影宗","柴家·人烟山","乔家","池家","羊家·鬼手山","五毒教","姚家","飞家","罗家·天蓝山","蟾鸣山·贾家",
  "夏家·深处","巴家·深处","武家·武仪山·深处","铁家·万程山·深处","商家·商家城·深处","侯家·深处","翼家·深处","影宗·深处","柴家·人烟山·深处","乔家·深处","池家·深处","羊家·鬼手山·深处","五毒教·深处","姚家·深处","飞家·深处","罗家·天蓝山·深处","蟾鸣山·贾家·深处"]);
const mountainRe=/山|岭|坡|峰|凹地|峡谷|石林/;
const waterRe=/江|河|潭|湾|口|淤|水|溪|瀑|泉|滩/;
const groups={faction:[],mountain:[],water:[],other:[]};
for(const [n,c] of other){
  if(FACTION.has(n))groups.faction.push([n,c]);
  else if(waterRe.test(n))groups.water.push([n,c]);
  else if(mountainRe.test(n))groups.mountain.push([n,c]);
  else groups.other.push([n,c]);
}
for(const g of ['mountain','water','faction','other']){
  const cells=groups[g].reduce((s,x)=>s+x[1],0);
  console.log(`\n== ${g}：${groups[g].length} 名 / ${cells} 格 ==`);
  for(const [n,c] of groups[g])console.log(`  ${n}  ${c}`);
}
// 名字口径不一致：注册表里写了但 grid 用了别的写法
const regNames=[...MOUNTAIN,...WATER];
const mismatch=regNames.filter(n=>!freq.has(n)&&freq.has(n.replace(/·深处$/,'')+'·深处'));
console.log('\n== 注册表名字在 grid 缺失（口径不一致）==', mismatch.length?mismatch.join(' | '):'无');
