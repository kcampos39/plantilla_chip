#!/bin/sh
set -eu
: "${PORT:=10000}"
: "${SITE_USER:=docente}"
if [ -z "${SITE_PASSWORD:-}" ]; then
  echo 'ERROR: configura SITE_PASSWORD en Render Environment antes de iniciar.' >&2
  exit 1
fi
# Render entrega HTTPS al navegador y redirige al puerto Apache interno.
sed -i "s/^Listen 80$/Listen ${PORT}/" /etc/apache2/ports.conf
sed "s/__PORT__/${PORT}/g" /etc/apache2/sites-available/render-template.conf > /etc/apache2/sites-available/000-default.conf
htpasswd -Bbc /etc/apache2/site.htpasswd "$SITE_USER" "$SITE_PASSWORD" >/dev/null
chown root:www-data /etc/apache2/site.htpasswd
chmod 640 /etc/apache2/site.htpasswd
# Inicializar la demostracion SQLite con los datos originales, solo si falta.
# Render Free usa almacenamiento efimero: tras reinicios / deploys la base
# vuelve a los 47 registros iniciales; las altas nuevas NO son permanentes.
if [ "${DB_DRIVER:-sqlite}" = "sqlite" ]; then
  db_path="${DB_SQLITE_PATH:-/tmp/organos_chip.sqlite}"
  case "$db_path" in /tmp/*) ;; *) echo 'DB_SQLITE_PATH debe estar bajo /tmp/' >&2; exit 1 ;; esac
  if [ ! -s "$db_path" ]; then
    cp /opt/organos_chip_inicial.sqlite3 "$db_path"
    echo 'SQLite inicial cargada: estudio_org=26, investigacion_org=11, aplicaciones_medicas=10.'
  else
    echo 'SQLite previa conservada para esta instancia.'
  fi
  chown www-data:www-data "$db_path"
  chmod 660 "$db_path"
fi
# Gunicorn interno; PHP usa http://127.0.0.1:5055/api/analizar.
cd /opt/python_chip_backend
/opt/venv/bin/gunicorn --bind 127.0.0.1:5055 --workers 1 --threads 2 --timeout 70 --access-logfile - --error-logfile - app:app &
py_pid=$!
cleanup() { kill "$py_pid" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
apache2-foreground &
web_pid=$!
wait "$web_pid"
