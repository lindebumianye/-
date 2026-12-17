#!/bin/bash
set -e
cp /tmp/v056/client.html /opt/qms/server/client.html
chown www-data:www-data /opt/qms/server/client.html
chmod 644 /opt/qms/server/client.html
ls -la /opt/qms/server/client.html
grep -o "QM_BUILD_ID *= *'[^']*'" /opt/qms/server/client.html | head -1
grep -o "QM_HOTFIX_VERSION *= *'[^']*'" /opt/qms/server/client.html | head -1