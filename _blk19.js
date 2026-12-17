
(function(){
  /* 流派符号：火/灼烧优先于雷，杜绝「火道配闪电」 */
  var PATH=[
    [/火道|焰流|灼烧|炎|火|焰|焚|炽/, '🔥'],
    [/月道|月光|月华|月痕|月/, '🌙'],
    [/毒道|瘴|毒/, '☠️'],
    [/雷道|雷鸣|雷|电/, '⚡'],
    [/金道|金锋|剑|金/, '🗡️'],
    [/木道|青藤|藤|木/, '🌿'],
    [/水道|寒水|冰|水/, '💧'],
    [/土道|岩甲|岩|土|石/, '🪨'],
    [/普攻|拳|掌|物理/, '💥']
  ];
  function sym(t){for(var i=0;i<PATH.length;i++)if(PATH[i][0].test(t))return PATH[i][1];return '💥';}
  function col(n){n=Math.abs(+n||0);
    return n>=200?'#cc44ff':n>=100?'#ff3333':n>=50?'#ff8800':n>=20?'#ffdd44':'#ffffff';}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  var S=window.__bt2f||(window.__bt2f={});
  S.lastFx=null;

  /* 日志：符号 + 伤害分色 + 新行动行闪入，并记录最近一次伤害供飘字复用 */
  window.btLogHTML=function(logs){
    var arr=(logs||[]).slice(-60),n=arr.length;
    S.lastFx=null;
    return arr.map(function(t,i){
      var c='';
      if(/胜|结束|昏迷|倒下|击退/.test(t))c='win';
      else if(/敌|野猪|首领|出手|伤害|中毒|灼烧|附加|召唤/.test(t))c='enemy';
      else if(/你|玩家|我 |释放|恢复|获得|调息|普攻/.test(t))c='ally';
      var m=t.match(/(\d+)\s*(?:点)?\s*伤害/),out=esc(t),fx=null;
      if(m){
        var d=+m[1],s=sym(t),color=col(d),crit=/暴击|会心/.test(t);
        fx={sym:s,color:color,dmg:d,crit:crit};
        out='<span class="qm-sym">'+s+'</span>'+out.replace(
          new RegExp('(\\u2192\\s*)('+d+')(\\s*(?:点)?\\s*伤害)'),
          '$1<span class="qm-dmg" style="color:'+color+'">$2</span>$3');
      }else if(/释放【/.test(t)){
        out='<span class="qm-sym">'+sym(t)+'</span>'+out;
      }
      if(i===n-1){c+=' qm-log-action';if(fx)S.lastFx=fx;}
      return '<li class="'+c+'">'+out+'</li>';
    }).join('');
  };

  /* 飘字：带符号、按数值分色，同时触发抖动 / 释放高亮 / 暴击闪白 / 震动 */
  window.btFloat=function(id,text,kind){
    var el=document.getElementById('bt_'+id);
    var fx=S.lastFx||{};
    var n=parseInt(String(text).replace(/[^\-0-9]/g,''),10)||0;
    var color=(kind==='heal')?'#8fd6a4':(kind==='buff'?'#e8c46a':(fx.color||col(n)));
    var s=(kind==='dmg'&&fx.sym)?fx.sym:(kind==='heal'?'💚':(kind==='buff'?'✨':''));
    if(el&&document.body&&document.createElement){
      var r=el.getBoundingClientRect(),f=document.createElement('div');
      f.className='bt-float '+kind+(fx.crit&&kind==='dmg'?' qm-crit':'');
      f.textContent=s+text;f.style.color=color;
      f.style.left=(r.left+(r.width||100)/2)+'px';f.style.top=(r.top+30)+'px';
      document.body.appendChild(f);
      setTimeout(function(){if(f.remove)f.remove();},900);
      el.classList.remove('qm-hit-shake');void el.offsetWidth;el.classList.add('qm-hit-shake');
      setTimeout(function(){el.classList.remove('qm-hit-shake');},300);
    }
    if(kind==='dmg'){
      var st=document.getElementById('btStage')||
             (el&&el.closest?el.closest('#fightCard'):null);
      if(st){st.classList.remove('qm-cast-glow');void st.offsetWidth;
        st.classList.add('qm-cast-glow');
        setTimeout(function(){st.classList.remove('qm-cast-glow');},550);}
      if(fx.crit){
        var fl=document.createElement('div');fl.className='qm-crit-flash';
        document.body.appendChild(fl);
        setTimeout(function(){if(fl.remove)fl.remove();},350);
      }
      try{if(navigator.vibrate)navigator.vibrate(fx.crit?[50,30,80]:25);}catch(e){}
    }
  };
})();
