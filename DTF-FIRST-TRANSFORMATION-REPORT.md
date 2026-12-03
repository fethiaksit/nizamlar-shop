# Nizamlar Shop — DTF First Transformation Report

Başlangıç: 26 Kasım 2026 — Son doğrulama: 29 Kasım 2026 — Europe/Istanbul

## Teslimat durumu

DTF First geliştirme branch'i oluşturuldu; kod, testler ve ayrı aday ekran görüntüleri repo içindedir. Bu rapor canlı satış/RIP onayı değildir. Aşağıdaki operatör koşulları ve geliştirme sınırları giderilmeden üretime hazır kabul edilmemelidir.

## Önceki ve yeni durum

Önce: tişört odaklı ana sayfa, USD tabanlı DTF tarifesi, mevcut Gang Sheet/Shopify/üretim modülleri ve commit edilmemiş yerelleştirme/navbar çalışması.

Sonra:

- `/tr` ve `/us`: DTF First ana sayfa, doğrudan Studio/hazır dosya CTA'ları, dört satış seçeneği, yayınlanmış transfer ürünleri alanı, sipariş adımları, bölgesel fiyat tablosu, toptan satış, kalite/uygulama rehberi ve SSS.
- `/textiles`: önceki ana sayfa, slider, interaktif askılık, 3D tişört deneyimi ve tekstil kataloğu korunur.
- Ortak masaüstü/mobil navigasyon DTF önceliklidir. Arama, dil, hesap, sepet ve kurumsal bağlantı korunur. Mevcut site-management navigation_items başlıkları rota bazında uygulanır.
- `/dtf`: DTF satış giriş sayfası; `/dtf/ready-transfers`: mevcut ready_to_press/dtf_bundle kayıtlarından katalog. Gerçek Medusa ürününe bağlanmamış kayıtlar için satış/ürün fotoğrafı uydurulmaz.
- `/dtf/upload`: editör açmadan film dosyası yükleme, kaynak piksel/DPI, oran kontrolü, adet, sunucu teklifi ve imzalı dosya/sepet ilişkilendirmesi.
- `/dtf/upload?mode=custom`: rulo genişliğinden bağımsız özel baskı ölçüsü.
- Studio lazy-load edilir; TR metrik başlangıç, mobil alt paneller, mevcut undo/redo/pan/zoom/hizalama/çoğaltma kontrolleri korunur. Auto-Nest 90 derece yerleşimi değerlendirir, daha kısa sonucu seçer ve geniş görselleri sessizce küçültmez.
- Gang Sheet kaynak dosyaları özel kasada ayrı saklanır. Yerleşimde bildirilen kaynak piksel ölçüleri dosya başlıklarıyla doğrulanır. Üretim PNG çözünürlüğü de DPI kontrolüne dahildir. İmzalı kaynak indirme bağlantıları üretim panelinden alınır.
- TRY/US tarifeleri bağımsızdır. TRY metraj kademeleri toplam sipariş metrajından hesaplanır; USD fiyatına yalnızca TL simgesi eklenmez. Sabit ürün fiyatları için TRY karşılığı presets_json.regional_prices.TRY içinde ayrıca tanımlanır; eksikse işlem reddedilir.
- Bayi başvuruları müşteri tarafından değiştirilebilen metadata yerine ayrı modül kaydında tutulur. Yönetici onayı ve özel audience=dealer tarife ataması gerekir. Konuk/bekleyen/reddedilmiş müşterilere bayi tarifesi verilmez.
- Teklif/kayıt çağrıları HttpOnly müşteri oturumunu server action üzerinden taşır. Sepet para birimi backend'de gerçek sepetten belirlenir. Ödeme oturumu ve sepet tamamlama öncesinde imza/fiyat/adet yeniden doğrulanır.
- Medusa order.placed/payment.captured olayları için tahsilat kapısı ve tekrar üretimi önleyen üretim referansı eklendi. Mevcut Shopify HMAC, webhook, Draft Order, idempotency ve ERP akışları korunur.
- Hesap geçmişindeki özel DTF/Gang Sheet dosyaları güncel tarifeyle yeniden fiyatlandırılarak tekrar sepete eklenebilir. Eski sipariş/dosya kaydı değiştirilmez; sipariş sahipliği doğrulanır.

