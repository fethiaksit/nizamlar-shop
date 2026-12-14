<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
header('Referrer-Policy: no-referrer');
ini_set('session.use_strict_mode','1');
session_name('nizamlar_admin');
session_set_cookie_params(['path'=>'/admin.php','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
session_start();
function e(string $s): string { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
$private=dirname(__DIR__).'/nizamlar-shop-private';
$file=$private.'/config/admin.password.hash';
$userFile=$private.'/config/admin.username';
$username=is_file($userFile) && (fileperms($userFile)&0077)===0 ? trim((string)file_get_contents($userFile)) : '';
$hash=is_file($file) && (fileperms($file)&0077)===0 ? trim((string)file_get_contents($file)) : '';
if ($username==='' || $hash==='' || password_get_info($hash)['algo']===null) { http_response_code(503); exit('Yönetim erişimi henüz yapılandırılmadı.'); }
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$error='';
if ($_SERVER['REQUEST_METHOD']==='POST') {
 if (!is_string($_POST['csrf']??null)||!hash_equals($_SESSION['csrf'],$_POST['csrf'])) {http_response_code(403);exit('Geçersiz istek.');}
 if (($_POST['action']??'')==='logout') {$_SESSION=[];session_destroy();setcookie(session_name(),'', ['expires'=>time()-3600,'path'=>'/admin.php','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);header('Location: /admin.php',true,303);exit;}
 if (($_POST['action']??'')==='login') {
  // Account-wide lock prevents bypass via fresh sessions.
  $lock=fopen($private.'/config/admin-login.rate','c+');
  if (!$lock || !flock($lock,LOCK_EX)) {http_response_code(503);exit('Giriş geçici olarak kullanılamıyor.');}
  chmod($private.'/config/admin-login.rate',0600);
  $state=json_decode(stream_get_contents($lock),true);
  $now=time(); $state=is_array($state)&&($state['until']??0)>$now?$state:['until'=>$now+300,'count'=>0];
  $pw=$_POST['password']??'';
  if ($state['count']<5 && is_string($pw)&&strlen($pw)<=1024&&password_verify($pw,$hash) && is_string($_POST['username']??null) && hash_equals($username,trim($_POST['username']))) {
   $state=['until'=>$now+300,'count'=>0];session_regenerate_id(true);$_SESSION['auth']=$now;$_SESSION['credential_version']=hash('sha256',$username.'|'.$hash);$_SESSION['csrf']=bin2hex(random_bytes(32));
  } else { $state['count']++;$error='Giriş başarısız veya geçici olarak sınırlandı.'; }
  rewind($lock);ftruncate($lock,0);fwrite($lock,json_encode($state));fflush($lock);flock($lock,LOCK_UN);fclose($lock);
  if (isset($_SESSION['auth'])) {header('Location: /admin.php',true,303);exit;}
 }
}
$auth=isset($_SESSION['auth']) && time()-$_SESSION['auth']<1800 && hash_equals(hash('sha256',$username.'|'.$hash),$_SESSION['credential_version']??'');
if (!$auth) unset($_SESSION['auth']);
$counts=[];$db=false;
if ($auth) {
 $_SESSION['auth']=time();
 try {
 $c=require $private.'/config/database.php';
 $pdo=new PDO('mysql:host='.$c['host'].';port='.(int)$c['port'].';dbname='.$c['database'].';charset=utf8mb4',$c['username'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
 $db=true;
 foreach (['design_assets'=>'Tasarım dosyaları','dtf_quotes'=>'DTF teklifler','production_jobs'=>'Üretim işleri','dtf_pricing_rules'=>'Fiyat kuralları'] as $table=>$label) {
 try {$counts[$label]=(string)$pdo->query('SELECT COUNT(*) FROM `'.$table.'`')->fetchColumn();}catch(Throwable $e){$counts[$label]='Henüz hazır değil';}
 }
 }catch(Throwable $e){}
}
?><!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nizamlar Yönetim</title><style>
*{box-sizing:border-box}body{margin:0;background:#f4f1eb;color:#222;font:16px system-ui}header{background:#23211f;color:#f4e3c6;padding:24px;display:flex;justify-content:space-between;align-items:center}main{max-width:1100px;margin:40px auto;padding:20px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px}article,section{background:white;border:1px solid #ded8cd;border-radius:12px;padding:24px;margin-bottom:16px}strong{display:block;font-size:26px;margin-top:12px}button{background:#42382b;color:white;border:0;border-radius:8px;padding:12px 18px;cursor:pointer}input{display:block;width:100%;padding:12px;margin:12px 0;border:1px solid #aaa;border-radius:8px}a{color:#70542f}.login{max-width:420px;margin:auto}.muted{color:#625c54}
</style><header><b>NİZAMLAR / YÖNETİM</b><?php if($auth):?><form method="post"><input type="hidden" name="csrf" value="<?=e($_SESSION['csrf'])?>"><button name="action" value="logout">Çıkış</button></form><?php endif;?></header><main>
<?php if(!$auth):?><section class="login"><h1>Yönetici girişi</h1><p><?=e($error)?></p><form method="post"><input type="hidden" name="csrf" value="<?=e($_SESSION['csrf'])?>"><label>E-posta / kullanıcı adı<input name="username" required autocomplete="username"></label><label>Yönetici parolası<input name="password" type="password" required autocomplete="current-password"></label><button name="action" value="login">Giriş yap</button></form></section>
<?php else:?><h1>Genel bakış</h1><p class="muted">Veritabanı: <?=$db?'Bağlı':'Bağlantı doğrulanamadı'?> · Salt okunur başlangıç paneli</p><div class="grid"><?php foreach($counts as $label=>$count):?><article><?=e($label)?><strong><?=e($count)?></strong></article><?php endforeach;?></div><section><h2>Mağaza yönetimi</h2><p>Shopify ürünleri ve siparişleri Shopify yönetiminden düzenlenir.</p><a href="https://admin.shopify.com/">Shopify yönetimi</a> · <a href="/preview/">Mağaza önizlemesi</a></section><section><h2>Aktarım bekleyen modüller</h2><p>Ana sayfa, askılık ve slider düzenleme; 3D modeller, tasarımlar, DTF fiyatları ve üretim yönetimi. Düzenleme işlemleri henüz etkin değildir.</p></section><?php endif;?></main></html>
