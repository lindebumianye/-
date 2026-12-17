#!/bin/bash
set -e
echo "== 1) 线上改前 md5"
md5sum /opt/qms/server/index.js /opt/qms/server/client.html
echo "== 2) 备份"
tar czf /tmp/backup_before_unrefined0616.tgz -C /opt/qms server/index.js server/client.html
ls -la /tmp/backup_before_unrefined0616.tgz
echo "== 3) 覆盖（仅 2 个改动文件）"
sudo -n install -o www-data -g www-data -m 644 /tmp/unrefined0616/index.js /opt/qms/server/index.js
sudo -n install -o www-data -g www-data -m 644 /tmp/unrefined0616/client.html /opt/qms/server/client.html
echo "== 4) 改后 md5"
md5sum /opt/qms/server/index.js /opt/qms/server/client.html
echo "== 5) 重启"
sudo -n env PM2_HOME=/root/.pm2 /usr/bin/pm2 restart qms
sleep 2
echo "== 6) 健康检查"
curl -s http://127.0.0.1:8787/health; echo
curl -s -o /dev/null -w "client.html HTTP %{http_code}\n" http://127.0.0.1:8787/client.html
echo "== 7) 线上源码扫描"
grep -c "不能参与合炼" /opt/qms/server/index.js || true
grep -c "v0.5.60：未炼化的蛊也可以作为合炼材料" /opt/qms/server/index.js || true
grep -c "可以作为合炼材料" /opt/qms/server/client.html || true
echo "== 8) 线上单测"
node /tmp/unrefined0616/test.js