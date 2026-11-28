<?php
// Base de datos existente: organos_chip | Tabla: estudio_org
// Columnas exactas: `id estudio`, `órgano`, `Fecha inicio`, `Fecha fin`, `Categoria`, `Estado`.
require_once __DIR__.'/db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function responder(int $codigo, string $estado, string $mensaje, array $extra = []): void {
    http_response_code($codigo);
    echo json_encode(array_merge(['status' => $estado, 'message' => $mensaje], $extra),
        JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PRETTY_PRINT);
    exit;
}



// Proteccion adicional contra formularios enviados desde otros sitios.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    $requestHost = preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? ''));
    if (!$originHost || strcasecmp($originHost, $requestHost) !== 0) {
        responder(403, 'Origen no autorizado.');
    }
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(405, 'error', 'Método no permitido.');
}
$id = filter_var($_POST['id_estudio'] ?? null, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
if ($id === false || $id === null) {
    responder(400, 'error', 'ID del estudio no válido.');
}
try {
    $pdo = conexion();
    $stmt = $pdo->prepare('DELETE FROM `estudio_org` WHERE `id estudio` = ?');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) {
        responder(404, 'error', 'El estudio ya no existe.');
    }
    responder(200, 'success', 'Estudio eliminado correctamente.');
} catch (Throwable $e) {
    error_log('Error eliminar_dato estudio_org: '.$e->getMessage());
    if ((string)$e->getCode() === '23000') {
        responder(409, 'error', 'No es posible eliminar un estudio relacionado con otros registros.');
    }
    responder(500, 'error', 'No fue posible eliminar el estudio.');
}
