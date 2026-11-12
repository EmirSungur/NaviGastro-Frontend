# NaviGastro

NaviGastro, kafe ve restoranlar için geliştirilmiş; hızlı, şık ve kolay yönetilen
profesyonel bir QR menü platformudur. Sipariş sistemine dönüşmeye çalışan karmaşık
bir restoran yazılımı değildir. Düşük kaliteli hazır QR menülerden daha şık, büyük
restoran otomasyonlarından ise daha sade ve kullanıcı dostudur.

Her restoran için şablon gibi görünmeyen, markaya özel bir dijital menü oluşturmanızı
sağlar. Kişiselleştirilebilir tema ve tasarım seçenekleri sayesinde restoranınızın
renklerini, görsel dilini ve marka kimliğini menünüze yansıtabilirsiniz. Böylece
müşterilerinize yalnızca ürün ve fiyatların sıralandığı basit bir sayfa değil, uygulama
benzeri hissettiren modern bir menü deneyimi sunarsınız.

NaviGastro'nun mobil uyumlu yönetim paneli, bilgisayarınızdan olduğu gibi telefonunuzdan
da rahatça kullanılabilir. Ürünleri ve kategorileri kolayca düzenleyebilir, görselleri
panel içinde kırpabilir, içerikleri sürükle-bırak ile sıralayabilir ve menünüzü
saniyeler içinde güncelleyebilirsiniz.

Türkçe, İngilizce, Almanca ve Rusça ürün, içerik ve alerjen bilgilerini tek panelden
yönetin. Turist müşterileriniz herhangi bir uygulama indirmeden menünüzü kendi dilinde
görüntüleyebilir. Çoklu işletme yapısı sayesinde tek bir restoranı veya birden fazla
şubeyi aynı sistem üzerinden yönetebilirsiniz.

Yazım hatalarına toleranslı akıllı arama, müşterilerin aradıkları ürüne daha kolay
ulaşmasını sağlar. Restoranınızın telefon, adres, konum, sosyal medya ve değerlendirme
bağlantıları menü içinde bir araya gelir. Böylece dijital menünüz yalnızca ürünlerinizi
gösteren bir araç değil, müşterilerinizle kurduğunuz tüm dijital temas noktalarını
birleştiren merkezi bir deneyime dönüşür.

NaviGastro ayrıca eski QR kodlarını geçersiz kılabilen QR değiştirme sistemi sunar.
Gerektiğinde yeni bir QR bağlantısı oluşturabilir, daha önce kullanılan bağlantıları
devre dışı bırakabilir ve menü erişimini kontrol altında tutabilirsiniz.

---

## Bu repo: frontend