## Değiştirilen dosyalar

Tam yol listesi: [phase-07-files.txt](docs/dtf/phase-07-files.txt). Frontend DTF/home/layout/account, backend dtf_commerce/workflows/API/admin/subscriber, testler, yeni migration ve rapor/plan değiştirildi.

## Kullanıcı değişikliklerinin korunması

29 Kasım devamında eklenmiş navigasyon, kategori, anchor scroll ve yerelleştirme düzenlemeleri korundu ve aynı doğrulama paketine alındı. Mevcut `sync-navigation-and-categories.ts` script'i otomatik çalıştırılmadı; çalışma ağacında korundu.

Başlangıç: feat/dtf-transfer-shopify-integration, f905997ac3e3ca5c7b096081aa2c96d561831d77; uzak branch aynı commit'teydi.

60 değiştirilmiş dosya ile mevcut navbar/i18n testleri korundu ve ilk geliştirme commit'ine dahil edildi. İlk durum ve binary patch yerel, ignore edilen artifacts/phase-07 altında yedeklendi. scripts/quarantine-appledouble.cjs içindeki ENOENT yarış durumu düzeltmesi korundu; dört eşzamanlı karantina işlemi ve 50 kaynak dosyayla regresyon testi eklendi.

Force push, hard reset, veritabanı sıfırlama, main merge veya deployment yapılmadı. Mevcut Directus servislerine dokunulmadı ve yeni CMS kurulmadı.

## Değiştirilen dosyalar

Tam dosya listesi: [phase-07-files.txt](docs/dtf/phase-07-files.txt). Ana değişiklik alanları storefront DTF/home/layout/account, backend dtf_commerce/workflows/API/admin/subscriber, testler, eklemeli migration ve rapor/plan dosyalarıdır.

## Admin ve içerik yönetimi

- `/app/dtf-config`: gerçek pricingRules API cevabı okunur; mevcut fiyat kademeleri sabit değerlerle ezilmez. Bölge, min tutar, fiziksel sınırlar, DPI, miktar/metraj tarifeleri ve RIP doğrulaması düzenlenir. Yapılandırma editörü JSON tabanlıdır.
- Aynı sayfada ürün spec'leri ve bayi başvuruları yönetilir. Özel bayi tarifesinde audience=dealer kullanılır.
- Gerçek ürün görselleri/kategorileri mevcut Medusa Products ekranında yönetilir. DTF spec ile Medusa ürününün handle/medusa_product_id ve metadata.dtf_product_type ilişkilendirmesi operatör tarafından yapılır.
- DTF ana sayfası, mevcut Hero yönetiminde CTA yolu `/dtf...` veya `/gang-sheet-builder...` olan aktif/yayınlanmış görseli kullanabilir. Böyle bir kayıt yoksa açıkça illüstrasyon olarak etiketlenen film çizimi gösterilir. Sahte fabrika fotoğrafı kullanılmadı.

## Migration ve yerel servisler

Yeni eklemeli migration: `apps/backend/src/modules/dtf_commerce/migrations/Migration20261126084104.ts`.

Yalnızca dtf_dealer_application tablosu ve indeksleri eklenir; mevcut beş DTF tablosu ve kayıtları korunur. Önce izole PostgreSQL 55434 üzerinde doğrulandı; ardından yerel geliştirme veritabanına `--skip-scripts --skip-links --skip-search` ile uygulandı. Seed/data migration çalıştırılmadı.

Node 26 ile ilk migration üretimi model keşfinde boş şema çıkardı. Mevcut tabloları silen bu yeni taslak uygulanmadan kaldırıldı; kurulu Node 22 ile doğru eklemeli migration üretildi. Operasyon için Node 22 komutları kullanıldı.

Mevcut PostgreSQL 5434 / Redis 6380 / storefront 8000 / backend 9000 portları değişmedi. İzole test konteyneri nizamlar-dtf-phase07-test, yalnızca 127.0.0.1:55434 üzerinden erişilir.

