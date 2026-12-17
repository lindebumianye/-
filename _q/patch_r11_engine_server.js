const fs = require('fs');
function rep(s, old, neu, label, expect = 1) {
  const n = s.split(old).length - 1;
  if (n !== expect) throw new Error('[' + label + '] expect ' + expect + ' got ' + n + ' :: ' + old.slice(0, 60));
  return s.split(old).join(neu);
}
function edit(file, fn) { const s = fs.readFileSync(file, 'utf8'); const out = fn(s); fs.writeFileSync(file, out, 'utf8'); console.log('OK', file, s.length, '->', out.length); }

/* ============ 1) engine.js root ============ */
edit('E:/安卓工程/engine.js', s => {
  s = rep(s, "WORLD.ROAD_NAMES = new Set(['路', '石路', '渡口', '巷道', '城外山道']);",
    "WORLD.ROAD_NAMES = new Set(['路', '石路', '桥', '巷道', '城外山道']);", 'ROAD_NAMES');
  s = rep(s, "  /** 视作道路的地名：路 / 石路 / 渡口 / 巷道 / 城外山道",
    "  /** 视作道路的地名：路 / 石路 / 桥 / 巷道 / 城外山道（第 11 批：桥＝过江木桥入路层；渡口＝木栈码头，不铺路）", 'road-comment');
  s = rep(s, "          else if (t === '渡口') code = 1;        /* 渡口是「水上的桥」：底子是水，桥由路层画 */",
    "          else if (t === '桥' || t === '渡口') code = 1;  /* 第 11 批：桥＝过江木桥（底子是水，桥面由路层画）；渡口＝临水木栈码头（底子也是水） */", 'surfaceOf');
  s = rep(s, "    WORLD, tileWorld, passableWorld, regionAt, regionFactionAt, viewportOf,",
    "    WORLD, tileWorld, passableWorld, ferryOf, ferryTarget, regionAt, regionFactionAt, viewportOf,", 'export');
  return s;
});

/* ============ 2) server/index.js ============ */
edit('E:/安卓工程/server/index.js', s => {
  s = rep(s, "INTENTS.add('soul_form_use');",
    "INTENTS.add('soul_form_use');\n// 第 11 批：渡口乘船过江（两岸成对，直接到对岸渡口）\nINTENTS.add('ferry_cross');", 'INTENTS');
  s = rep(s, "? '大江不可移动、不可涉水，只能在渡口过江'",
    "? '大江不可移动、不可涉水：走桥，或到两岸渡口乘船过江'", 'river-toast');
  const anchor = "      p.pathQueue = q; p.moving = true;\n      log(p, '自动寻路 → r' + r + 'c' + c + '（' + q.length + ' 格）');\n      push(p); break;\n    }\n\n    // ===== 阶段2n：申请进入势力层级（权威扣费 / 验令牌 / 落规矩标记） =====";
  const ferryCase = `      p.pathQueue = q; p.moving = true;
      log(p, '自动寻路 → r' + r + 'c' + c + '（' + q.length + ' 格）');
      push(p); break;
    }

    // ===== 第 11 批：渡口乘船 —— 两岸成对，直接到对岸渡口，江面仍不可走 =====
    case 'ferry_cross': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.koPending && !p.moving && !p.fight,
        '当前不能乘船')) break;
      const f = E.ferryOf(p.mapR, p.mapC);
      if (!need(client, !!f, '需站在渡口才能乘船')) break;
      const now = Date.now();
      if (p.ferryAt && now - p.ferryAt < (E.WORLD.FERRY_CD || 1200)) {
        client.send({ type: 'toast', msg: '船还没靠岸，稍等片刻', warn: true, ms: 800 }); break;
      }
      const tr = f.to[0], tc = f.to[1];
      if (!need(client, E.passableWorld(tr, tc), '对岸渡口暂时无法靠岸')) break;
      const fee = E.WORLD.FERRY_FEE || 0;
      if (fee > 0 && (p.stones || 0) < fee) {
        client.send({ type: 'toast', msg: '船资不足：需 ' + fee + ' 枚元石', warn: true, ms: 1200 }); break;
      }
      if (fee > 0) p.stones -= fee;
      p.ferryAt = now;
      p.mapR = tr; p.mapC = tc; p.pathQueue = []; p.moving = false;
      exploreAround(p, tr, tc);
      log(p, '乘船过江【' + (f.pair.name || '渡口') + '】→ r' + tr + 'c' + tc +
        (fee > 0 ? '（船资 ' + fee + ' 元石）' : ''));
      savePlayer(p); push(p); break;
    }

    // ===== 阶段2n：申请进入势力层级（权威扣费 / 验令牌 / 落规矩标记） =====`;
  s = rep(s, anchor, ferryCase, 'ferry-case');
  return s;
});

