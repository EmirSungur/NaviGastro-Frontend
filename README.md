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

Next.js (App Router) + Supabase (Postgres, Auth, Storage) ile yazılmıştır.

## Kurulum

```bash
npm install
cp .env.local.example .env.local   # kendi Supabase bilgilerinizi girin
npm run dev
```

Gerekli ortam değişkenleri (`.env.local`):

| Değişken | Açıklama |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase proje URL'i |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/publishable anahtarı |

Bunlar tarayıcıda kullanılmak üzere tasarlanmış public anahtarlardır; yine de
`.env.local` dosyasını git'e veya paylaşılan arşivlere eklemeyin.

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Production build |
| `npm start` | Production sunucusu (build sonrası) |
| `npm run typecheck` | TypeScript kontrolü (`tsc --noEmit`) |
| `npm run lint` | ESLint |
| `npm test` | Birim testleri (Vitest) |
| `npm run test:e2e` | Uçtan uca testler (Playwright — aşağıya bakın) |

Docker ile çalıştırmak için: `docker compose --env-file .env.local up -d --build`

## Veritabanı: migration'ları çalıştırma

Yeni bir Supabase projesinde sıfırdan kuruyorsanız `supabase/migrations/0001_schema.sql`
dosyasının tamamını Supabase Dashboard'daki **SQL Editor**'de çalıştırmanız
yeterlidir — tüm tablolar, RLS politikaları ve fonksiyonlar tek dosyada
birleştirilmiştir.

Mevcut, zaten kurulu bir NaviGastro veritabanınız varsa da bu dosyayı yine
çalıştırabilirsiniz — tüm ifadeler idempotenttir (`create table if not
exists`, `create or replace`, `add column if not exists` vb.), yani veri
kaybına yol açmaz. Dosyaya yeni bir bölüm eklendiğinde (ör. yeni bir tablo
veya kolon), mevcut kurulumunuza bunu yansıtmak için dosyayı tekrar
çalıştırmanız gerekir.

## Yeni restoran / admin hesabı ekleme

Restoran kaydı **manuel**dir (self-servis kayıt yoktur):

1. **Admin hesabı oluşturun** — Supabase Dashboard → Authentication → Users
   → Add user (veya "send invite" ile davet gönderin).
2. **Restoranı ve üyeliği ekleyin** — SQL Editor'de:

   ```sql
   insert into public.restaurants (name)
   values ('Yeni Restoran Adı')
   returning id, slug;
   -- slug rastgele "xxxx-xxxx" biçiminde otomatik atanır (restoran adıyla
   -- ilgisi yoktur); dönen id'yi ve slug'ı kopyalayın. İsterseniz
   -- insert into public.restaurants (slug, name) values ('kendi-slug''ınız', ...)
   -- şeklinde slug'ı elle de belirleyebilirsiniz.

   insert into public.restaurant_admins (user_id, restaurant_id)
   select u.id, '<yukarıda kopyaladığınız id>'
   from auth.users u
   where u.email = 'yenirestoranin@epostasi.com';

   -- İsteğe bağlı: admin e-posta yerine bir kullanıcı adıyla da giriş
   -- yapabilsin isterseniz (kullanıcı adını admin kendisi seçmez, siz
   -- atarsınız):
   insert into public.admin_profiles (user_id, username)
   select u.id, 'kullanici_adi'
   from auth.users u
   where u.email = 'yenirestoranin@epostasi.com';
   ```

3. Yeni admin `/admin/login`'den e-posta veya (atanmışsa) kullanıcı adıyla
   giriş yapar; birden fazla restoranı yoksa otomatik olarak
   `/admin/<slug>`'a yönlendirilir. Ayarlar (settings) satırı ilk kez
   **Ayarlar** sayfasında "Kaydet"e basıldığında otomatik oluşur.

Bir kullanıcı birden fazla restoranın admini olabilir — bu durumda `/admin`
adresinde bir restoran seçim ekranı gösterilir.

## Seed script (demo veri)

`scripts/seed.mjs`, `qir7-5imv` slug'lı restoranı demo ürün/kategori/
alerjen verisiyle doldurur. **Yıkıcıdır** — çalıştığında o restorana ait tüm
ürünleri siler ve yeniden ekler. Yanlışlıkla production verisini silmemek için
açık bir onay bayrağı gerektirir:

```bash
SEED_EMAIL=... SEED_PASSWORD=... ALLOW_DESTRUCTIVE_SEED=true node scripts/seed.mjs
```

`SEED_EMAIL`/`SEED_PASSWORD` zorunludur — script bunları ortam değişkeni
olarak vermezseniz hata verip çalışmaz. Değerler, `restaurant_admins`
tablosunda `qir7-5imv` restoranına zaten yetkili olarak eklenmiş bir
admin hesabına ait olmalıdır.

