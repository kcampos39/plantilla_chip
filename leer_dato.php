<?php
// Consulta la tabla de estudios y conserva nombres JSON cómodos para JavaScript.
require_once __DIR__.'/db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['status'=>'error','message'=>'Método no permitido'], JSON_UNESCAPED_UNICODE);
    exit;
}
try {
    $pdo = conexion();
    $stmt = $pdo->query("SELECT `id estudio` AS id_estudio, `órgano` AS organo,
        `Fecha inicio` AS fecha_inicio,
        `Fecha fin` AS fecha_fin,
        `Categoria` AS categoria, `Estado` AS estado
        FROM `estudio_org` ORDER BY `id estudio` ASC");
    $datos = $stmt->fetchAll();
    echo json_encode(['status'=>'success','total'=>count($datos),'data'=>$datos],
        JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PRETTY_PRINT);
} catch (Throwable $e) {
    error_log('Error leer_dato estudio_org: '.$e->getMessage());
    http_response_code(500);
    echo json_encode(['status'=>'error','message'=>'No fue posible consultar los estudios. Revisa la configuracion de la base de datos.'],
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
}