/* ============ 3) 大地图.json / runtime/大地图.json meta 重锚 ============ */
const oldDesc = '"说明": "阶段2m：南疆整图 300×400 / 青茅山核心区 2880 格 / 三寨品字聚拢（寨间距 6）/ 38 片普通大区 + 1 核心区 + 24 子地点 = 63 片 / 龟背山降级 / 三条大江贯通 / 江水不可涉水（渡口与浅滩例外）/ 中心距 28"';
const newDesc = '"说明": "阶段2m：南疆整图 360×480 / 青茅山核心区 5491 格 / 三寨品字聚拢（寨间距 16）/ 49 片普通大区 + 1 核心区 + 23 子地点 = 82 片（地点总数 89）/ 三条大江贯通 / 江格不可涉水；桥可步行过江、渡口成对乘船过江（浅滩默认不可通行）/ 最小中心距 34"';
const oldPass = '"通行": "江格不可移动、不可涉水；渡口可通行；浅滩默认不可通行，特殊情况由 canWade 放行"';
const newPass = '"通行": "江格不可移动、不可涉水；桥可步行过江（50 格）；渡口为成对木栈码头（7 对），站在渡口经 ferry_cross 乘船到对岸；浅滩默认不可通行，特殊情况由 canWade 放行"';
const oldQ = '    "桥格数": 50,';
const newQ = '    "桥渡机制": "桥 50 格＝过江木桥（可步行、桥底是水）；渡口 7 对＝木栈码头（站在渡口经 ferry_cross 乘船到对岸，FERRY_FEE=0、FERRY_CD=1200）；浅滩 18 格默认不可通行（canWade 放行）",\n    "桥格数": 50,';
for (const f of ['E:/安卓工程/大地图.json', 'E:/安卓工程/runtime/大地图.json']) {
  edit(f, s => { s = rep(s, oldDesc, newDesc, 'map-desc'); s = rep(s, oldPass, newPass, 'map-pass'); s = rep(s, oldQ, newQ, 'map-qiao'); return s; });
}

/* ============ 4) runtime/建南疆地图.py 生成器 meta ============ */
edit('E:/安卓工程/runtime/建南疆地图.py', s => {
  const oldGenDesc = `      '说明': '阶段2m：南疆整图 300×400 / 青茅山核心区 2880 格 / 三寨品字聚拢（寨间距 6）/ '
              '38 片普通大区 + 1 核心区 + 24 子地点 = 63 片 / 龟背山降级 / '
              '三条大江贯通 / 江水不可涉水（渡口与浅滩例外）/ 中心距 28',`;
  const newGenDesc = `      '说明': '阶段2m：南疆整图 %d×%d / 青茅山核心区 %d 格 / 三寨品字聚拢（寨间距 %s）/ '
              '%d 片普通大区 + 1 核心区 + %d 子地点 = %d 片 / 三条大江贯通 / '
              '江格不可涉水；桥可步行过江、渡口成对乘船过江（浅滩默认不可通行）/ 最小中心距 %s' % (
                  ROWS, COLS, core_cells, FRAME_DIST, len(BIG_NODES), len(sub_centers), len(areas), PLACE_GAP),`;
  s = rep(s, oldGenDesc, newGenDesc, 'gen-desc');
  s = rep(s, "'通行': '江格不可移动、不可涉水；渡口可通行；浅滩默认不可通行，特殊情况由 canWade 放行'}",
    "'通行': '江格不可移动、不可涉水；桥可步行过江（%d 格）；渡口为成对木栈码头（%d 对），站在渡口经 ferry_cross 乘船到对岸；浅滩默认不可通行，特殊情况由 canWade 放行' % (len(bridge_cells), len(ferry_pairs))}",
    'gen-pass');
  s = rep(s, "      '桥格数': len(bridge_cells), '渡口对数': len(ferry_pairs), '浅滩格数': len(wade_cells),",
    "      '桥渡机制': '桥 %d 格＝过江木桥（可步行、桥底是水）；渡口 %d 对＝木栈码头（站在渡口经 ferry_cross 乘船到对岸，FERRY_FEE=0、FERRY_CD=1200）；浅滩 %d 格默认不可通行（canWade 放行）' % (\n          len(bridge_cells), len(ferry_pairs), len(wade_cells)),\n      '桥格数': len(bridge_cells), '渡口对数': len(ferry_pairs), '浅滩格数': len(wade_cells),",
    'gen-qiao');
  return s;
});

/* ============ 5) tools/测底图wang.js 补 D4 桥渡双断言 ============ */
edit('E:/安卓工程/tools/测底图wang.js', s => {
  s = rep(s, "    ['D4 渡口→1 水（桥底是水）', '渡口', 1],",
    "    ['D4a 桥→1 水（桥底是水）', '桥', 1],\n    ['D4b 渡口→1 水（临水木栈码头）', '渡口', 1],", 'wang-D4');
  return s;
});