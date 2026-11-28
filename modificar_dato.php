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



function fechaValida(string $fecha): bool {
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $fecha);
    return $d !== false && $d->format('Y-m-d') === $fecha;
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
$idNuevo = filter_var($_POST['id_nuevo'] ?? null, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
$organo = trim((string)($_POST['organo'] ?? ''));
$fechaInicio = trim((string)($_POST['fecha_inicio'] ?? ''));
$fechaFin = trim((string)($_POST['fecha_fin'] ?? ''));
$categoria = trim((string)($_POST['categoria'] ?? ''));
$estado = trim((string)($_POST['estado'] ?? ''));
if ($id === false || $idNuevo === false || $id === null || $idNuevo === null ||
    $organo === '' || strlen($organo)>640 || !fechaValida($fechaInicio) ||
    $categoria === '' || strlen($categoria)>480 || !in_array($estado, ['En curso','Finalizado'], true)) {
    responder(400, 'error', 'Datos de modificación no válidos.');
}
// La fecha final es obligatoria solo cuando se concluye el estudio.
if ($estado === 'Finalizado') {
    if (!fechaValida($fechaFin) || $fechaFin < $fechaInicio) {
        responder(400, 'error', 'Indica una fecha de finalización válida, igual o posterior al inicio.');
    }
} else {
    $fechaFin = null;
}
try {
    $pdo = conexion();
    $pdo->beginTransaction();
    $lock = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';
    $stmt = $pdo->prepare('SELECT `id estudio` FROM `estudio_org` WHERE `id estudio` = ?'.$lock);
    $stmt->execute([$id]);
    if (!$stmt->fetchColumn()) {
        $pdo->rollBack();
        responder(404, 'error', 'El estudio ya no existe.');
    }
    if ($idNuevo !== $id) {
        $ocupado = $pdo->prepare('SELECT 1 FROM `estudio_org` WHERE `id estudio` = ?');
        $ocupado->execute([$idNuevo]);
        if ($ocupado->fetchColumn()) {
            $pdo->rollBack();
            responder(409, 'error', 'El nuevo ID ya está ocupado.');
        }
    }
    $actualizar = $pdo->prepare('UPDATE `estudio_org` SET `id estudio` = ?, `órgano` = ?,
        `Fecha inicio` = ?, `Fecha fin` = ?, `Categoria` = ?, `Estado` = ? WHERE `id estudio` = ?');
    $actualizar->execute([$idNuevo,$organo,$fechaInicio,$fechaFin,$categoria,$estado,$id]);
    $pdo->commit();
    responder(200, 'success', 'Estudio modificado correctamente.');
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Error modificar_dato estudio_org: '.$e->getMessage());
    if ((string)$e->getCode() === '23000') {
        responder(409, 'error', 'El nuevo ID ya existe o está relacionado con otro registro.');
    }
    responder(500, 'error', 'No fue posible modificar el estudio.');
}
