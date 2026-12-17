// 0616g：本命蛊客户端补丁（玉盘可投本命蛊条目 / 只标一只本命 / 预览 +10% / 说明文案）
// 用法：node tools/_补本命蛊_client0616.js <client.html 路径> [--crlf|--lf]
const fs = require('fs');
const file = process.argv[2];
const eolArg = process.argv[3] || '';
let raw = fs.readFileSync(file, 'utf8');
const hadCRLF = /\r\n/.test(raw);
let s = raw.replace(/\r\n/g, '\n');
const log = [];

function rep(name, from, to) {
  const c = s.split(from).length - 1;
  if (c !== 1) throw new Error('[' + name + '] 锚点出现 ' + c + ' 次（应为 1）：' + JSON.stringify(from.slice(0, 90)));
  s = s.replace(from, () => to);
  log.push(name);
}

/* ---------- 0. 内嵌 GuCreate：CFG + hasBenming + createGu/refineDecision 本命加成 ---------- */
rep('cfgbm',
`    refineBonusCap: 0.20, refineBonusFloor: -0.20,
    refineFreePenalty: 0.20, refineRateFloor: 0.05
  };
  var NEUTRAL_ELEM_D = 0.55, BLAST_S = 4.5;
  var ALGO_VERSION = 'v1.0 + 跨转防刷v1.1 + 元素成分闸门/偏差失败率v1.2 + 蛊回炉/合炼联动v1.3';`,
`    refineBonusCap: 0.20, refineBonusFloor: -0.20,
    refineFreePenalty: 0.20, refineRateFloor: 0.05,
    benmingBonus: 0.10   // v1.5（v0.5.59）：投料含本命蛊（items 带 本命:true）→ 成功率 +10 个百分点
  };
  var NEUTRAL_ELEM_D = 0.55, BLAST_S = 4.5;
  var ALGO_VERSION = 'v1.0 + 跨转防刷v1.1 + 元素成分闸门/偏差失败率v1.2 + 蛊回炉/合炼联动v1.3 + 本命蛊投料v1.5';`);

rep('hasbm',
`  function weight(m) { return m.T * (1 + m.R * 0.2); }
  function r4(x) { return Math.round(x * 10000) / 10000; }
`,
`  function weight(m) { return m.T * (1 + m.R * 0.2); }
  function r4(x) { return Math.round(x * 10000) / 10000; }
  /* v1.5：投料清单里是否含「本命蛊」条目 */
  function hasBenming(items) {
    var hit = false;
    (items || []).forEach(function (it) {
      if (!it) return;
      var f = it['本命'];
      if (f === true || f === 1 || f === '1' || f === 'true' || f === '本命') hit = true;
    });
    return hit;
  }
`);

rep('createGu-bm',
`    if (mt.blocked) { pFail = 1; failReason = '元素成分闸门·全部候选不合格'; }
    var res = {
      '版本': ALGO_VERSION, '材料池': V, '转数闸': ti,
      '匹配度': r4(match), '有效匹配度': r4(eff),
      '元素闸门': gate, '候选闸门全否': mt.blocked,
      '失败概率': pFail, '失败判定依据': failReason,
      '候选TOP5': mt.top5, '产出转数': L, '原型': P ? P['名称'] : null
    };`,
`    if (mt.blocked) { pFail = 1; failReason = '元素成分闸门·全部候选不合格'; }
    /* v1.5：投料含本命蛊 → 失败概率 −10 个百分点（即成功率 +10%）；元素闸门全否等硬闸门不加成 */
    var bmB = hasBenming(items) ? Math.max(0, Number(c.benmingBonus) || 0) : 0;
    var pFailRaw = pFail;
    if (bmB > 0 && !mt.blocked) pFail = Math.max(0, r4(pFail - bmB));
    var res = {
      '版本': ALGO_VERSION, '材料池': V, '转数闸': ti,
      '匹配度': r4(match), '有效匹配度': r4(eff),
      '元素闸门': gate, '候选闸门全否': mt.blocked,
      '失败概率': pFail, '基础失败概率': pFailRaw, '本命加成': bmB, '失败判定依据': failReason,
      '候选TOP5': mt.top5, '产出转数': L, '原型': P ? P['名称'] : null
    };`);

