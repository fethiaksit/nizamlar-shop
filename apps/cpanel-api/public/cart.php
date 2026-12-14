<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function reply(int $code, array $body): never {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, ['error'=>'method_not_allowed']);
}
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://shop.nizamlarbaski.com') {
    reply(403, ['error'=>'origin_not_allowed']);
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    reply(415, ['error'=>'json_required']);
}
$raw = file_get_contents('php://input', false, null, 0, 8193);
if ($raw === false || strlen($raw) > 8192) reply(413, ['error'=>'payload_too_large']);
$input = json_decode($raw, true);
if (!is_array($input)) reply(400, ['error'=>'invalid_json']);
$action = $input['action'] ?? '';
if (!in_array($action, ['get','add','update','remove'], true)) reply(400, ['error'=>'invalid_action']);
$quantity = $input['quantity'] ?? 1;
if (in_array($action,['add','update'],true) && (!is_int($quantity) || $quantity < 1 || $quantity > 100)) reply(400, ['error'=>'invalid_quantity']);
$variant = $input['variantId'] ?? '';
if ($action === 'add' && (!is_string($variant) || !preg_match('~^gid://shopify/ProductVariant/[0-9]+$~D',$variant))) reply(400,['error'=>'invalid_variant']);
$line = $input['lineId'] ?? '';
if (in_array($action,['update','remove'],true) && (!is_string($line) || strlen($line)>512 || !str_starts_with($line,'gid://shopify/CartLine/'))) reply(400,['error'=>'invalid_line']);

try {
    ini_set('session.use_strict_mode','1');
    session_name('nizamlar_shop_cart');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
    if (!session_start()) throw new RuntimeException('Session unavailable');
    $path = dirname(__DIR__) . '/nizamlar-shop-private/config/shopify-storefront.token';
    if (!is_file($path) || (fileperms($path)&0077)!==0) throw new RuntimeException('Token unavailable');
    $token = trim((string)file_get_contents($path));
    if (!preg_match('/^[\x21-\x7e]{10,512}$/D',$token)) throw new RuntimeException('Invalid token');
    $fragment = 'fragment CartFields on Cart { id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } } lines(first: 100) { pageInfo { hasNextPage } nodes { id quantity merchandise { ... on ProductVariant { id title product { title } price { amount currencyCode } } } cost { totalAmount { amount currencyCode } } } } }';
    $request = static function(string $query,array $variables) use ($token,$fragment): array {
        $headers=['Content-Type: application/json','Shopify-Storefront-Private-Token: '.$token];
        if (filter_var($_SERVER['REMOTE_ADDR'] ?? '',FILTER_VALIDATE_IP)) $headers[]='Shopify-Storefront-Buyer-IP: '.$_SERVER['REMOTE_ADDR'];
        $ch=curl_init('https://tc8pp6-1a.myshopify.com/api/2026-10/graphql.json');
        curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>15,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_HTTPHEADER=>$headers,CURLOPT_POSTFIELDS=>json_encode(['query'=>$query.' '.$fragment,'variables'=>$variables],JSON_THROW_ON_ERROR)]);
        $raw=curl_exec($ch);
        $status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        if ($raw===false || $status!==200) throw new RuntimeException('Upstream failed');
        $body=json_decode($raw,true,512,JSON_THROW_ON_ERROR);
        if (!empty($body['errors']) || !isset($body['data'])) throw new RuntimeException('GraphQL failed');
        return $body['data'];
    };
    $cartId=$_SESSION['cart_id'] ?? null;
    if ($action==='get') {
        if (!$cartId) reply(200,['cart'=>null]);
        $cart=$request('query Q($id: ID!) @inContext(country: TR, language: TR) { cart(id:$id) { ...CartFields } }',['id'=>$cartId])['cart'] ?? null;
        if (!$cart) unset($_SESSION['cart_id']);
    } else {
        if (!$cartId && $action!=='add') reply(409,['error'=>'cart_missing']);
        if (!$cartId) {
            $key='cartCreate';
            $data=$request('mutation M($input: CartInput!) @inContext(country: TR, language: TR) { cartCreate(input:$input) { cart { ...CartFields } userErrors { code message } } }',['input'=>['buyerIdentity'=>['countryCode'=>'TR'],'lines'=>[['merchandiseId'=>$variant,'quantity'=>$quantity]]]]);
        } elseif ($action==='add') {
            $key='cartLinesAdd';
            $data=$request('mutation M($id: ID!, $lines: [CartLineInput!]!) @inContext(country: TR, language: TR) { cartLinesAdd(cartId:$id,lines:$lines) { cart { ...CartFields } userErrors { code message } } }',['id'=>$cartId,'lines'=>[['merchandiseId'=>$variant,'quantity'=>$quantity]]]);
        } elseif ($action==='update') {
            $key='cartLinesUpdate';
            $data=$request('mutation M($id: ID!, $lines: [CartLineUpdateInput!]!) @inContext(country: TR, language: TR) { cartLinesUpdate(cartId:$id,lines:$lines) { cart { ...CartFields } userErrors { code message } } }',['id'=>$cartId,'lines'=>[['id'=>$line,'quantity'=>$quantity]]]);
        } else {
            $key='cartLinesRemove';
            $data=$request('mutation M($id: ID!, $lines: [ID!]!) @inContext(country: TR, language: TR) { cartLinesRemove(cartId:$id,lineIds:$lines) { cart { ...CartFields } userErrors { code message } } }',['id'=>$cartId,'lines'=>[$line]]);
        }
        $result=$data[$key] ?? [];
        if (!empty($result['userErrors'])) reply(422,['error'=>'cart_rejected']);
        $cart=$result['cart'] ?? null;
        if (!$cart || !isset($cart['id'])) throw new RuntimeException('Cart unavailable');
        $_SESSION['cart_id']=$cart['id'];
    }
    if ($cart) unset($cart['id']);
    reply(200,['cart'=>$cart]);
} catch (Throwable $e) {
    reply(503,['error'=>'cart_unavailable']);
}
