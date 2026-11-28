#!/bin/sh
set -eu
: "${PORT:=10000}"

# Render termina HTTPS; Apache recibe trafico en el puerto PORT.
sed -i "s/^Listen 80$/Listen ${PORT}/" /etc/apache2/ports.conf
sed "s/__PORT__/${PORT}/g" /etc/apache2/sites-available/render-template.conf > /etc/apache2/sites-available/000-default.conf

# Inicializa SQLite con los datos originales si no existe aun.
# En Render Free los cambios son temporales y no persisten en nuevos despliegues.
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

# Flask escucha solamente dentro del contenedor; PHP lo usa via localhost.
cd /opt/python_chip_backend
/opt/venv/bin/gunicorn --bind 127.0.0.1:5055 --workers 1 --threads 2 --timeout 70 --access-logfile - --error-logfile - app:app &
py_pid=$!
cleanup() { kill "$py_pid" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
apache2-foreground &
web_pid=$!
wait "$web_pid"
