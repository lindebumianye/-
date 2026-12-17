# -*- coding: utf-8 -*-
p = r'E:\安卓工程\styles\skins\qm_skins.js'
t = open(p, encoding='utf-8').read()

o1 = """      var g=document.getElementById('mapGrid');if(!g)return{gridFound:false};
      var a=g.querySelectorAll('.tile'),m=0,w=0,rd=0,bn=0,md=0,oc=0,
          bt=0,wp=0,mb=0,th=0,bld=0,gt=0,ar=0,bd=0,fl=0,cv=0,
          br=0,dk=0,o=0,sp=0,anim=0,motes=0,deep=0,pl=0;"""
n1 = """      var g=document.getElementById('mapGrid');if(!g)return{gridFound:false};
      var pl=0;
      var a=g.querySelectorAll('.tile'),m=0,w=0,rd=0,bn=0,md=0,oc=0,
          bt=0,wp=0,mb=0,th=0,bld=0,gt=0,ar=0,bd=0,fl=0,cv=0,
          br=0,dk=0,o=0,sp=0,anim=0,motes=0,deep=0;"""
assert t.count(o1) == 1, ('o1', t.count(o1))
t = t.replace(o1, n1)

o2 = "board:bd,waterfall:fl,cave:cv,bridge:br,dock:dk,other:o,place:pl,spCount:sp,deep:deep,motes:motes,"
n2 = "place:pl,\n              board:bd,waterfall:fl,cave:cv,bridge:br,dock:dk,other:o,spCount:sp,deep:deep,motes:motes,"
assert t.count(o2) == 1, ('o2', t.count(o2))
t = t.replace(o2, n2)

open(p, 'w', encoding='utf-8', newline='\n').write(t)
print('audit anchors restored')