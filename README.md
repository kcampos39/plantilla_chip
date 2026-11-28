# Órganos en chip — Python con Gemini — GitHub y Render

## IMPORTANTE: Este proyecto está preparado SIN carpetas

**Todos los archivos de este ZIP están sueltos en la raíz.** No hay que subir una carpeta `htdocs`, `backend_python` ni `database` a GitHub. Se modificaron el `Dockerfile` y las rutas de CSS, JS e imágenes para esta disposición.

### Paso 1: subir a GitHub usando la página web

1. Extrae **todo el ZIP** en una carpeta de tu computador.
2. Abre https://github.com/new y crea un repositorio (se recomienda **privado** porque contiene datos de tu base académica).
3. En el repositorio abre **Add file → Upload files** (o pulsa el enlace **uploading an existing file**).
4. Desde el Explorador de Windows **entra en la carpeta extraída**, presiona **Ctrl + A** para seleccionar **todos los archivos que están dentro** y arrástralos a la página de GitHub. También puedes usar **choose your files** y seleccionar todos los archivos. **No arrastres el ZIP cerrado ni subas una carpeta contenedora.**
5. Verifica que en la lista de GitHub veas **`Dockerfile`, `render.yaml`, `index.html`, `app.py`, `db.php` y `organos_chip_inicial.sqlite3` todos al mismo nivel**. Son archivos, no carpetas.
6. Abajo pulsa **Commit changes**.

### Paso 2: publicar en Render

1. Abre https://dashboard.render.com/ y conecta tu cuenta GitHub.
2. Elige **New → Blueprint**, selecciona el repositorio y confirma la detección del archivo **`render.yaml`** que está **en la raíz**. Como alternativa: **New → Web Service**, conecta el repositorio y selecciona **Docker** (Dockerfile en la raíz).
3. Cuando Render solicite variables de entorno, define **`SITE_PASSWORD`** con una contraseña privada. El usuario predeterminado es `docente`.
   En versión Gemini: en **Environment** agrega **`GEMINI_API_KEY`** como secreto (no a GitHub).
4. Espera a que termine el despliegue y abre `https://NOMBRE-DEL-SERVICIO.onrender.com/` (la URL exacta la proporciona Render).
5. Introduce usuario `docente` y tu contraseña. En Gestión de estudios presiona **Leer datos**. Deberían verse los **26 estudios** exportados de XAMPP, y las **gráficas** correspondientes.
6. En Laboratorio Python comprueba Perfusión, Toxicidad e Imágenes.

> **No tienes que escribir ninguna ruta de carpeta en Render.** Los archivos PHP, CSS, JS e imágenes se sirven desde la raíz de la URL. `app.py` y `modelos.py` se ejecutan internamente con Gunicorn. No se usa MATLAB.

### Datos originales incorporados

- `organos_chip.sql`: respaldo original MariaDB/MySQL que compartiste.
- `organos_chip_inicial.sqlite3`: copia SQLite de uso inicial para Render, con las tres tablas originales y **47 registros**.
- `schema_mysql.sql`: instrucciones para crear las tres tablas si algún día usas MySQL; **no lo ejecutes en Render**.
- Tablas: `estudio_org` (**26**), `investigacion_org` (**11**), `aplicaciones_medicas` (**10**).

El sitio permite **leer, registrar, modificar y eliminar** estudios y actualizar las gráficas. El servicio Render gratuito utiliza almacenamiento temporal (`/tmp/organos_chip.sqlite`): **los estudios nuevos y los cambios NO son persistentes después de reinicios o nuevos despliegues**. Al reiniciar se restaura la copia inicial de GitHub. Para conservación permanente se requiere almacenamiento persistente u otro servicio de base de datos.

### Rutas importantes (ya configuradas)

| Archivo en GitHub | Dónde queda en el contenedor Docker |
|---|---|
| `index.html`, `*.php`, `*.css`, `*.js`, imágenes | `/var/www/html/` (web pública bajo contraseña) |
| `app.py`, `modelos.py` | `/opt/python_chip_backend/` (Flask solo en puerto interno 5055) |
| `organos_chip_inicial.sqlite3` | `/opt/organos_chip_inicial.sqlite3` (semilla NO pública) |
| `apache-vhost.conf` | `/etc/apache2/sites-available/render-template.conf` |
| `start.sh` | `/usr/local/bin/start-render.sh` |

**NO cambies estas rutas** ni pongas `htdocs/`, `backend_python/`, `database/`, `render/` delante de los archivos. 

### Seguridad y límites

- Nunca subas `gemini_config.php`, `.env` con credenciales o claves API a GitHub.
- El sitio solicita usuario y contraseña por autenticación básica en el dominio HTTPS de Render.
- La web tiene operaciones de borrado; para un uso real necesitas usuarios/roles, copias de seguridad y base persistente. Usa este ejemplo como **demostración académica**.
- La base inicial incluida puede exponerse a quienes accedan al repositorio. Si contiene información privada, mantén el repositorio privado.
- **No subas `.venv`, `__pycache__` ni archivos temporales**. Se instalan las dependencias al desplegar.

### Pruebas rápidas

- `/` → página principal; espera autenticación.
- `/healthz.php` → respuesta JSON `{"status":"ok"}` (no requiere contraseña).
- Leer datos → 26 estudios. Registrar y modificar debería funcionar durante la sesión actual.
- Perfusión, Toxicidad, Imágenes → los cálculos se ejecutan en Python y devuelven resultados y gráficas.
- Con Gemini: verifica el botón de interpretación de resultados; sin `GEMINI_API_KEY` ese botón no podrá conectar con el proveedor.


Los archivos locales `iniciar_python.bat`, `probar_python.py` e `imagen_prueba_sintetica.png` se conservan como utilidades y no son necesarios para la publicación.

### Archivos mínimos que deben aparecer en la RAÍZ del repositorio

`Dockerfile`, `render.yaml`, `start.sh`, `apache-vhost.conf`, `app.py`, `modelos.py`, `requirements.txt`, `index.html`, `db.php`, `servidor_python.php`, `organos_chip_inicial.sqlite3`, todos los `.css`, `.js`, `.jpg`, `.png` y los PHP de gestión.
