import json, os
m = json.load(open(r'E:\安卓工程\大地图.json', encoding='utf-8'))
areas = m['meta']['地点区域统计']
big = [a for a in areas if a['半径']['rx'] > 10]
mid = [a for a in areas if 5 < a['半径']['rx'] <= 10]
small = [a for a in areas if a['半径']['rx'] <= 5]
print('青茅山系', len(big), '| 大区', len(mid), '| 子地点', len(small), '| 合计', len(areas))
print('合计格数', sum(a['总格数'] for a in areas))
print()
print('大区坐标：')
for a in sorted(mid, key=lambda x: (x['中心']['r'], x['中心']['c'])):
    print('  %-18s r%-4d c%-4d 格数 %d' % (a['名称'], a['中心']['r'], a['中心']['c'], a['总格数']))
print()
print('子地点坐标：')
for a in sorted(small, key=lambda x: (x['中心']['r'], x['中心']['c'])):
    print('  %-14s r%-4d c%-4d 格数 %d' % (a['名称'], a['中心']['r'], a['中心']['c'], a['总格数']))