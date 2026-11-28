"""Servicio Flask local de análisis científico para Órganos en Chip.
Basado en el app.py de ejemplo; sustituye la ruta Hola Mundo y añade /api/analizar.
IMPORTANTE: solo escucha en 127.0.0.1 y no usa debug.
"""
from flask import Flask, request, jsonify
from werkzeug.exceptions import BadRequest
from modelos import DatosInvalidos, perfusion, toxicidad, imagen

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 300_000

@app.get('/')
def inicio():
    return jsonify({'status':'success','message':'Servicio Python de Órganos en Chip activo. Visita /salud.'})

@app.get('/salud')
def salud():
    return jsonify({'status':'success','servicio':'Laboratorio Python','modulos':['perfusion','toxicidad','imagen']})

@app.post('/api/analizar')
def analizar():
    if not request.is_json:
        return jsonify({'status':'error','message':'Se requiere un cuerpo JSON.'}),415
    try:
        datos=request.get_json()
        if not isinstance(datos,dict):
            raise DatosInvalidos('Se requiere un objeto JSON.')
        modulo=datos.get('modulo')
        funciones={'perfusion':perfusion,'toxicidad':toxicidad,'imagen':imagen}
        if modulo not in funciones:
            raise DatosInvalidos('Selecciona Perfusión, Toxicidad o Imágenes.')
        resultado=funciones[modulo](datos)
        return jsonify({'status':'success','resultado':resultado})
    except (DatosInvalidos,ValueError) as exc:
        return jsonify({'status':'error','message':str(exc)}),400
    except BadRequest:
        return jsonify({'status':'error','message':'JSON no válido.'}),400
    except Exception:
        app.logger.exception('Error no previsto durante análisis')
        return jsonify({'status':'error','message':'Error interno del análisis Python. Revisa la consola de Flask.'}),500

if __name__ == '__main__':
    print('Laboratorio Python: http://127.0.0.1:5055/salud')
    app.run(host='127.0.0.1',port=5055,debug=False,use_reloader=False)
