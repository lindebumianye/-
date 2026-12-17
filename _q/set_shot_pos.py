import sqlite3, json, sys
r, c = int(sys.argv[1]), int(sys.argv[2])
db = 'E:/压测/_q/服_截图/server/data/qingmao.db'
con = sqlite3.connect(db)
row = con.execute("select snapshot from players where account_id='skinview01'").fetchone()
d = json.loads(row[0]); d['mapR'] = r; d['mapC'] = c; d['phase'] = 'world'; d['dead'] = False
con.execute("update players set snapshot=? where account_id='skinview01'", (json.dumps(d, ensure_ascii=False),))
con.commit(); con.close(); print('set pos', r, c)