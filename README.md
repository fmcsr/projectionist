# Projectionist

Filmler ve diziler için Letterboxd'a rakip bir site: kaydet, puanla, yorumla, listele, takip et. Fark: sahnesine ve kaynağına bağlı, doğrulanmış hap bilgiler. Türkçe ve İngilizce.

- İlk sürümün kapsamı: [`docs/ilk-surum-kapsami.md`](docs/ilk-surum-kapsami.md)
- Tasarım panosu (bütün görsel kararlar): https://claude.ai/artifact/9or6LebMJJTUbxWiuA7bzD
- Tasarım prototipi: https://claude.ai/artifact/GLmyeqSQ2PhfPoqkBnLBrg (yerel kopyası `docs/prototip.html`)

## Ekran görüntüleri

İngilizce arayüz, örnek katalog; kapaklar kendi çizimlerimiz. Yeniden almak için: `npm run build`, `npx next start -p 3100`, sonra `npm run screenshots`.

![Ana sayfa: dönen vitrin, altında seçilebilen noktalar ve bu haftanın popülerleri](docs/screenshots/home.png)

![Film sayfası: Dune: Part Two. Sayfanın ışığı ve düğmeler filmin renklerine geçer](docs/screenshots/film.png)

![Yönetmen sayfası: Peter Jackson'ın Orta Dünya filmleri](docs/screenshots/director.png)

<p>
  <img src="docs/screenshots/phone-home.png" width="300" alt="Telefonda ana sayfa">
  <img src="docs/screenshots/phone-film.png" width="300" alt="Telefonda film sayfası: afiş arkada durur, bilgiler üstüne kayar">
</p>

## Durum

Aşama 1 (Kurulum):

- [x] Next.js 16 ve Payload CMS 3.91
- [x] Tasarım sistemi: renkler, perde ışıması, yazı karakterleri, başlık, menü, yüzen kaydet düğmesi
- [x] İki dil: `/tr` ve `/en`; kök adres tarayıcının diline göre yönlenir
- [x] İçerik yönetimi: Yapımlar ve Hap bilgiler (iki dilli, taslak ve yayın)
- [x] TMDB bağlantısı (anahtar bekleniyor)
- [x] Supabase: Postgres (Frankfurt, "Projectionist" organizasyonu); yönetim paneli tabloları `payload` şemasında
- [ ] Vercel'de ilk yayın (hesap bekleniyor)

Aşama 2 (Katalog):

- [x] İki kaynaklı katalog: `TMDB_READ_TOKEN` varsa TMDB'nin bütün kataloğu, yoksa prototipteki 69 yapımlık örnek katalog (kendi afiş çizimlerimizle)
- [x] Ana sayfa (S1): dönen vitrin, popüler, vizyondakiler / yeni eklenenler, en yüksek puanlılar, tür seçkisi; filmler `/tr`, diziler `/tr/series`
- [x] Film ve dizi sayfası (F1): ışık filmin renklerine geçer (TMDB'de renkler afişten çıkarılır); telefonda afiş arkada durur, içerik üstüne kayar
- [x] Arama (Türkçe karakter yazmadan da bulur), kişi sayfası, iki dilli 404
- [x] Örnek kataloğa Dune ikilisi, Yüzüklerin Efendisi üçlemesi ve Hobbit üçlemesi; kendi kapak çizimleriyle (`src/lib/catalog/sample/extra.ts`)
- [ ] Gerçek TMDB verisiyle deneme (anahtar bekleniyor)

## Çalıştırma

```bash
npm install
npm run dev
```

Site: http://localhost:3000 · Yönetim paneli: http://localhost:3000/admin (ilk açılışta yönetici hesabı oluşturulur).

Ortam değişkenleri `.env` dosyasında durur; örneği `.env.example`.

| Değişken | Ne işe yarar |
| --- | --- |
| `DATABASE_URL` | Supabase'teki Postgres'in oturum havuzu adresi, şifre dahil. |
| `SUPABASE_DB_PASSWORD` | Veritabanı şifresi; `supabase db push` gibi komutlar için. |
| `PAYLOAD_SECRET` | Payload'ın şifreleme anahtarı: rastgele, uzun bir değer. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase proje adresi. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Tarayıcıda kullanılan, herkese açık anahtar. |
| `SUPABASE_SECRET_KEY` | Yalnızca sunucuda kullanılan gizli anahtar; tarayıcıya hiç gitmez. |
| `TMDB_READ_TOKEN` | TMDB'nin "API Read Access Token" anahtarı (themoviedb.org → Ayarlar → API). |

## Klasörler

| Yol | İçerik |
| --- | --- |
| `src/app/(frontend)/[locale]` | Site sayfaları (`tr`, `en`) |
| `src/app/(payload)` | Yönetim paneli ve API (Payload) |
| `src/collections` | İçerik modelleri: Yapımlar, Hap bilgiler, Kullanıcılar, Medya |
| `src/components` | Başlık, menü, makara logosu, afiş ve kart, vitrin, arama kutusu |
| `src/components/views` | Ana sayfa ve film sayfası (filmler ve diziler aynı görünümü paylaşır) |
| `src/i18n` | Diller ve arayüz metinleri |
| `src/lib/catalog` | Katalog: TMDB kaynağı, örnek katalog, afişten renk çıkarma, tema |
| `scripts/extract-sample.mjs` | Örnek kataloğu ve afiş çizimlerini `docs/prototip.html`'den çıkarır |
| `scripts/screenshots.mjs` | README'deki İngilizce ekran görüntülerini `docs/screenshots`'a alır (kurulu Chrome ile) |
| `supabase/migrations` | Veritabanı değişiklikleri; `supabase db push` ile Supabase'e uygulanır |

## Notlar

- **Node sürümü:** Payload 3.92 ve sonrası Node 22.23 ya da üstünü istiyor. Bu makinede 22.17 olduğu için Payload 3.91.0'a sabitlendi; Node güncellenince yükseltilebilir.
- **Büyük harf:** Türkçede i → İ kuralı İngilizce adları bozduğu için metinler CSS'te değil, kodda, metnin diline göre büyütülür.
- **TMDB atfı:** Altbilgideki "TMDB tarafından onaylanmış değildir" cümlesi TMDB'nin kullanım koşullarının gereği; kaldırılmamalı.
- **Adresler:** TMDB yapımları `/tr/film/78-blade-runner` biçiminde; numara yeterli, yanlış ya da eksik ad doğru adrese yönlenir.
- **Veritabanı sertifikası:** Supabase kendi sertifika otoritesini kullanır. Bağlantı, doğrulama kapatılmadan, `src/lib/supabase-ca.ts`'teki Supabase kök sertifikalarıyla doğrulanır.
- **dynamicParams:** `[locale]/layout.tsx`'te `dynamicParams = false` kullanılmamalı; Next bunu alt sayfalara da uygular ve film adresleri 404 olur.