Next.js (App Router) ile yazılmış arayüzdür (müşteri menüsü, restoran paneli, süper admin paneli). API'yi sağlayan backend ayrı repodadır:
[`NaviGastro-Backend`](https://github.com/EmirSungur/NaviGastro-Backend) (Spring Boot). İkisi **yan yana klonlanmış** olmalıdır;
ortak dağıtım dosyaları (Docker, sunucu rehberi) backend reposunda, `deploy/` klasöründedir.

## Kurulum

### Docker ile (önerilen)

Veritabanı + backend + frontend birlikte, backend reposundaki `deploy/` klasöründen kalkar:

```bash
cd ../NaviGastro-Backend/deploy
docker compose up -d --build
```

Frontend http://localhost:3000, backend http://localhost:8080. Ayrıntı (veritabanı, volume'lar, test ve prod ortamları):
`NaviGastro-Backend/deploy/README.md`.

### Yerelde

1. Postgres'te boş bir `navigastro` veritabanı açın.
2. Backend: `./mvnw spring-boot:run` (Flyway migration'ları otomatik çalışır).
3. Frontend: `npm install && npm run dev`

## Ortamlar

| Ortam | Ne zaman | Ayar dosyası | Backend |
|---|---|---|---|
| **dev** | `npm run dev` | `.env.development` (commit edilir) | `dev` profili, `localhost:8080` |
| **test** | `npm run test:e2e` | `.env.test` (commit edilir) | `test` profili, `localhost:8081` (frontend `3001`) |
| **prod** | `npm run build` / Docker prod | Dosya yok, değerler build'e verilir | `prod` profili, herkese açık adres |

Kişisel değişiklikler için `.env.local` kullanın (git'e girmez). Ortamda verilen değişkenler dosyadakilerin önüne geçer.

| Değişken | Açıklama |
|---|---|
| `NEXT_PUBLIC_API_URL` | Tarayıcının erişeceği backend adresi. **Build sırasında koda gömülür**, değişirse yeniden build gerekir. |
| `API_INTERNAL_URL` | SSR'ın (sunucu tarafı) Docker ağında backend'e ulaştığı adres |
| `ALLOW_LOCAL_API` | Yalnızca yerel/CI production build'inde `true`; aşağıya bakın |

**Prod koruması:** `NODE_ENV=production` build'i, `NEXT_PUBLIC_API_URL` verilmemişse ya da `localhost` ise **hata verip durur**.
Aksi halde canlı site, ziyaretçinin kendi bilgisayarındaki `localhost`'a istek atardı. Yerel production denemesi
(Docker dev, CI) için `ALLOW_LOCAL_API=true` verilir.

Backend ayarları (`DB_*`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `IMAGE_BASE_URL`) backend reposundaki
`application-{dev,test,prod}.yml` dosyalarındadır; ayrıntı için backend reposundaki `README.md` ve `deploy/README.md`'ye bakın.

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Production build |
| `npm start` | Production sunucusu (build sonrası) |
| `npm run typecheck` | TypeScript kontrolü |
| `npm run lint` | ESLint |
| `npm test` | Birim testleri (Vitest) |
| `npm run test:e2e` | Uçtan uca testler (Playwright) |

## Giriş hesapları (geliştirme)

Backend migration'ları bazı hazır hesaplar ekler (şifreleri migration dosyalarında
açıkça yazar, canlıda kullanılmamalı/değiştirilmelidir):

- `testadmin` / `test1234` → `/admin/test-restoran`
- `superadmin` / `superadmin123` → `/superadmin`

Giriş sayfası: `/admin/login` (e-posta veya kullanıcı adı).

## Mimari notları

- **Çoklu restoran**: ürün, kategori, alerjen, etiket ve ayarlar bir restorana
  bağlıdır. Admin rotaları `/admin/[slug]/...` şeklindedir; bir admin birden
  fazla restoranı yönetebilir. Yetkilendirme backend'de JWT ile yapılır.
- **Müşteri menüsü**: `/[slug]/menu?t=<token>`. QR token bir güvenlik sırrı
  değil, eski basılı QR kodlarını geçersiz kılmak için bir sürüm numarasıdır.
  QR yenileme şifre korumalıdır ve aylık 1 kez ile sınırlıdır.
- **Görseller**: backend'e yüklenir, `/uploads/**` altından sunulur. Boyut sınırını backend belirler ve `GET /api/config` ile bildirir.

## Testler

- `npm test` — saf mantık fonksiyonları için Vitest birim testleri.
- `npm run test:e2e` — Playwright; çalışan bir backend ve test verisi gerektirir
  (`TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`, `TEST_MENU_SLUG`, `TEST_MENU_TOKEN`).
  Değişkenler yoksa ilgili testler atlanır.

## API tipleri

Backend'e giden/gelen tipler **elle yazılmaz**; backend'in sözleşmesinden üretilir. Sözleşmenin bir kopyası bu repoda durur
(`api/openapi.json`), tipler (`src/api/schema.d.ts`) ondan üretilir:

```bash
npm run gen:api     # backend yan klasördeyse sözleşmeyi kopyalar, sonra tipleri üretir
npm run check:api   # (1) tipler kopyayla uyumlu mu? (2) kopya backend'in güncel sözleşmesiyle aynı mı?
```

**CI** `check:api`'yi çalıştırır: backend reposunu da çekip güncel sözleşmeyle karşılaştırır. Backend API'si değişti ama
`npm run gen:api` çalıştırılıp commit edilmediyse CI kırılır. Backend repo özelse, okuma yetkili bir token'ı `BACKEND_REPO_TOKEN`
secret'ı olarak tanımlayın; backend çekilemezse (2) uyarıyla atlanır, (1) yine çalışır.

Backend bir alanı değiştirirse `gen:api` sonrası `npm run typecheck` ilgili yerlerde hata verir. Yeni bir backend hata kodu eklenirse
`src/lib/api-error-text.ts` çevirisi yazılana kadar derleme geçmez. Ayrıntı: `NaviGastro-Backend/deploy/README.md`.
