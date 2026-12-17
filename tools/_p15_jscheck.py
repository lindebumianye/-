# -*- coding: utf-8 -*-
"""抽取 client.html 里的 QM_SETTINGS_JS 块做语法检查（node --check）。"""
import io, os, subprocess, sys

WB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(WB, 'server', 'client.html')
s = io.open(p, encoding='utf-8').read()
B = '// ===== QM_SETTINGS_JS_BEGIN ====='
E = '// ===== QM_SETTINGS_JS_END ====='
i = s.index(B) + len(B)
j = s.index(E)
code = s[i:j]
out = os.path.join(WB, 'tools', '_p15_settings_block.js')
io.open(out, 'w', encoding='utf-8', newline='\n').write(code)
print('抽取 %d 字符' % len(code))
r = subprocess.run(['node', '--check', out], capture_output=True, text=True)
print('exit', r.returncode, r.stdout.strip(), r.stderr.strip()[:400])
sys.exit(r.returncode)