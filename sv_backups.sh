#!/bin/bash
echo '--- /opt/qms 下备份类目录/文件 ---'
sudo du -sh /opt/qms/backup_v0.5.50 /opt/qms/backup_v0.5.55 /opt/qms/backup_v0.5.56 /opt/qms/.bak_v056_20261213 2>/dev/null
sudo ls -d /opt/qms/backup_* /opt/qms/.bak_* /opt/qms/hotfix.bak.* /opt/qms/hotfix_bak_* 2>/dev/null
echo
echo '--- 备份类文件计数与总占用 ---'
sudo bash -c 'ls -1 /opt/qms/*.bak.* /opt/qms/hotfix/*.bak.* 2>/dev/null | wc -l'
sudo bash -c 'du -ch /opt/qms/*.bak.* /opt/qms/hotfix/*.bak.* /opt/qms/backup_* /opt/qms/.bak_* /opt/qms/hotfix.bak.* /opt/qms/hotfix_bak_* 2>/dev/null | tail -1'
echo
echo '--- 是否已有 v0.5.58 备份目录 ---'
sudo ls -la /opt/qms/backup_v0.5.58 2>&1 | head -6
echo
echo '--- 线上客户端/数据的当前 sha ---'
sha256sum /opt/qms/历练点怪物表.json /opt/qms/野怪分级.json /opt/qms/client.html /opt/qms/engine.js /opt/qms/BUILD_ID.json /opt/qms/server/index.js 2>&1