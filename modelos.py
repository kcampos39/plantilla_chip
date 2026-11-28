"""Modelos científicos didácticos. No validados para uso clínico.
Se usan NumPy y SciPy para la integración matricial, optimización y segmentación.
"""
from __future__ import annotations
import math
from typing import Any
import numpy as np
from scipy.linalg import expm
from scipy.optimize import least_squares
from scipy import ndimage

class DatosInvalidos(ValueError):
    pass

def numero(d: dict, clave: str, inferior: float, superior: float, *, entero: bool=False) -> float:
    value=d.get(clave)
    if isinstance(value, bool) or not isinstance(value, (int,float)) or not math.isfinite(value):
        raise DatosInvalidos(f"El campo {clave} debe ser un número válido.")
    n=float(value)
    if not inferior <= n <= superior or (entero and not n.is_integer()):
        raise DatosInvalidos(f"El campo {clave} debe estar entre {inferior} y {superior}.")
    return n

def _resolver(cin:float, flujo:float, ps:float, cl:float, pulso:float, total:float):
    # Equivale al modelo el modelo de referencia de dos compartimentos: canal (0,3mL), tejido (1,2mL).
    vc,vt=0.3,1.2
    q=60.0*flujo
    a=np.array([[-(q+ps)/vc,ps/vc],[ps/vt,-(ps+cl)/vt]],dtype=float)
    b=np.array([q/vc,0.0])
    n1,n2=120,180
    h1=pulso/n1
    h2=(total-pulso)/n2
    e1=expm(a*h1)
    e2=expm(a*h2)
    equilibrio=np.linalg.solve(-a,b*cin)
    t=np.empty(n1+n2+1)
    c=np.zeros_like(t)
    tejido=np.zeros_like(t)
    t[0]=0.0
    x=np.zeros(2)
    for i in range(1,n1+1):
        x=equilibrio+e1@(x-equilibrio)
        t[i]=i*h1; c[i]=max(x[0],0); tejido[i]=max(x[1],0)
    for j in range(1,n2+1):
        x=e2@x
        k=n1+j
        t[k]=pulso+j*h2; c[k]=max(x[0],0); tejido[k]=max(x[1],0)
    return t,c,tejido

def _tiempo_sobre(t:np.ndarray, concentracion:np.ndarray, umbral:float)->float:
    horas=0.0
    for i in range(len(t)-1):
        a,b=concentracion[i]-umbral,concentracion[i+1]-umbral
        dt=t[i+1]-t[i]
        if a>=0 and b>=0: horas+=dt
        elif (a>=0) != (b>=0):
            frac=float(np.clip(-a/(b-a),0,1))
            horas+=dt*(frac if a>=0 else 1-frac)
    return horas

def perfusion(d:dict[str,Any])->dict:
    limites={'concentracion':(0.1,100),'flujo':(.005,.3),'permeabilidad':(.05,5),
             'depuracion':(0,3),'pulso':(.1,8),'duracion':(2,48),'umbral':(.1,100)}
    p={k:numero(d,k,*v) for k,v in limites.items()}
    if p['pulso']>=p['duracion']:
        raise DatosInvalidos('El pulso debe durar menos que el tiempo total de observación.')
    t,canal,tejido=_resolver(p['concentracion'],p['flujo'],p['permeabilidad'],p['depuracion'],p['pulso'],p['duracion'])
    k=int(np.argmax(tejido))
    auc=float(np.sum(np.diff(t)*(tejido[:-1]+tejido[1:])/2.0))
    return {
        'modulo':'perfusion',
        'tiempo_h':t.tolist(), 'canal_ug_ml':canal.tolist(), 'tejido_ug_ml':tejido.tolist(),
        'resumen':{'cmax_tejido_ug_ml':float(tejido[k]),'tiempo_cmax_h':float(t[k]),
                   'auc_tejido_ug_h_ml':auc,
                   'tiempo_sobre_umbral_h':_tiempo_sobre(t,tejido,p['umbral'])},
        'parametros':p,
        'advertencia':'Modelo didáctico con volúmenes hipotéticos. No permite hacer conclusiones clínicas.'
    }

