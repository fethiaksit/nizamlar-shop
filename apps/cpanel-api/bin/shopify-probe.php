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
    $path = $home . '/nizamlar-shop-private/config/shopify-storefront.token';
    if (!is_file($path) || !is_readable($path) || (fileperms($path) & 0077) !== 0) {
        throw new RuntimeException('Private token file missing or permissions unsafe');
    }
    $token = trim((string) file_get_contents($path));
    if (!preg_match('/^[\x21-\x7e]{10,512}$/D', $token)) {
        throw new RuntimeException('Invalid token format');
    }
    $query = <<<'GRAPHQL'
query CatalogProbe @inContext(country: TR, language: TR) {
  shop { name }
  products(first: 5) {
    nodes {
      id
      title
      availableForSale
      variants(first: 5) {
        nodes { id title availableForSale price { amount currencyCode } }
      }
    }
  }
}
GRAPHQL;
    $ch = curl_init('https://tc8pp6-1a.myshopify.com/api/2026-10/graphql.json');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Shopify-Storefront-Private-Token: ' . $token
        ],
        CURLOPT_POSTFIELDS => json_encode(['query' => $query], JSON_THROW_ON_ERROR)
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $errno = curl_errno($ch);
    curl_close($ch);
    unset($token);
    echo "SHOPIFY HTTP: $status\n";
    if ($body === false) {
        echo "CURL ERROR CODE: $errno\n";
        exit(1);
    }
    if ($status !== 200) {
        echo "SHOPIFY REQUEST FAILED\n";
        exit(1);
    }
    $result = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
    if (!empty($result['errors']) || !isset($result['data']['products']['nodes'], $result['data']['shop']['name'])) {
        echo "GRAPHQL ERROR OR INCOMPLETE RESPONSE\n";
        foreach ($result['errors'] ?? [] as $error) {
            $code = $error['extensions']['code'] ?? 'UNKNOWN';
            echo "ERROR CODE: " . preg_replace('/[^A-Za-z0-9_]/', '', (string) $code) . "\n";
        }
        exit(1);
    }
    $products = $result['data']['products']['nodes'];
    echo "SHOPIFY CONNECTION: OK\n";
    echo "PRODUCT SAMPLE COUNT: " . count($products) . "\n";
    foreach ($products as $product) {
        echo json_encode($product, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR) . "\n";
    }
} catch (Throwable $e) {
    echo "SHOPIFY PROBE FAILED: " . get_class($e) . "\n";
    exit(1);
}