Son yerel backend Node 26 üzerinde `NODE_OPTIONS=--no-experimental-strip-types npm run dev --workspace apps/backend` ile çalıştırıldı. Storefront temiz ve ayrı `.next-phase07-release` üretim dizininden başlatıldı. Eski çalışan derleme diziniyle yeni build çıktısı karıştırılmadı; son testler aynı portlardaki yeni süreçlere karşı çalıştırıldı.

## Doğrulama

Son sonuçlar artifacts/phase-07 içindeki yerel loglarda tutulur; üretim sırrı veya .env dosyası teslimata eklenmez.

| Kontrol | Son gözlem |
| --- | --- |
| Backend TypeScript | 0 hata |
| Storefront TypeScript | 0 hata |
| Backend lint | 0 hata; 7 uyarı |
| Storefront lint | 0 hata; img/hook vb. mevcut ve yeni uyarılar ayrıca loglanır |
| Backend unit | 13 suite, 43 test geçti |
| Modül entegrasyonu | 12 suite, 38 test geçti; izole DB |
| HTTP entegrasyonu | 11 test geçti; izole DB; bayi yetkisi ve para birimi kontrolü dahil |
| Backend üretim derlemesi | Backend ve Admin build geçti |
| Storefront üretim derlemesi | İzole .next-phase07-release üretim build geçti |
| DTF First Playwright | 57 test geçti; 24 kasıtlı matris tekrarı atlandı. Özel ölçü ve gerçek 3D etkileşim dahil |
| Özgün görsel referansları | 57/57 SHA-256 değişmedi |
| Eşzamanlı AppleDouble karantinası | Unit paketinde geçti; gerçek kaynak dosyaları korunur |

Mevcut HTTP sözleşmelerindeki USD DTF siparişinin TRY sepete eklenmesi düzeltilmiştir: para birimi uyuşmazlığı artık reddedilir; geçerli USD sipariş testi USD bölgesinde çalışır. Güvenlik kontrolleri gevşetilmedi.

Özgün görsel karşılaştırma paketi ana sayfanın eski tasarımını beklediğinden DTF First onayı yerine kullanılmadı. Orijinal PNG'ler ve manifest değişmedi. Yeni görseller ayrı aday dizinindedir ve özgün referansların üzerine terfi edilmedi.

## Ekran görüntüleri

Ayrı aday seti: apps/storefront/e2e/visual/dtf-first-candidates.

- [TR masaüstü 1440](apps/storefront/e2e/visual/dtf-first-candidates/tr-home-1440.png)
- [TR mobil 390](apps/storefront/e2e/visual/dtf-first-candidates/tr-home-390.png)
- [US masaüstü 1920](apps/storefront/e2e/visual/dtf-first-candidates/us-home-1920.png)
- [Studio masaüstü](apps/storefront/e2e/visual/dtf-first-candidates/studio-desktop.png)
- [Studio mobil](apps/storefront/e2e/visual/dtf-first-candidates/studio-mobile.png)
- Her iki ülke için 390, 768, 1024, 1440, 1920 genişlikleri ayrıca yakalanır.
- Tekstil 3D etkileşim görüntüleri aynı aday setinde tutulur.
- Toplam 16 ayrı aday görüntü teslim edildi; özgün referanslara dokunulmadı.

## Bilinen sınırlar ve canlı satış öncesi işler