## Eski storage dosyalarını taşıma (tek seferlik)

Restoran bazlı storage klasör izolasyonu eklenmeden önce yüklenmiş görseller
`restaurants/<id>/...` klasör yapısını kullanmıyordu. Bunları taşımak için:

```bash
MIGRATE_ADMIN_EMAIL=... MIGRATE_ADMIN_PASSWORD=... node scripts/migrate-storage-paths.mjs
```

Script, hangi restorana ait olduğunu veritabanındaki mevcut URL referansından
bulup dosyayı taşır ve ilgili satırı günceller. Sahibi bulunamayan dosyalar
raporlanır ama silinmez.

## Mimari notları

- **Çoklu restoran**: her `products`/`categories`/`allergens`/`tags`/`settings`
  satırı bir `restaurant_id`'ye bağlıdır. Admin rotaları
  `/admin/[slug]/...` şeklindedir; bir admin birden fazla restoranı
  yönetebilir. Yetkilendirme tamamen Postgres RLS ile (`is_admin_of()`)
  sağlanır — `authenticated` rolü tek başına hiçbir şey ifade etmez.
- **Müşteri menüsü**: `/menu/[slug]?t=<token>` tek bir `get_public_menu()`
  RPC'si çağırır (5 ayrı tablo sorgusu yerine), sadece gerekli kolonları
  döner ve `qr_token`'ı asla response'a katmaz. `revalidate = 30` ile
  30 saniyelik ISR önbelleği kullanılır.
- **QR token**: bir güvenlik sırrı değildir (menü zaten herkese açıktır) —
  sadece eski basılı QR kodlarını geçersiz kılmak için bir sürüm
  numarasıdır.
- **Kullanıcı adıyla giriş**: `/admin/login`'de e-posta yerine `admin_profiles`
  tablosunda tanımlı bir kullanıcı adı da girilebilir. Bu tablo `auth.users`
  tablosuna erişimi olmayan anon rol için `get_email_by_username()` adlı dar
  kapsamlı bir `security definer` RPC üzerinden e-postaya çevrilir; kullanıcı
  adı bulunamazsa e-posta/şifre ile aynı genel hata mesajı gösterilir.
- **Depolama (Storage)**: `menu-images` bucket'ında yeni yüklemeler
  `restaurants/<restaurant-id>/{products,categories,logo,cover,bg}/<uuid>.jpg`
  yapısını kullanır (max 5 MB); bir admin sadece kendi restoranının
  klasörüne yazabilir.
- **Alerjenler**: `products.allergen_ids uuid[]` frontend'de kullanılmaya
  devam eder, ama bir trigger bunu her zaman `product_allergens` ilişki
  tablosuyla senkron tutar — böylece farklı bir restorana ait veya var
  olmayan bir alerjen ID'si veritabanı seviyesinde imkansızdır.
- **Etiketler**: her restoran kendi `tags` tablosunu yönetir (isim, emoji,
  renk); `products.tag_ids uuid[]` de alerjenlerle aynı desende bir trigger
  ile `product_tags` ilişki tablosuyla senkron tutulur. Bir etiket
  `is_quick_filter = true` olarak işaretlenirse müşteri menüsünde arama
  çubuğunun altında dokunulabilir bir hızlı filtre olarak görünür.

## Testler

- `npm test` — saf mantık fonksiyonları için Vitest birim testleri
  (`src/lib/__tests__/`). Gerçek bir Supabase bağlantısı gerektirmez.
- `npm run test:e2e` — Playwright ile müşteri menüsü ve admin girişi akışı
  (`e2e/`). Gerçek bir Supabase projesi ve test verisi gerektirir:

  ```bash
  TEST_ADMIN_EMAIL=... TEST_ADMIN_PASSWORD=... \
  TEST_MENU_SLUG=... TEST_MENU_TOKEN=... \
  npm run test:e2e
  ```

  Bu değişkenler tanımlı değilse ilgili testler otomatik atlanır. CI'da bu
  testler `e2e` job'ı olarak tanımlıdır ve yalnızca repo ayarlarında
  `RUN_E2E=true` (Actions variable) ve ilgili secret'lar tanımlıysa çalışır.

## Docker

`docker-compose.yml`, build sırasında `NEXT_PUBLIC_SUPABASE_URL` ve
`NEXT_PUBLIC_SUPABASE_ANON_KEY`'i build-arg olarak alır (Next.js bu
değişkenleri build-time'da inline eder):

```bash
docker compose --env-file .env.local up -d --build
```
