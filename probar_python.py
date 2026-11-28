"""Pruebas sin necesidad de abrir XAMPP ni Flask."""
from modelos import perfusion, toxicidad, imagen
import numpy as np

def main():
    r=perfusion({'concentracion':10,'flujo':.08,'permeabilidad':1.2,'depuracion':.2,'pulso':2,'duracion':12,'umbral':5})
    s=r['resumen']
    assert abs(s['cmax_tejido_ug_ml']-6.9936)<0.01,s
    assert abs(s['auc_tejido_ug_h_ml']-16.5509)<0.02,s
    print('1. Perfusión: Cmax =',round(s['cmax_tejido_ug_ml'],4),'AUC =',round(s['auc_tejido_ug_h_ml'],4))
    t=toxicidad({'concentraciones':[.1,.2,.5,1,2,5,10,20], 'viabilidades':[99,97,94,85,70,37,17,10]})
    assert t['resumen']['r2']>.95,t['resumen']
    print('2. Toxicidad: CE50 =',round(t['resumen']['ce50_ug_ml'],3),'R2 =',round(t['resumen']['r2'],4))
    x=np.ones((128,128),dtype=np.uint8)*220
    x[20:39,20:41]=30; x[65:89,70:95]=35
    im=imagen({'pixeles':x.ravel().tolist(),'umbral':0,'area_min':30,'oscuro':1})
    assert im['resumen']['regiones']==2,im['resumen']
    print('3. Imágenes: regiones =',im['resumen']['regiones'],'cobertura =',round(im['resumen']['cobertura_pct'],2),'%')
    print('PRUEBAS PYTHON SUPERADAS.')

if __name__ == '__main__': main()
