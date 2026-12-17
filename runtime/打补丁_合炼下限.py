# -*- coding: utf-8 -*-
"""把「合炼投料下限 v0.4.1」补丁追加进 client.html 的 QM_SETTINGS_JS 追加块。

追加块是契约的豁免区（剥离后才比对基线），所以补丁放这里不破契约。
补丁内容：
  · GuCreate.CFG.tauShare 0.55 → 0.65（与服务端同口径）
  · createGu 前面加「至少 3 份」硬门槛
  · 产物转数越级（变体池挂高转）时降级为「原型·改」，与服务端变体转数闸对齐
  · 玉盘份数提示 / 按钮禁用（MutationObserver 兜在渲染之后，不改 base 结构）
"""
import io, os

RT = os.path.dirname(os.path.abspath(__file__))
P = os.path.abspath(os.path.join(RT, '..', 'styles', 'base', 'client.html'))
END = '// ===== QM_SETTINGS_JS_END ====='

BLOCK = r'''
// ===== 合炼投料下限 v0.4.1 补丁（追加块内，契约豁免区）=====
(function(){
  var G=window.GuCreate; if(!G) return;
  try{ G.CFG.tauShare=0.65; G.CFG.minQty=3; }catch(e){}
  var _cg=G.createGu;
  G.createGu=function(items,mats,protos,c,rng,hid){
    var q=0;
    (items||[]).forEach(function(it){
      q+=Math.max(1,parseInt((it&&(it['数量']||it.qty))||1,10)||1);
    });
    if(q<3) return {'结果':'投料不足','原因':'玉盘至少要投 3 份材料（当前 '+q+' 份）',
                    '转数闸':{L:1,'投料份数':q}};
    var r=_cg.apply(this,arguments);
    try{
      var L=Number(r['产出转数']||(r['转数闸']&&r['转数闸'].L)||1);
      var map={};(protos||[]).forEach(function(p){if(p&&p['名称'])map[p['名称']]=p;});
      if(r['产物']&&map[r['产物']]&&Number(map[r['产物']]['T']||1)>L){
        r['产物']=((r['原型']||r['产物'])+'·改');
        r['结果']='变异产出'; r['变体类型']='generic'; r['变体越级已收敛']=true;
      }
    }catch(e){}
    return r;
  };
  function qtyOf(){
    var slots=document.querySelectorAll('#mBody .jd-slot:not(.empty)'),q=0;
    for(var i=0;i<slots.length;i++){
      var t=(slots[i].textContent||''),m=t.match(/×\s*(\d+)/);
      q+=m?parseInt(m[1],10):1;
    }
    return q;
  }
  function patchJade(){
    var go=document.getElementById('jdGo'); if(!go) return;
    var q=qtyOf();
    if(q<3){
      var want='还 差 '+(3-q)+' 份 材 料';
      if(go.textContent!==want) go.textContent=want;
      if(!go.disabled) go.disabled=true;
    }
    var sp=document.querySelector('#mBody .jd-src span');
    if(sp){
      var txt='已投 '+q+' 份 / 至少 3 份 · 上限 8 份 · 点击格子 +1，点玉盘小圆移除';
      if(sp.textContent!==txt) sp.textContent=txt;
    }
  }
  var ob=new MutationObserver(function(){patchJade();});
  function boot(){
    var b=document.getElementById('mBody');
    if(b){ ob.observe(b,{childList:true,subtree:true}); patchJade(); }
    else setTimeout(boot,600);
  }
  boot();
})();
'''

s = io.open(P, encoding='utf-8').read()
if '合炼投料下限 v0.4.1 补丁' in s:
    print('补丁已存在，跳过')
else:
    i = s.rfind(END)
    if i < 0:
        raise SystemExit('找不到 QM_SETTINGS_JS_END')
    s = s[:i] + BLOCK + s[i:]
    io.open(P, 'w', encoding='utf-8', newline='\n').write(s)
    print('已追加补丁到', P)