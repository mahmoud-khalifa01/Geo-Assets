#!/bin/sh
# Entry point of the `cloud` image: nginx in front, the API behind it, one container.
set -eu
. /opt/deploy/map-hosts.envsh
sed -e 's#${API_URL}#http://127.0.0.1:3000#' -e "s#\${MAP_HOSTS}#$MAP_HOSTS#g" \
  /opt/deploy/nginx.conf.template >/etc/nginx/conf.d/app.conf
nginx
exec node dist/server.js
