
/* ===== 阶段3k：运行时兜底与自检探针 =====
   主改造写在四份 client.html 的主脚本里（图鉴检索 / 战斗组合）与 qm3jJs（目标浮层），
   这里只负责：Esc 关闭、详情层级双保险、组合提示着色、给 20:9 自检提供指标。 */
(function(){
'use strict';
if(typeof document==='undefined')return;
window.QM3K_READY=1;

/* Esc：优先收掉玉盘目标浮层，其次图鉴详情 / 单位详情 */
document.addEventListener('keydown',function(e){
  if(!e||e.key!=='Escape')return;
  if(window.qm3kCloseRecipePicker&&document.getElementById('jdpMask')){
    window.qm3kCloseRecipePicker();return;
  }
  var a=document.getElementById('cxDetail'),b=document.getElementById('btUnit');
  if(a&&!a.hidden)a.hidden=true;
  if(b&&!b.hidden)b.hidden=true;
},true);

/* 图鉴详情层级由 3k 样式层直接钉到 12400（!important）。
   这里只做一次轻量兜底，不用 MutationObserver 监听 class，避免回调自触发。 */
try{
  var _cd=document.getElementById('cxDetail');
  if(_cd)_cd.classList.add('qm3k-top');
}catch(e){}

/* 「本次释放：蛊 → 普攻」高亮 */
setInterval(function(){
  var s=document.getElementById('seq');if(!s)return;
  s.classList.toggle('bt-combo',String(s.textContent||'').indexOf('→')>=0);
},320);

/* 自检探针（预览 / 协议脚本读它，不参与任何裁决） */
window.QM3K_INFO=function(){
  var tabs=document.querySelector('#cxTabs'),
      on=tabs?tabs.querySelector('button.on'):null,
      q=document.getElementById('cxQ'),
      d=document.getElementById('cxDetail'),
      seq=document.getElementById('seq'),
      pick=document.getElementById('jdpMask'),
      avail=window.qm3kAvailableRecipes?window.qm3kAvailableRecipes():[];
  return {
    ready:1, build:window.QM_BUILD_ID||'',
    codexKind:on?(on.getAttribute('data-k')||''):'',
    searchBox:!!q,
    searchPlaceholder:q?(q.getAttribute('placeholder')||''):'',
    searchValue:q?q.value:'',
    filtersHaveSearch:(function(){var f=document.getElementById('cxFilters');return !!(f&&f.querySelector('#cxQ'));})(),
    detailZ:d?getComputedStyle(d).zIndex:'',
    detailHidden:d?d.hidden:null,
    detailTop:d?d.classList.contains('qm3k-top'):false,
    pickerOpen:!!pick,
    pickerItems:pick?pick.querySelectorAll('[data-jdp]').length:0,
    pickerCountText:(function(){var x=document.querySelector('.jdp-count');return x?(x.textContent||''):'';})(),
    availableRecipes:avail.length,
    comboText:seq?(seq.textContent||''):'',
    comboHighlight:seq?seq.classList.contains('bt-combo'):false
  };
};
})();
