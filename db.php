<?php
// Conexion de datos: demo SQLite temporal o MySQL remoto. No contiene contrasenas.
declare(strict_types=1);
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === realpath(__FILE__)) {
    http_response_code(404); exit;
}
function conexion(): PDO {
    $driver = strtolower(trim((string)(getenv('DB_DRIVER') ?: 'sqlite')));
    if ($driver === 'mysql') {
        $host = trim((string)(getenv('DB_HOST') ?: ''));
        $user = trim((string)(getenv('DB_USER') ?: ''));
        $password = (string)(getenv('DB_PASSWORD') ?: '');
        $database = trim((string)(getenv('DB_NAME') ?: 'organos_chip'));
        $port = (int)(getenv('DB_PORT') ?: 3306);
        if (!$host || !$user || !$database || $port < 1 || $port > 65535) {
            throw new RuntimeException('Faltan las variables DB_HOST, DB_USER o DB_NAME.');
        }
        // Render no aloja automaticamente el MySQL de XAMPP.
        $dsn = "mysql:host=$host;port=$port;dbname=$database;charset=utf8mb4";
        return new PDO($dsn, $user, $password, [
            PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES=>false,
        ]);
    }
    if ($driver !== 'sqlite') {
        throw new RuntimeException('DB_DRIVER debe ser sqlite o mysql.');
    }
    // Demostracion: en Render Free /tmp se borra tras reinicios, inactividad o deploys.
    $path = (string)(getenv('DB_SQLITE_PATH') ?: '/tmp/organos_chip.sqlite');
    if ($path === '' || !str_starts_with($path, '/tmp/')) {
        throw new RuntimeException('DB_SQLITE_PATH debe estar bajo /tmp/.');
    }
    $pdo = new PDO('sqlite:'.$path, null, null, [
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout=5000');
    $pdo->exec('CREATE TABLE IF NOT EXISTS `estudio_org` (
        `id estudio` INTEGER PRIMARY KEY AUTOINCREMENT,
        `órgano` TEXT NOT NULL,
        `Fecha inicio` TEXT NOT NULL,
        `Fecha fin` TEXT,
        `Categoria` TEXT NOT NULL,
        `Estado` TEXT NOT NULL
    )');
    return $pdo;
}