rep('refineDecision-bm',
`    return {
      '配方编号': recipe['编号'], '配方名': recipe['配方名'],
      '目标蛊': recipe['输出蛊虫'], '路径': path,
      '可合炼': path !== '不可合炼', '成功率': r4(rate),
      '配方成功率': r4(base), '成功率修正': vec['成功率修正'],
      '自由路径惩罚': c.refineFreePenalty,
      '固定路径缺口': missing, '自由路径': vec, '说明': reason
    };
  }`,
`    /* v1.5：投料含本命蛊 → 成功率 +10 个百分点（加算，封顶 1）；不可合炼不加成 */
    var bmR = (path !== '不可合炼' && hasBenming(items)) ? Math.max(0, Number(c.benmingBonus) || 0) : 0;
    var rateRaw = rate;
    if (bmR > 0) rate = Math.min(1, rate + bmR);
    return {
      '配方编号': recipe['编号'], '配方名': recipe['配方名'],
      '目标蛊': recipe['输出蛊虫'], '路径': path,
      '可合炼': path !== '不可合炼', '成功率': r4(rate),
      '基础成功率': r4(rateRaw), '本命加成': bmR,
      '配方成功率': r4(base), '成功率修正': vec['成功率修正'],
      '自由路径惩罚': c.refineFreePenalty,
      '固定路径缺口': missing, '自由路径': vec, '说明': reason
    };
  }`);

rep('fitHook-bm',
`              if(eff>=thr)r=Math.min(0.98,b+add);else if(eff>=thr-0.15)r=b;else r=b*cut;
              d["成功率"]=Math.round(r*10000)/10000;`,
`              if(eff>=thr)r=Math.min(0.98,b+add);else if(eff>=thr-0.15)r=b;else r=b*cut;
              /* v0.5.59：本命蛊 +10% 在基数契合之后加（封顶 1），与服务端 refineDecision 同序 */
              if(d["本命加成"]>0)r=Math.min(1,r+Number(d["本命加成"]));
              d["成功率"]=Math.round(r*10000)/10000;`);

/* ---------- 1. 玉盘 IIFE：pool() 不再把本命蛊标禁投 ---------- */
rep('pool',
`  var bm=me().benming;
  if(bm&&p[bm])p[bm]=Object.assign({},p[bm],{'可作材料':false});
  return p;
}`,
`  /* v0.5.59：本命蛊可作合炼主/副材料（不再标 可作材料:false）；投料时按「★本命」条目计 +10% 成功率 */
  return p;
}`);

/* ---------- 2. items()：支持「本命」条目（BMKEY），按持有自动判断 ---------- */
rep('items',
`function items(){
  var out=[];for(var n in JD.items){var q=Number(JD.items[n])||0;if(q>0)out.push({名称:n,数量:q});}
  return out;
}`,
`var BMKEY='__本命__';
function bmName(){var b=me().benming;if(!b)return '';return ownCount(b)>0?b:'';}
function items(){
  var out=[];for(var n in JD.items){
    if(n===BMKEY){var bn=bmName();if(bn&&Number(JD.items[n])>0)out.push({名称:bn,数量:1,本命:true});continue;}
    var q=Number(JD.items[n])||0;if(q>0)out.push({名称:n,数量:q});
  }
  return out;
}`);