def toxicidad(d:dict[str,Any])->dict:
    xx,yy=d.get('concentraciones'),d.get('viabilidades')
    if not isinstance(xx,list) or not isinstance(yy,list) or not 5<=len(xx)<=30 or len(xx)!=len(yy):
        raise DatosInvalidos('Introduce de 5 a 30 parejas de concentración y viabilidad.')
    x=np.array([numero({'x':v},'x',1e-100,10000) for v in xx],dtype=float)
    y=np.array([numero({'y':v},'y',0,120) for v in yy],dtype=float)
    if np.unique(x).size < 5 or np.ptp(y)<15:
        raise DatosInvalidos('Se requieren cinco concentraciones distintas y una variación de viabilidad de 15 puntos o más.')
    order=np.argsort(x)
    x,y=x[order],y[order]
    # Ajuste decreciente de cuatro parámetros, por mínimos cuadrados acotados:
    # y = base + amplitud / (1 + (x/CE50)^Hill).
    # Se prueban varios puntos iniciales para evitar convergencia local.
    lo,hi=math.log(float(x.min()/10)),math.log(float(x.max()*10))
    def f(theta,xs):
        base,amp,log_ce,hill=theta
        z=np.clip(hill*(np.log(xs)-log_ce),-60,60)
        return base+amp/(1+np.exp(z))
    mejor=None
    for c0 in np.geomspace(float(x.min()),float(x.max()),4):
        ini=np.array([max(-5,min(105,float(y.min()))),max(1,min(125,float(np.ptp(y)))),math.log(c0),1.3])
        fit=least_squares(lambda th:f(th,x)-y,ini,bounds=([-10,0.1,lo,.25],[115,140,hi,6.0]),
                          max_nfev=800,ftol=1e-10,xtol=1e-10)
        err=float(np.sum(fit.fun**2))
        if mejor is None or err<mejor[0]: mejor=(err,fit.x)
    error,theta=mejor
    base,amp,log_ce,hill=map(float,theta)
    ce=math.exp(log_ce)
    if base+amp>130 or not np.isfinite(error):
        raise DatosInvalidos('Los datos no permiten un ajuste 4PL descendente válido.')
    sst=float(np.sum((y-np.mean(y))**2))
    r2=1-error/max(sst,1e-12)
    curva_x=np.geomspace(float(x.min()),float(x.max()),141)
    aviso='La CE50 es un parámetro del ajuste, no una dosis segura.'
    if not float(x.min()) <= ce <= float(x.max()):
        aviso='La CE50 está fuera de las concentraciones medidas: es una extrapolación.'
    if r2<.8: aviso+=' El ajuste presenta concordancia limitada con las mediciones.'
    return {'modulo':'toxicidad','concentraciones':x.tolist(),'viabilidad_observada':y.tolist(),
            'curva_concentraciones':curva_x.tolist(),'curva_viabilidad':f(theta,curva_x).tolist(),
            'resumen':{'ce50_ug_ml':ce,'hill':hill,'r2':r2,'rmse_porcentaje':math.sqrt(error/len(y)),
                       'n_muestras':len(y)},'advertencia':aviso}

def _otsu(hist:np.ndarray)->int:
    total=float(hist.sum())
    weighted=np.arange(256)*hist
    acc_n=np.cumsum(hist)[:-1]
    acc_s=np.cumsum(weighted)[:-1]
    rn=total-acc_n
    valid=(acc_n>0)&(rn>0)
    scores=np.zeros(255)
    scores[valid]=acc_n[valid]*rn[valid]*((acc_s[valid]/acc_n[valid]-(weighted.sum()-acc_s[valid])/rn[valid])**2)
    if not np.any(valid): return 127
    return int(np.argmax(scores))

def imagen(d:dict[str,Any])->dict:
    arr=d.get('pixeles')
    if not isinstance(arr,list) or len(arr)!=128*128:
        raise DatosInvalidos('Se necesitan 16.384 intensidades de una imagen de 128 × 128 píxeles.')
    p=np.asarray(arr)
    if (p.dtype.kind not in 'iu') or np.any(p<0) or np.any(p>255):
        raise DatosInvalidos('Los píxeles deben ser números enteros de 0 a 255.')
    umbral=int(numero(d,'umbral',0,254,entero=True))
    minimo=int(numero(d,'area_min',5,800,entero=True))
    oscuro=int(numero(d,'oscuro',0,1,entero=True))
    gris=p.astype(float).reshape((128,128))
    # Promedio 3x3, con corrección en bordes; binarización por Otsu opcional.
    suma=ndimage.convolve(gris,np.ones((3,3)),mode='constant',cval=0)
    cuenta=ndimage.convolve(np.ones_like(gris),np.ones((3,3)),mode='constant',cval=0)
    suave=suma/cuenta
    if umbral==0: umbral=_otsu(np.bincount(np.rint(suave).astype(np.uint8).ravel(),minlength=256))
    candidato=suave<=umbral if oscuro==1 else suave>umbral
    # Conectividad-4 (cruz), igual que en el modelo de referencia.
    etiquetas,n=ndimage.label(candidato,structure=ndimage.generate_binary_structure(2,1))
    areas=np.bincount(etiquetas.ravel(),minlength=n+1)
    aprobadas=(areas>=minimo)&(areas<=round(.4*128*128))
    aprobadas[0]=False
    mask=aprobadas[etiquetas]
    ids=np.flatnonzero(aprobadas)
    lista=[int(areas[i]) for i in ids]
    area_total=int(np.count_nonzero(mask))
    return {'modulo':'imagen','ancho':128,'alto':128,'mascara':mask.astype(np.uint8).ravel().tolist(),
            'areas_px':lista,'resumen':{'regiones':len(lista),'area_media_px':area_total/len(lista) if lista else 0.,
            'area_total_px':area_total,'cobertura_pct':100*area_total/(128*128),'umbral_utilizado':umbral,'area_minima_px':minimo},
            'advertencia':'Las regiones pueden ser células agrupadas, artefactos u otros objetos; no son diagnósticos ni un conteo celular validado.'}
