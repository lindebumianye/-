// v0.5.44：把 457 条材料 + 34 条补录原型注入建筑块的补丁段
const fs = require('fs');
const RT = JSON.parse(fs.readFileSync('E:/安卓工程/server/自创蛊_运行时.json', 'utf8').replace(/^\uFEFF/, ''));

const mat = {};
Object.keys(RT.材料).sort().forEach(n => {
  const m = RT.材料[n];
  mat[n] = { 名称: n, E: m.E || {}, F: m.F, M: m.M, T: m.T, R: m.R, S: m.S, 主元素: m.主元素 || '通用' };
  if (m.兽王眼) mat[n].兽王眼 = true;
});

// 补录原型（带 补录 标记的才推给客户端，避免整份原型表重复下发）
const pro = {};
Object.keys(RT.原型).sort().forEach(n => {
  const p = RT.原型[n];
  if (!p.补录) return;
  pro[n] = {
    名称: n, T: p.T, E: p.E, 主元素: p.主元素, 主元素值: p.主元素值,
    必需元素: p.必需元素, 元素需求数: p.元素需求数, 复合元素蛊: !!p.复合元素蛊,
    F: p.F, M: p.M, R: p.R, S: p.S, 流派: p.流派, 产物类别: p.产物类别
  };
});

/* v0.5.47：基线 GU_CRAFT_DATA 里还留着已废弃的材料名（赌石／传承类／旧「类材料」名）。
   补丁只能覆盖不能删，所以用 QM_MAT_DEL 在合并后统一 delete，避免旧名继续参与合炼与图鉴。 */
const DEL_NAMES = ['赌石', '白银赌石', '紫晶赌石', '黄金赌石', '赤铁赌石',
  '白骨山传承材料', '花酒传承', '花酿酒方',
  '七种香料', '九种百兽王眼珠', '血瑰类材料', '黑鬃类材料',
  '音道蛊材', '音道蛊材（三转）', '音道蛊材（四转）', '酸甜苦辣四味美酒（二转）',
  '九目兽王珠', '人窍', '三皇五帝酒'];
const delJs = '(function(){try{var _d=' + JSON.stringify(DEL_NAMES) + ','
  + '_cm=window.GU_CRAFT_DATA&&window.GU_CRAFT_DATA["材料"],_cp=window.GU_CRAFT_DATA&&window.GU_CRAFT_DATA["原型"];'
  + 'if(_cm)_d.forEach(function(n){delete _cm[n];});'
  + '}catch(e){}})();';

/* v0.5.49：这 14+ 条固定配方改过成功率 / 基数校验 / 输入材料，客户端内联配方表要同步；
   目标蛊的六维也按投料重定档，客户端预览必须用同一套数，否则和服务端算出的成功率不一致。 */
/* v0.5.50：凡是这一版动过的配方（输入材料 / 成功率 / 基数校验）都推给客户端，
   以 v0.5.49 线上运行时为基线做逐条比对。 */
const OLD = JSON.parse(fs.readFileSync('E:/安卓工程/.backup_配方规整_20261215/运行时_对齐前.json', 'utf8').replace(/^\uFEFF/, ''));
const REC_IDS = Object.keys(RT.配方).filter(id => JSON.stringify(RT.配方[id]) !== JSON.stringify(OLD.配方[id]));
const rec = {};
REC_IDS.forEach(id => { if (RT.配方[id]) rec[id] = RT.配方[id]; });
const fit = {};
Object.keys(rec).forEach(id => {
  const p = RT.原型[rec[id]['输出蛊虫']];
  if (p) fit[p['名称']] = { F: p.F, M: p.M, R: p.R, S: p.S, '主元素': p['主元素'], '主元素值': p['主元素值'], '必需元素': p['必需元素'], '元素需求数': p['元素需求数'] };
});

const TPL = 'E:/安卓工程/tools/_QM_BUILDING_块.html';

/* v0.5.48：客户端补两件事——HL003 改为「任意九颗兽王眼」（类别投料），
   以及给 GuCreate.refineDecision 套一层类别闸门，保证预览与服务端口径一致。 */