/* ---------- 3. ownNormal + add() ---------- */
rep('add',
`function ownCount(n){
  var m=me(),c=0,i;
  c+=Number((m.inventory||{})[n]||0);
  (m.bag||[]).forEach(function(x){if(x===n)c++;});
  (m.equipped||[]).forEach(function(x){if(x===n)c++;});
  for(var k in (m.guStock||{}))if(k===n)c+=Number(m.guStock[k]||0);
  return c;
}
function add(n){
  var p=pool(),m=p[n];if(!m||m['可作材料']===false){toast('这只蛊不可投入（禁投 / 本命）',true);return;}
  var own=ownCount(n),cur=Number(JD.items[n]||0);
  if(cur>=own){toast('持有数量不足',true);return;}
  var total=0;for(var k in JD.items)total+=Number(JD.items[k]||0);
  if(total>=10){toast('玉盘一次最多投 10 份',true);return;}
  JD.items[n]=cur+1;render();
}`,
`function ownCount(n){
  var m=me(),c=0,i;
  c+=Number((m.inventory||{})[n]||0);
  (m.bag||[]).forEach(function(x){if(x===n)c++;});
  (m.equipped||[]).forEach(function(x){if(x===n)c++;});
  for(var k in (m.guStock||{}))if(k===n)c+=Number(m.guStock[k]||0);
  return c;
}
/* v0.5.59：同名蛊里只有 1 只是本命蛊，其余副本按普通蛊计（可正常投料 / 合炼） */
function ownNormal(n){var c=ownCount(n);if(me().benming===n&&c>0)c-=1;return c;}
function add(n){
  if(n===BMKEY){
    var bn=bmName();
    if(!bn){toast('没有本命蛊',true);return;}
    if(Number(JD.items[BMKEY]||0)>=1){toast('本命蛊只有一只，已投入玉盘',true);return;}
    var tot0=0;for(var k0 in JD.items)tot0+=Number(JD.items[k0]||0);
    if(tot0>=10){toast('玉盘一次最多投 10 份',true);return;}
    JD.items[BMKEY]=1;render();return;
  }
  var p=pool(),m=p[n];if(!m||m['可作材料']===false){toast('这件材料不可投入（禁投 / 不可使用向）',true);return;}
  var own=ownNormal(n),cur=Number(JD.items[n]||0);
  if(cur>=own){toast(me().benming===n&&ownCount(n)>0?'普通【'+n+'】已全部投入（另有本命蛊 1 只，点「★本命」格投入）':'持有数量不足',true);return;}
  var total=0;for(var k in JD.items)total+=Number(JD.items[k]||0);
  if(total>=10){toast('玉盘一次最多投 10 份',true);return;}
  JD.items[n]=cur+1;render();
}`);

/* ---------- 4. discHTML：槽位用 key（本命条目与同名普通条目不撞）+ 文案 ---------- */
rep('disc-slot',
`    h+='<div class="jd-slot'+(it?'':' empty')+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%"'+
       (it?' data-jddel="'+esc(it.名称)+'" title="点击 −1 '+esc(it.名称)+'（整项移除用下方清单）"':'')+'>'+
       (it?'<b>'+esc(String(it.名称).slice(0,4))+'</b><i>×'+it.数量+'</i>':'＋')+'</div>';`,
`    h+='<div class="jd-slot'+(it?'':' empty')+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%"'+
       (it?' data-jddel="'+esc(it.本命?BMKEY:it.名称)+'" title="点击 −1 '+esc(it.本命?('本命·'+it.名称):it.名称)+'（整项移除用下方清单）"':'')+'>'+
       (it?'<b>'+esc(it.本命?('★'+String(it.名称).slice(0,3)):String(it.名称).slice(0,4))+'</b><i>×'+it.数量+'</i>':'＋')+'</div>';`);

rep('disc-sub-create',
`    sub='自动匹配原型 · 失败率 '+(r.失败概率!=null?(Number(r.失败概率)*100).toFixed(0)+'%':'—');`,
`    sub='自动匹配原型 · 失败率 '+(r.失败概率!=null?(Number(r.失败概率)*100).toFixed(0)+'%':'—')+(r.本命加成>0?' · 含本命蛊 +10%':'');`);

rep('disc-sub-refine',
`    state=d.路径||'';sub='目标蛊 · 双通道判定';`,
`    state=d.路径||'';sub='目标蛊 · 双通道判定'+(d.本命加成>0?'（含本命蛊 +10%）':'');`);

