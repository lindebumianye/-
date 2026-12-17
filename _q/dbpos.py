import sqlite3, json
c = sqlite3.connect('E:/压测/服_新系统/server/data/qingmao.db')
row = c.execute("select account_id,snapshot from players where account_id='skinview01'").fetchone()
print('found', bool(row))
if row:
    d = json.loads(row[1])
    print({k: d.get(k) for k in ('mapR','mapC','name','nick','phase','hp','x','y','alive','dead','nameShow')})
    print('keys', list(d.keys())[:40])
acc = c.execute("select account_id,code,state,pass from accounts where account_id='skinview01'").fetchone()
print('acc', acc)