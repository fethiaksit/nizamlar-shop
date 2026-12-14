<?php
declare(strict_types=1);

// Deploy into the shop document root only; credentials remain in its sibling private directory.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    echo '{"status":"method_not_allowed"}';
    exit;
}

try {
    $config = require dirname(__DIR__) . '/nizamlar-shop-private/config/database.php';
    $pdo = new PDO(
        'mysql:host=' . $config['host'] . ';port=' . (int) $config['port']
        . ';dbname=' . $config['database'] . ';charset=utf8mb4',
        $config['username'],
        $config['password'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );
    if ((int) $pdo->query('SELECT 1')->fetchColumn() !== 1) {
        throw new RuntimeException('Database probe failed');
    }
    echo '{"status":"ok","database":"ok"}';
} catch (Throwable $e) {
    http_response_code(503);
    echo '{"status":"unavailable"}';
}
