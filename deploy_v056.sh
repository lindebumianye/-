#!/bin/bash
set -e
cp /tmp/v056/engine.js        /opt/qms/engine.js
cp /tmp/v056/client.html      /opt/qms/client.html
cp /tmp/v056/BUILD_ID.json    /opt/qms/BUILD_ID.json
cp /tmp/v056/x.json           /opt/qms/历练点怪物表.json
cp /tmp/v056/v0.5.56.zip      /opt/qms/hotfix/v0.5.56.zip
cp /tmp/v056/manifest.json    /opt/qms/hotfix/manifest.json
chown www-data:www-data /opt/qms/engine.js /opt/qms/client.html /opt/qms/BUILD_ID.json \
  /opt/qms/历练点怪物表.json /opt/qms/hotfix/v0.5.56.zip /opt/qms/hotfix/manifest.json
chmod 644 /opt/qms/engine.js /opt/qms/client.html /opt/qms/BUILD_ID.json \
  /opt/qms/历练点怪物表.json /opt/qms/hotfix/v0.5.56.zip /opt/qms/hotfix/manifest.json
sed -i "s/const WORLD_REV = '3a';/const WORLD_REV = '3b';/" /opt/qms/server/index.js
grep -n "WORLD_REV = " /opt/qms/server/index.js
ls -la /opt/qms/engine.js /opt/qms/client.html /opt/qms/BUILD_ID.json /opt/qms/历练点怪物表.json /opt/qms/hotfix/v0.5.56.zip /opt/qms/hotfix/manifest.json