/* ---------- 5. srcGridHTML：普通副本一格 + ★本命 单独一格 ---------- */
rep('grid',
`  arr=arr.filter(function(n){return !!p[n]&&p[n]['可作材料']!==false;});
  if(!arr.length)return '<div class="jd-note">这一栏没有可投入的东西</div>';
  var h='<div class="jd-grid">';
  arr.forEach(function(n){
    var v=p[n],own=ownCount(n),cur=Number(JD.items[n]||0);
    h+='<div class="jd-cell'+(v.__kind==='蛊'?' gu':'')+(me().customGu&&me().customGu[n]?' custom':'')+
       (cur>0?' on':'')+'" data-jdadd="'+esc(n)+'" title="'+esc(n)+' · 持有 '+own+'">'+
       '<span class="n">'+esc(n)+'</span><span class="q">'+cur+'/'+own+'</span>'+
       '<span class="e">'+esc(v.主元素||'通用')+'·T'+v.T+'</span></div>';
  });
  return h+'</div>';
}`,
`  arr=arr.filter(function(n){return !!p[n]&&p[n]['可作材料']!==false;});
  var bn=bmName(),h='<div class="jd-grid">',cells=0;
  arr.forEach(function(n){
    var v=p[n],isBm=(bn&&n===bn),cur=Number(JD.items[n]||0),own=isBm?ownNormal(n):ownCount(n);
    if(!isBm||own>0){
      h+='<div class="jd-cell'+(v.__kind==='蛊'?' gu':'')+(me().customGu&&me().customGu[n]?' custom':'')+
         (cur>0?' on':'')+'" data-jdadd="'+esc(n)+'" title="'+esc(n)+' · '+(isBm?'普通副本（另有本命蛊 1 只）持有 ':'持有 ')+own+'">'+
         '<span class="n">'+esc(n)+'</span><span class="q">'+cur+'/'+own+'</span>'+
         '<span class="e">'+esc(v.主元素||'通用')+'·T'+v.T+'</span></div>';cells++;
    }
    if(isBm){
      /* v0.5.59：本命蛊单独一格（全场只有 1 只）—— 投它成功率 +10%，合炼失败完好归还 */
      var bc=Number(JD.items[BMKEY]||0);
      h+='<div class="jd-cell gu bm'+(bc>0?' on':'')+'" data-jdadd="'+BMKEY+'" title="本命蛊 '+esc(n)+' · 投入后成功率 +10%，失败时本命蛊完好归还">'+
         '<span class="n">★本命 '+esc(n)+'</span><span class="q">'+bc+'/1</span>'+
         '<span class="e">本命 +10%</span></div>';cells++;
    }
  });
  if(!cells)return '<div class="jd-note">这一栏没有可投入的东西</div>';
  return h+'</div>';
}`);

/* ---------- 6. infoHTML：本命 +10% 标注 ---------- */
rep('info-create',
`    h+='<div class="r"><span>失败概率</span><b class="'+(r.失败概率>0.5?'bad':'ok')+'">'+
       ((Number(r.失败概率||0)*100).toFixed(0))+'%</b></div>';`,
`    h+='<div class="r"><span>失败概率</span><b class="'+(r.失败概率>0.5?'bad':'ok')+'">'+
       ((Number(r.失败概率||0)*100).toFixed(0))+'%'+(r.本命加成>0?'（已含本命蛊 +10%）':'')+'</b></div>';`);

rep('info-refine',
`  h2+='<div class="r"><span>成功率 / 配方率</span><b>'+((Number(d.成功率||0)*100).toFixed(0))+'% / '+
      ((Number(d.配方成功率||0)*100).toFixed(0))+'%</b></div>';`,
`  h2+='<div class="r"><span>成功率 / 配方率</span><b>'+((Number(d.成功率||0)*100).toFixed(0))+'%'+
      (d.本命加成>0?'（已含本命蛊 +10%）':'')+' / '+
      ((Number(d.配方成功率||0)*100).toFixed(0))+'%</b></div>';`);

/* ---------- 7. 已投清单：本命条目 key 区分 ---------- */
rep('putlist',
`    h+='<div class="jd-putlist">'+_put.map(function(x){
      return '<span class="jd-put">'+esc(x.名称)+' ×'+x.数量+
        '<button class="mini" type="button" data-jddel="'+esc(x.名称)+'">−1</button>'+
        '<button class="mini" type="button" data-jdall="'+esc(x.名称)+'">移除</button></span>';
    }).join('')+'</div>';`,
`    h+='<div class="jd-putlist">'+_put.map(function(x){
      var pk=x.本命?BMKEY:x.名称,pn=(x.本命?'★本命·'+x.名称:x.名称);
      return '<span class="jd-put">'+esc(pn)+' ×'+x.数量+
        '<button class="mini" type="button" data-jddel="'+esc(pk)+'">−1</button>'+
        '<button class="mini" type="button" data-jdall="'+esc(pk)+'">移除</button></span>';
    }).join('')+'</div>';`);

