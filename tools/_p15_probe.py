# -*- coding: utf-8 -*-
import io

s = io.open(r'E:\安卓工程\engine.js', encoding='utf-8').read()
i = s.index('GU_BATTLE_BEGIN')
j = s.index('GU_BATTLE_END')
blk = s[i:j]
lines = blk.split('\n')
for n, ln in enumerate(lines):
    print(n, len(ln), ln[:150])