1. Gerçek TRY satış tutarları verilmediği için uydurma bir Türkiye tarifesi oluşturulmadı. Yönetici onaylı bağımsız tarife, metraj kademeleri, fiziksel genişlik ve satışa açık doğru DTF varyantları tanımlanmadan Türkiye siparişi etkinleşmez.
2. Gerçek lisanslı transfer fotoğrafları/tasarımları ve ürün-kategori bağlantıları mağaza yöneticisi tarafından girilmelidir. Kavramsal seed spec'leri gerçek/lisanslı tasarım fotoğrafı gibi sunulmaz.
3. PDF açıkça desteklenmez; güvenli rasterizasyon/sayfa seçimi eklenmedi. Desteklenen dosyalar PNG/WebP/JPG ve güvenli SVG'dir.
4. Büyük Gang Sheet siparişlerinde tarayıcı sınırı aşılırsa sunucuda parçalı üretim kullanılır: en fazla 2048 piksel yüksekliğinde şeffaf PNG'ler ve fiziksel/piksel ofsetlerini içeren manifest, imzalı indirilebilen production-segments.tar.gz içinde üretilir. sharp/tar npm ile doğrudan backend bağımlılığı olarak eklendi. Tek kaynak/dönüşüm/parça için 60 milyon piksel, hazır-dosya tarayıcı önizlemesi için 40 milyon piksel sınırı vardır; çözünürlük sessizce düşürülmez. Parçaların fiziksel RIP sıralaması operatörce doğrulanmalıdır.
5. Köşe boyutlandırma döndürülmüş görselin ankrajını ve oran kilidini korur. Proof görünümü cetvel/seçim/hizalama/kumaş arka planını gizler; artwork yerleşimini değiştirmez. Ekrana sığdır kontrolü en uzun filmi masaüstü, mobil ve tablette tam görüntüler. Bu ekran önizlemesi fiziksel RIP onayının yerine geçmez.
6. Admin tarife/ürün editörleri işlevsel JSON editörleridir; tüm alanlar için ayrı form bileşeni hazırlanmadı. Toptan toplu görsel yükleme mevcut Studio çoklu yükleme akışını kullanır; bağımsız çoklu hazır-rulo sipariş kuyruğu yoktur.
7. Yeni Medusa tahsilat subscriber'ı unit kapısıyla ve type/build kontrolleriyle doğrulandı; gerçek ödeme sağlayıcısı üzerinden tamamlanmış Medusa DTF siparişi için staging kabul testi gerekir. Shopify paid/unpaid/idempotency mevcut test adaptörüyle entegrasyon testlerinde doğrulandı; canlı kimlik bilgileri olmadan satış açılmadı.
8. Bağımsız kod incelemesindeki üç P1 bölgesel fiyat/kimlik sorunu düzeltildi. Nihai merge öncesi özellikle para birimi, kaynak dosya ve ödeme akışlarının PR üzerinden operatörce incelenmesi gerekir.
9. RIP genişliği, mürekkep/film uyumu, pres değerleri, gerçek gönderim/tax ayarları ve ERP canlı aktarımı fiziksel/operasyonel onay gerektirir. Bu rapor bu doğrulamaları yapılmış saymaz.

## GitHub

Parçalı çıktı testleri gerçek PNG/SVG alpha değerlerini, 2048 piksel sınırında kesintisiz yerleşimi, döndürmeyi, kaynak DPI ve arşiv manifestini doğrular. HTTP testi 22 × 60 inç fiziksel siparişi üç parçaya üretir. Bu fixture'ın 72 DPI ayarı yalnızca izole test içindir; gerçek üretimin 300 DPI veya RIP onayı olarak sunulmaz.

- [Branch](https://github.com/fethiaksit/nizamlar-shop/tree/feat/dtf-first-storefront)
- Base: feat/dtf-transfer-shopify-integration (f905997)
- f9b94e1: DTF First ana sayfa; mevcut kullanıcı navbar/i18n çalışmasının korunması.
- f8dd752: Hazır dosya, bölgesel tarifeler, bayi onayı ve eklemeli migration.
- 3383a5b: İmzalı checkout, özgün kaynaklar, Medusa ödeme/üretim ve tekrar sipariş.
- 25b498e: Mobil Studio panelleri, yönetilen menü başlıkları ve ayrı görsel adaylar.
- c59cbc8: Sunucuda parçalı render, proof/boyutlandırma araçları, yönetilen navigasyon ve kontrollü Server Action hata sonuçları.
- 7e433c6: Çalışma ağacındaki mevcut navigasyon/kategori senkronizasyon script'inin korunması.
- 0fd78e8: Tam film için ekrana sığdır kontrolü ve masaüstü/mobil/tablet regresyonu.
- [PR #2](https://github.com/fethiaksit/nizamlar-shop/pull/2): feat/dtf-first-storefront -> feat/dtf-transfer-shopify-integration. Main merge/deploy yapılmadı.
