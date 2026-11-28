# Versión plana para GitHub: TODOS los archivos están en la raíz del repositorio.
# El contenedor coloca cada tipo de archivo en su carpeta de ejecución correcta.
FROM php:8.3-apache-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-venv python3-pip ca-certificates apache2-utils \
    libcurl4-openssl-dev libsqlite3-dev pkg-config \
    && docker-php-ext-install -j2 pdo_mysql pdo_sqlite curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/python_chip_backend
COPY requirements.txt /tmp/python-requirements.txt
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir -r /tmp/python-requirements.txt

# Backend Python (NO público)
COPY app.py modelos.py /opt/python_chip_backend/
COPY probar_python.py imagen_prueba_sintetica.png /opt/python_chip_backend/

# Respaldo SQLite (NO público): contiene tus 3 tablas y 47 registros iniciales.
COPY organos_chip_inicial.sqlite3 /opt/organos_chip_inicial.sqlite3

# Sitio web servido por Apache. Estos archivos también están planos en GitHub.
COPY index.html /var/www/html/
COPY *.php /var/www/html/
COPY *.css /var/www/html/
COPY *.js /var/www/html/
COPY *.jpg /var/www/html/
COPY tm-navbar.png formulario-chip.png gestion-chip.png /var/www/html/

COPY apache-vhost.conf /etc/apache2/sites-available/render-template.conf
COPY start.sh /usr/local/bin/start-render.sh
RUN chmod +x /usr/local/bin/start-render.sh \
    && a2enmod headers \
    && mkdir -p /tmp \
    && chown -R www-data:www-data /tmp

ENV PYTHONUNBUFFERED=1 \
    DB_DRIVER=sqlite \
    DB_SQLITE_PATH=/tmp/organos_chip.sqlite \
    PORT=10000

EXPOSE 10000
CMD ["/usr/local/bin/start-render.sh"]
