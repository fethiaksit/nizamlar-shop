<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit(1);
}

try {
    $home = getenv('HOME');
    if (!$home) {
        throw new RuntimeException('HOME missing');
    }
    $config = require $home . '/nizamlar-shop-private/config/database.php';
    if ($config['database'] !== 'niz2d9arbaskcom_shop') {
        throw new RuntimeException('Unexpected database; migration refused');
    }
    $pdo = new PDO(
        'mysql:host=' . $config['host'] . ';port=' . (int) $config['port']
        . ';dbname=' . $config['database'] . ';charset=utf8mb4',
        $config['username'],
        $config['password'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );
    if ($pdo->query('SELECT DATABASE()')->fetchColumn() !== $config['database']) {
        throw new RuntimeException('Database mismatch');
    }
    if ((int) $pdo->query("SELECT GET_LOCK('nizamlar_shop_migrations', 10)")->fetchColumn() !== 1) {
        throw new RuntimeException('Migration lock unavailable');
    }
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS schema_migrations (
            version VARCHAR(191) NOT NULL PRIMARY KEY,
            checksum CHAR(64) NOT NULL,
            applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $files = glob(dirname(__DIR__) . '/migrations/*.sql');
        if ($files === false) {
            throw new RuntimeException('Cannot enumerate migrations');
        }
        sort($files, SORT_STRING);
        $lookup = $pdo->prepare('SELECT checksum FROM schema_migrations WHERE version = ?');
        $record = $pdo->prepare('INSERT INTO schema_migrations (version, checksum) VALUES (?, ?)');
        foreach ($files as $file) {
            $version = basename($file);
            $sql = file_get_contents($file);
            if ($sql === false || trim($sql) === '') {
                throw new RuntimeException('Invalid migration file');
            }
            $checksum = hash('sha256', $sql);
            $lookup->execute([$version]);
            $previous = $lookup->fetchColumn();
            $lookup->closeCursor();
            if ($previous !== false) {
                if (!hash_equals($previous, $checksum)) {
                    throw new RuntimeException('Applied migration changed: ' . $version);
                }
                echo "SKIP $version\n";
                continue;
            }
            // Each migration file must contain one restart-safe SQL statement.
            // MariaDB DDL implicitly commits; migrations are not atomic.
            $pdo->exec($sql);
            $record->execute([$version, $checksum]);
            echo "APPLIED $version\n";
        }
        echo "MIGRATIONS OK\n";
    } finally {
        $pdo->query("SELECT RELEASE_LOCK('nizamlar_shop_migrations')")->closeCursor();
    }
} catch (Throwable $e) {
    fwrite(STDERR, "MIGRATION FAILED: " . get_class($e) . "\n");
    exit(1);
}
