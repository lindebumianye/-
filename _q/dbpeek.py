import sqlite3, json
c = sqlite3.connect('E:/压测/服_新系统/server/data/qingmao.db')
print(c.execute("select name from sqlite_master where type='table'").fetchall())
for t in ['players', 'users', 'accounts']:
    try:
        print('---', t, c.execute(f'pragma table_info({t})').fetchall()[:20])
    except Exception as e:
        print(t, e)
try:
    rows = c.execute("select * from players").fetchall()
    print('players rows', len(rows))
    desc = [d[0] for d in c.execute("select * from players limit 1").description]
    print(desc)
    for r in rows[:10]:
        d = dict(zip(desc, r))
        print({k: (str(v)[:120] if isinstance(v, str) else v) for k, v in d.items() if k in ('id','name','nick','账号','昵称','data','save') or 'id' in k.lower()})
except Exception as e:
    print('players err', e)