#!/bin/sh
# Creates a self-signed certificate for this computer on the first start. It stays in the
# `certs` volume and never enters the image or the repository.
set -eu
cd /etc/nginx/certs
if [ -s tls.crt ] && [ -s tls.key ]; then
  exit 0
fi
umask 077
openssl req -x509 -newkey rsa:2048 -nodes -days 825 -subj '/CN=GeoAssets local demo' \
  -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1' \
  -addext 'basicConstraints=critical,CA:FALSE' \
  -keyout tls.key -out tls.crt 2>/dev/null
echo 'Created a self-signed certificate for localhost'
