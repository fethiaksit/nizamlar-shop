<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, array $data): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    respond(405, ['error' => 'method_not_allowed']);
}
$after = $_GET['after'] ?? null;
if ($after !== null && (!is_string($after) || strlen($after) > 2048 || $after === '')) {
    respond(400, ['error' => 'invalid_cursor']);
}

try {
    $private = dirname(__DIR__) . '/nizamlar-shop-private';
    $tokenFile = $private . '/config/shopify-storefront.token';
    if (!is_file($tokenFile) || (fileperms($tokenFile) & 0077) !== 0) {
        throw new RuntimeException('Token unavailable');
    }
    $token = trim((string) file_get_contents($tokenFile));
    if (!preg_match('/^[\x21-\x7e]{10,512}$/D', $token)) {
        throw new RuntimeException('Token invalid');
    }
    $query = <<<'GRAPHQL'
query Catalog($after: String) @inContext(country: TR, language: TR) {
  products(first: 12, after: $after) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id handle title description availableForSale
      featuredImage { url altText }
      priceRange { minVariantPrice { amount currencyCode } maxVariantPrice { amount currencyCode } }
      variants(first: 50) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id title availableForSale selectedOptions { name value }
          price { amount currencyCode }
          image { url altText }
        }
      }
    }
  }
}
GRAPHQL;
    $ch = curl_init('https://tc8pp6-1a.myshopify.com/api/2026-10/graphql.json');
    $headers = ['Content-Type: application/json', 'Shopify-Storefront-Private-Token: ' . $token];
    if (filter_var($_SERVER['REMOTE_ADDR'] ?? '', FILTER_VALIDATE_IP)) {
        $headers[] = 'Shopify-Storefront-Buyer-IP: ' . $_SERVER['REMOTE_ADDR'];
    }
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_POSTFIELDS => json_encode(['query' => $query, 'variables' => ['after' => $after]], JSON_THROW_ON_ERROR)
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if ($body === false || $status !== 200) {
        throw new RuntimeException('Upstream unavailable');
    }
    $data = json_decode($body, true, 512, JSON_THROW_ON_ERROR);
    if (!empty($data['errors']) || !isset($data['data']['products']['nodes'], $data['data']['products']['pageInfo'])) {
        throw new RuntimeException('Invalid upstream response');
    }
    respond(200, ['products' => $data['data']['products']['nodes'], 'pageInfo' => $data['data']['products']['pageInfo']]);
} catch (Throwable $e) {
    respond(503, ['error' => 'catalog_unavailable']);
}