const CAT_HOOK = [
  '/* v0.5.48 类别投料 */',
  '(function(){',
  '  function hook(){',
  '    try{',
  '      var D=window.GU_CRAFT_DATA, R=D&&D["配方"];',
  '      if(R&&window.QM_RECIPE_PATCH){for(var _rk in window.QM_RECIPE_PATCH){R[_rk]=window.QM_RECIPE_PATCH[_rk];}}',
  '      var _pp=D&&D["原型"];',
  '      if(_pp&&window.QM_PROTO_FIT){for(var _fk in window.QM_PROTO_FIT){var _t=_pp[_fk];if(_t){for(var _ff in window.QM_PROTO_FIT[_fk])_t[_ff]=window.QM_PROTO_FIT[_fk][_ff];}}}',
  '      if(R&&R["HL003"]){',
  '        R["HL003"]["输入材料"]=[];',
  '        R["HL003"]["输入类别"]=[{类别:"兽王眼",数量:9}];',
  '        R["HL003"]["输入材料原文"]="任意九颗兽王眼×9（七香酒虫自带双瞳，合九种兽王眼共成九目）";',
  '      }',
  '      /* v0.5.51 酒虫一系文案：伤害＋修炼速度、按转数封顶，客户端与服务端同源 */',
  '      var _TX=' + JSON.stringify({ 酒虫: 1, 四味酒虫: 2, 七香酒虫: 3, 九眼酒虫: 4 }) + ', _pp0=D&&D["原型"];',
  '      if(_pp0){for(var _tn in _TX){var _to=_pp0[_tn];if(_to){var _lv=_TX[_tn];',
  '        _to["简介"]="收入空窍后凝练真元：所有蛊虫伤害+"+(_lv*5+5)+"%，修炼速度+"+(_lv*5+5)+"%（仅对"+["","一","二","三","四"][_lv]+"转及以下蛊师生效）";',
  '        _to["机制"]="〔来源〕原著｜〔战斗〕被动：收入空窍后凝练真元，所有蛊虫造成的伤害+"+(_lv*5+5)+"%、修炼速度+"+(_lv*5+5)+"%（仅对"+["","一","二","三","四"][_lv]+"转及以下蛊师生效）｜〔词条〕增幅";',
  '      }}}',
  '      var G=window.GuCreate;',
  '      if(G&&typeof G.refineDecision==="function"&&!G.__qmCatHook){',
  '        var orig=G.refineDecision;',
  '        G.refineDecision=function(recipe,items,mats,guMat,tp,c,rng){',
  '          try{',
  '            var cat=recipe&&recipe["输入类别"];',
  '            if(cat&&cat.length){',
  '              var have={};(items||[]).forEach(function(it){var n=it["名称"]||it.name;if(n)have[n]=(have[n]||0)+parseInt(it["数量"]||it.qty||1,10);});',
  '              for(var i=0;i<cat.length;i++){',
  '                var need=parseInt(cat[i]["数量"]||1,10),tag=cat[i]["类别"],got=0,n2;',
  '                for(n2 in have){var mm=(mats||{})[n2];if(mm&&mm[tag]===true)got+=have[n2];}',
  '                if(got<need){',
  '                  return {"配方编号":recipe["编号"],"配方名":recipe["配方名"],"目标蛊":recipe["输出蛊虫"],"路径":"不可合炼","可合炼":false,"成功率":0,',
  '                    "配方成功率":Number(recipe["成功率"]||0),"成功率修正":0,"自由路径惩罚":0,',
  '                    "固定路径缺口":[tag+"×"+need+"（现有 "+got+"）"],"自由路径":{},',
  '                    "说明":"固定配方缺："+tag+"×"+need+"（现有 "+got+"）"};',
  '                }',
  '              }',
  '            }',
  '          }catch(e){}',
  '          return orig.apply(this,arguments);',
  '        };',
  '        G.__qmCatHook=1;',
  '      }',
  '      /* v0.5.49 基数契合：和服务端同一个口径，精配走基准、粗配打折 */',
  '      var G2=window.GuCreate;',
  '      if(G2&&typeof G2.refineDecision==="function"&&!G2.__qmFitHook&&typeof G2.refineVectorCheck==="function"){',
  '        var orig2=G2.refineDecision;',
  '        G2.refineDecision=function(recipe,items,mats,guMat,tp,c,rng){',
  '          var d=orig2.apply(this,arguments);',
  '          try{',
  '            if(d&&d["路径"]==="配方"&&recipe&&recipe["基数校验"]){',
  '              var v=G2.refineVectorCheck(items,tp,mats,guMat,null,rng);',
  '              var eff=Number(v&&v["有效匹配度"]||0);',
  '              var opt=recipe["基数校验"],thr=Number(opt["阈值"]||0.85),add=Number(opt["加成"]||0),cut=Number(opt["粗配系数"]||0.6);',
  '              var b=Number(recipe["成功率"]||0),r=b;',
  '              if(eff>=thr)r=Math.min(0.98,b+add);else if(eff>=thr-0.15)r=b;else r=b*cut;',
  '              d["成功率"]=Math.round(r*10000)/10000;',
  '              d["基数契合"]={"匹配度":Math.round(eff*10000)/10000,"阈值":thr};',
  '            }',
  '          }catch(e){}',
  '          return d;',
  '        };',
  '        G2.__qmFitHook=1;',
  '      }',
  '    }catch(e){}',
  '  }',
  '  if(window.GuCreate||window.GU_CRAFT_DATA){hook();}else{',
  '    var t=setInterval(function(){if(window.GuCreate&&window.GU_CRAFT_DATA){clearInterval(t);hook();}},50);',
  '    setTimeout(function(){clearInterval(t);},15000);',
  '  }',
  '})();'
].join('\n');
let s = fs.readFileSync(TPL, 'utf8');
const reM = /\/\*QM_MAT_PATCH_BEGIN\*\/[\s\S]*?\/\*QM_MAT_PATCH_END\*\//;
const reP = /\/\*QM_PROTO_PATCH_BEGIN\*\/[\s\S]*?\/\*QM_PROTO_PATCH_END\*\//;
if (!reM.test(s) || !reP.test(s)) { console.log('✗ 模板缺标记'); process.exit(1); }
s = s.replace(reM, '/*QM_MAT_PATCH_BEGIN*/\nwindow.QM_MAT_PATCH = ' + JSON.stringify(mat) + ';\nwindow.QM_MAT_DEL = ' + JSON.stringify(DEL_NAMES) + ';\n' + delJs + '\n/*QM_MAT_PATCH_END*/');
s = s.replace(reP, '/*QM_PROTO_PATCH_BEGIN*/\nwindow.QM_PROTO_PATCH = ' + JSON.stringify(pro) + ';\n'
  + 'window.QM_RECIPE_PATCH = ' + JSON.stringify(rec) + ';\n'
  + 'window.QM_PROTO_FIT = ' + JSON.stringify(fit) + ';\n'
  + CAT_HOOK + '\n/*QM_PROTO_PATCH_END*/');
fs.writeFileSync(TPL, s, 'utf8');
console.log('材料补丁 ' + Object.keys(mat).length + ' 条 / 原型补丁 ' + Object.keys(pro).length + ' 条，模板 ' + Buffer.byteLength(s, 'utf8') + ' 字节');
console.log('原型补丁名单：' + Object.keys(pro).join('、'));
