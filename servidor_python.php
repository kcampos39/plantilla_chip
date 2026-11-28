<?php
// Puente de XAMPP a Flask. No maneja credenciales de servicios externos.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function respuesta($codigo,$mensaje) {
    http_response_code($codigo);
    echo json_encode(['status'=>'error','message'=>$mensaje],JSON_UNESCAPED_UNICODE);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respuesta(405,'Usa el método POST.');
if (!preg_match('/^application\/json(?:\s*;|\s*$)/i',$_SERVER['CONTENT_TYPE'] ?? '')) respuesta(415,'Debes enviar JSON.');
$origin=$_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $host=parse_url($origin,PHP_URL_HOST);
    $actual = preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? ''));
    if (!$host || strcasecmp($host, $actual) !== 0) respuesta(403,'Origen no permitido.');
}
$raw=file_get_contents('php://input');
if ($raw===false || strlen($raw)>250000) respuesta(413,'La solicitud excede el tamaño permitido.');
$obj=json_decode($raw,true);
if (!is_array($obj) || !in_array($obj['modulo'] ?? '',['perfusion','toxicidad','imagen'],true)) respuesta(400,'Módulo o JSON inválido.');
if (!extension_loaded('curl')) respuesta(503,'Activa la extensión cURL de PHP en XAMPP.');
// Flask escucha solo dentro de este contenedor Docker (red interna).
$ch=curl_init('http://127.0.0.1:5055/api/analizar');
curl_setopt_array($ch,[
    CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>$raw,
    CURLOPT_HTTPHEADER=>['Content-Type: application/json','Accept: application/json'],
    CURLOPT_RETURNTRANSFER=>true, CURLOPT_CONNECTTIMEOUT=>3,
    CURLOPT_TIMEOUT=>45, CURLOPT_PROXY=>''
]);
$r=curl_exec($ch);
$http=(int)curl_getinfo($ch,CURLINFO_HTTP_CODE);
$err=curl_error($ch);
curl_close($ch);
if ($r===false) {
    error_log('Flask local: '.$err);
    respuesta(503,'El servicio científico Python no está disponible. Revisa los logs de Render.');
}
$devuelto=json_decode($r,true);
if (!is_array($devuelto) || !isset($devuelto['status'])) respuesta(502,'Flask respondió con datos no válidos.');
http_response_code($http>=400 && $http<600 ? $http : 200);
echo json_encode($devuelto,JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
