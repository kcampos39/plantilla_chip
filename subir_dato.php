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
    responder(405, 'error', 'Debes enviar el formulario mediante POST.');
}
$organo = trim((string)($_POST['organo'] ?? ''));
$fechaInicio = trim((string)($_POST['fecha_inicio'] ?? ''));
$fechaFin = trim((string)($_POST['fecha_fin'] ?? ''));
$categoria = trim((string)($_POST['categoria'] ?? ''));
$estado = trim((string)($_POST['estado'] ?? ''));
if ($organo === '' || strlen($organo) > 640 || !fechaValida($fechaInicio) ||
    $categoria === '' || strlen($categoria) > 480 || !in_array($estado, ['En curso', 'Finalizado'], true)) {
    responder(400, 'error', 'Revisa el órgano, la fecha, la categoría y el estado.');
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
    // El ID no se envía: MySQL lo asigna automáticamente.
    $stmt = $pdo->prepare('INSERT INTO `estudio_org` (`órgano`, `Fecha inicio`, `Fecha fin`, `Categoria`, `Estado`) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$organo, $fechaInicio, $fechaFin, $categoria, $estado]);
    responder(201, 'success', 'Estudio registrado correctamente.', ['id_estudio'=>(int)$pdo->lastInsertId()]);
} catch (Throwable $e) {
    error_log('Error subir_dato estudio_org: '.$e->getMessage());
    responder(500, 'error', 'No fue posible guardar el estudio. Revisa la conexión con la base de datos.');
}
