# -*- coding: utf-8 -*-
p = r'E:\安卓工程\styles\skins\qm_skins.js'
t = open(p, encoding='utf-8').read()
old = """  /* 第 15 批：点位整体贴图 · place 态通用规则（不套 mountain/water 的伪元素动效） */
  var stp=document.createElement('style'); stp.id='qmPlaceArtCss';
  stp.textContent=[
    'html[data-qm-tile-art-style="dark"] #mapGrid .tile[data-qm-art="place"]{background-color:#0d1411!important;border-color:#1f2b26!important;}',
    'html[data-qm-tile-art-style="pixel_a"] #mapGrid .tile[data-qm-art="place"]{border-color:#222a24!important;box-shadow:inset 0 0 4px rgba(0,0,0,.85)!important;}'
  ].join('\\n');
  document.head.appendChild(stp);"""
new = """  /* 第 15 批：点位整体贴图 · place 态通用规则（不套 mountain/water 的伪元素动效；
     不另建 style 节点——契约要求全注册表只有 1 个 active style，随 SKINS[id] 同块注入） */
  var PLACE_CSS=[
    'html[data-qm-tile-art-style="dark"] #mapGrid .tile[data-qm-art="place"]{background-color:#0d1411!important;border-color:#1f2b26!important;}',
    'html[data-qm-tile-art-style="pixel_a"] #mapGrid .tile[data-qm-art="place"]{border-color:#222a24!important;box-shadow:inset 0 0 4px rgba(0,0,0,.85)!important;}'
  ].join('\\n');"""
assert t.count(old) == 1, ('old', t.count(old))
t = t.replace(old, new)

o2 = "cur=id;on=true;st.textContent=SKINS[id];"
n2 = "cur=id;on=true;st.textContent=SKINS[id]+'\\n'+PLACE_CSS;"
assert t.count(o2) == 1, ('o2', t.count(o2))
t = t.replace(o2, n2)
open(p, 'w', encoding='utf-8', newline='\n').write(t)

# 测点位整体贴图.js：C 项把 qmPlaceArtCss 改查 PLACE_CSS
tp = r'E:\安卓工程\tools\测点位整体贴图.js'
s = open(tp, encoding='utf-8').read()
s2 = s.replace("t.includes('qmPlaceArtCss')", "t.includes('PLACE_CSS')")
assert s2 != s
open(tp, 'w', encoding='utf-8', newline='\n').write(s2)
print('single active style restored')