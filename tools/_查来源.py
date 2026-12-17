# -*- coding: utf-8 -*-
import json, os

NAMES = ['藤讯蛊', '火衣蛊', '灵涎蛊', '一星半点蛊', '肥甲虫', '月霓裳', '书虫', '酒囊花蛊',
         '饭袋草蛊', '黄骆天牛蛊', '熊力蛊', '大力蛊', '金光虫', '一气金光虫', '爱生离', '三气仙蛊']


def pick(p, keys):
    d = json.load(open(p, encoding='utf-8'))
    g = d.get('蛊虫')
    print('#' * 70)
    print(os.path.basename(p), type(g).__name__)
    it = g.items() if isinstance(g, dict) else [(x.get('名称'), x) for x in g]
    for k, v in it:
        if k in NAMES or v.get('名称') in NAMES or v.get('蛊名') in NAMES:
            out = {kk: v.get(kk) for kk in keys if kk in v}
            print('-' * 50)
            print(json.dumps(out, ensure_ascii=False)[:600])


pick(r'E:\安卓工程\修订蛊虫收录表.json', ['蛊名', '类别', '转数原文', '流派', '简介', '机制原文', '来源', '收录册'])
pick(r'E:\安卓工程\蛊虫加强表.json', ['名称', '转数', '流派', '效果原文', '描述', '考据', '原稿自带数值'])
pick(r'E:\安卓工程\四至五转蛊虫表.json', ['名称', '转数', '流派', '章头流派', '标题流派栏', '战斗', '原文', '订正'])
pick(r'E:\安卓工程\蛊虫战斗表.json', ['名称', '转数', '流派', '机制陈述', '机制原文', '简介', '来源'])