/* ---------- 8. 一键按配方投料：普通不够时用本命蛊顶 ---------- */
rep('onekey',
`  if(ok)ok.onclick=function(){
    var r=recipe(JD.recipeId);if(!r){toast('先选一个合炼目标',true);return;}
    JD.items={};
    (r.输入蛊虫解析||[]).forEach(function(x){if(x&&x.n&&!x.泛称)JD.items[x.n]=Number(x.q||1);});
    (r.输入材料||[]).forEach(function(x){if(x)JD.items[x]=(JD.items[x]||0)+1;});
    render();toast('已按配方铺入玉盘，请核对持有量');
  };`,
`  if(ok)ok.onclick=function(){
    var r=recipe(JD.recipeId);if(!r){toast('先选一个合炼目标',true);return;}
    JD.items={};
    (r.输入蛊虫解析||[]).forEach(function(x){if(x&&x.n&&!x.泛称)JD.items[x.n]=Number(x.q||1);});
    (r.输入材料||[]).forEach(function(x){if(x)JD.items[x]=(JD.items[x]||0)+1;});
    /* v0.5.59：配方要的同名蛊多于普通副本数 → 差的额度用本命蛊顶（1 只，+10% 成功率） */
    var bn=bmName();
    if(bn&&JD.items[bn]&&JD.items[bn]>ownNormal(bn)){
      if(ownNormal(bn)>0)JD.items[bn]=ownNormal(bn);else delete JD.items[bn];
      JD.items[BMKEY]=1;
    }
    render();toast('已按配方铺入玉盘，请核对持有量'+(JD.items[BMKEY]?'（含本命蛊 +10%）':''));
  };`);

/* ---------- 9. showGuIntro：同名副本不算本命 ---------- */
rep('intro',
`  var refined=(me.refinedGu||[]).indexOf(name)>=0, isBm=me.benming===name;
  var sk=(E&&E.GU_SKILLS)?E.GU_SKILLS[name]:null;
  var rank=(E&&E.guRankOf)?(E.guRankOf(name)||1):1;
  var h='<div class="kv">名称 <b>'+name+'</b>　转数 <b>'+rank+' 转</b><br>'+
    '状态 <b>'+(isBm?'本命蛊 · ':'')+(refined?'已炼化':'未炼化')+'</b><br>'+`,
`  var refined=(me.refinedGu||[]).indexOf(name)>=0, isBm=me.benming===name;
  var _ownN=(function(){var c=(me.bag||[]).filter(function(x){return x===name;}).length+(me.equipped||[]).filter(function(x){return x===name;}).length;for(var _k in (me.guStock||{}))if(_k===name)c+=Number(me.guStock[_k]||0);return c;})();
  var sk=(E&&E.GU_SKILLS)?E.GU_SKILLS[name]:null;
  var rank=(E&&E.guRankOf)?(E.guRankOf(name)||1):1;
  var h='<div class="kv">名称 <b>'+name+'</b>　转数 <b>'+rank+' 转</b><br>'+
    '状态 <b>'+(isBm?(isBm&&_ownN>1?'本命蛊（同名 '+_ownN+' 只里仅 1 只为本命，其余 '+(_ownN-1)+' 只为普通蛊） · ':'本命蛊 · '):'')+(refined?'已炼化':'未炼化')+'</b><br>'+`);

rep('intro-note',
`    h+='<div class="note">已炼化：可放入空窍'+(isBm?'；<b>本命蛊不可随意替换</b>':'')+'。</div>';`,
`    h+='<div class="note">已炼化：可放入空窍'+(isBm?'；<b>本命蛊不可随意替换</b>（同名的其他副本不受此限，可正常投料 / 合炼）':'')+'。</div>';`);

/* ---------- 输出 ---------- */
const wantCRLF = eolArg === '--crlf' ? true : (eolArg === '--lf' ? false : hadCRLF);
let out = wantCRLF ? s.replace(/\n/g, '\r\n') : s;
fs.writeFileSync(file, out, 'utf8');
console.log('OK ' + log.length + ' 处 → ' + file + ' (EOL ' + (wantCRLF ? 'CRLF' : 'LF') + ')');