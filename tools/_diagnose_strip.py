import os, re, difflib
WB = r'E:\安卓工程'
def rd(p):
    return open(os.path.join(WB, p), encoding='utf-8').read()
DCSS = rd('styles/dark/client.html')
PCSS = rd('styles/pixel_a/client.html')
_B9 = rd('styles/base/client.html')
_D9 = DCSS[DCSS.find('/* ===== QM_CITY_DARK_BEGIN ===== */'):]
_P9 = PCSS[PCSS.find('\n/* ===== QM_CITY_PIXEL_BEGIN ===== */'):]
print('D9 尾部长度', len(_D9))
print('B9 是否含 D9 尾部:', _D9 in _B9)
if _D9 not in _B9:
    # 找最长公共尾部
    n = 0
    while n < min(len(_D9), len(_B9)) and _D9[len(_D9)-1-n] == _B9[len(_B9)-1-n]:
        n += 1
    print('公共尾部长度', n)
    print('D9 尾差:', repr(_D9[len(_D9)-n-80:len(_D9)-n+40]))
    print('B9 尾差:', repr(_B9[len(_B9)-n-80:len(_B9)-n+40]))