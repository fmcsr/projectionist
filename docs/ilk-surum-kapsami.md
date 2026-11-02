# Projectionist · İlk sürüm kapsamı

2 Kasım 2026

## Özet

Projectionist'in ilk sürümü, Letterboxd'un temel özelliklerini daha iyi bir tasarımla sunan, Türkçe ve İngilizce bir web sitesi. Bütün TMDB kataloğu aranıp kaydedilebilir. Açılışta 50 filmde, sahnesine ve kaynağına bağlı hap bilgiler var. Site telefonda uygulama gibi çalışır; mobil uygulama ve "izlerken modu" ikinci sürümde gelir. İlk sürüm ücretsiz ve reklamsız. Kodu Claude ile burada, adım adım yazıyoruz.

Görsel kararların hepsi tasarım panosunda: https://claude.ai/artifact/9or6LebMJJTUbxWiuA7bzD
Kararların uygulandığı prototip: https://claude.ai/artifact/GLmyeqSQ2PhfPoqkBnLBrg

## Verilen kararlar

| Konu | Karar |
| --- | --- |
| Katalog | Bütün TMDB kataloğu: her film ve dizi aranır ve kaydedilir |
| Hap bilgi | Açılışta 50 film, filme 8–12 bilgi (yaklaşık 500 bilgi) |
| Yazarlar | Editörler, yapay zekâ destekli; her bilgiyi bir editör kaynağından doğrular |
| Özellikler | Temel: kaydetme, puan, yorum, izleme listesi, günlük, profil. Ek: Letterboxd'dan aktarma, listeler, takip ve etkinlik akışı, nerede izlenir |
| Geliştirme | Claude ile burada; sen yönetir ve onaylarsın |
| Teknoloji | Next.js, Supabase, Payload CMS, TMDB API, Vercel |
| Mobil | Önce web; iOS ve Android uygulaması ile izlerken modu ikinci sürümde |
| Gelir | İlk sürüm ücretsiz ve reklamsız; gelir ikinci sürümde |
| Dil | Türkçe ve İngilizce |
| Tasarım | Tasarım panosundaki bütün kararlar |

## İlk sürümde neler var

### Sayfalar

- **Ana sayfa (S1):** Dönen vitrin; Filmler ve Diziler sekmeleri; Bu hafta popüler, Arkadaşlarından yeni, Yeni eklenenler, Projectionist 250 ve tür seçkisi.
- **Film ve dizi sayfası (F1, telefonda D3):** TMDB künyesi, afiş ve arka plan görseli, puan dağılımı, yorumlar, hap bilgiler (50 filmde), oyuncular ve ekip, nerede izlenir, benzer yapımlar.
- **Profil (P3):** Arşiv rafı, favoriler, sayılar, kullanıcının listeleri.
- **Günlük:** Defter, tablo ve takvim görünümleri; kullanıcı seçer.
- **Listeler:** Liste sayfası; sıralı ya da sırasız liste oluşturma ve düzenleme.
- **Etkinlik:** Takip edilenlerin kayıtları, yorumları ve listeleri.
- **Arama:** Film, dizi, kişi ve hap bilgi; Türkçe karakter yazmadan da bulur.
- **Hesap:** Kayıt, giriş, ayarlar, dil seçimi, verilerini dışa aktarma, Letterboxd'dan aktarma.

### Özellikler

- **Kaydetme (+ düğmesi):** Tarih, izlenen kurgu, yarım yıldızlı puan, beğeni, yeniden izleme, yorum ve "sürprizi bozar" işareti.
- **Hap bilgiler:** Kurgu seçimi, filmin bütün süresini gösteren zaman çizgisi, "Yeni öğrendim / Biliyordum", görünür kaynaklar, indirilebilir paylaşım kartı.
- **Filmin rengi:** Renkler afişten otomatik çıkarılır; filme girerken ışık o renge akar.
- **Letterboxd'dan aktarma:** Kullanıcı Letterboxd'dan kendi dışa aktarma dosyasını indirip yükler; günlük, puanlar, izleme listesi ve listeler katalogla eşleştirilir.
- **Nerede izlenir:** TMDB'nin izleme sağlayıcıları verisi (JustWatch kaynaklı), ülkeye göre.
- **İki dil:** Arayüz ve hap bilgiler Türkçe ve İngilizce; film özetleri TMDB'den dile göre gelir.
- **Moderasyon:** Yorum ve liste bildirme, kullanıcı engelleme, editör paneli.

## İkinci sürüme kalanlar

- Mobil uygulama (iOS ve Android) ve izlerken modu: film oynarken ilgili saniye gelince bilgi telefona düşer.
- Gelir: "Nerede izlenir" ortaklık bağlantıları, Pro benzeri üyelik, özgün afiş çizimlerinin baskıları.
- Topluluğun hap bilgi önermesi, editör onayıyla.
- Hap bilgili film sayısının sürekli büyümesi.

## Hap bilgi standardı ve yazım süreci

### Bir hap bilgide neler olur

- Filmin bir anına bağlıdır: her kurgu için ayrı zaman kodu ve sahne adı.
- En az bir güvenilir kaynağı vardır; kaynak sayfada görünür.
- Kendi cümlelerimizle yazılır; Ruhi Mücerret'in ya da IMDb'nin metinleri birebir kullanılmaz.
- Makinistin sesiyle yazılır: kuru, bilgili, kısa.
- İşaretleri vardır: kategori, sürprizi bozar, tartışmalı, hangi kurgularda geçerli olduğu.
- Türkçe ve İngilizce yazılır.

### Yazım süreci

1. **Film seçimi:** İlk 50 film, Türk ve dünya klasikleri karışık.
2. **Ön araştırma:** Yapay zekâ aday bilgileri ve kaynak bağlantılarını çıkarır.
3. **Doğrulama:** Editör her bilgiyi kaynağından okur; doğrulanamayan bilgi çıkarılır.
4. **Zaman kodu:** Editör zamanı filmin ilgili kurgusundan kaydeder.
5. **Yazım ve çeviri:** Makinistin sesiyle Türkçesi ve İngilizcesi yazılır; ikinci bir editör okur.
6. **Yayın:** CMS'te taslak, onay, yayın. Okuyucular için bir düzeltme bildirimi formu olur.

### İlk 50 film

Jaws ve Blade Runner'ın bilgileri prototipte hazır. Kalan 48 film editörlerle seçilir; prototipteki 41 filmlik katalog başlangıç listesi olabilir.

## Teknoloji

- **Next.js (TypeScript):** Sayfalar sunucuda üretilir, böylece arama motorları onları okur. Film sayfaları TMDB verisiyle önbelleğe alınır.
- **Supabase:** Postgres veritabanı ve giriş (e-posta, Google, Apple). Günlük, puan, yorum, liste ve takip verileri burada durur.
- **Payload CMS:** Next.js'in içinde ve aynı veritabanında çalışır. Hap bilgiler, kurgular, kaynaklar ve editör iş akışı burada.
- **TMDB API:** Film, dizi ve kişi verisi, afişler, izleme sağlayıcıları. Ticari kullanım için lisans gerekiyor.
- **Arama:** Postgres'in tam metin aramasıyla başlanır (Türkçe karakter katlamasıyla); büyüyünce ayrı bir arama servisi eklenir.
- **Renk çıkarma:** Her afişten renk paleti sunucuda bir kez çıkarılır; ışık, vurgu ve yüzey renkleri buradan gelir.
- **Paylaşım kartları:** Görseller sunucuda üretilir.
- **Yayın:** Vercel; hata takibi ve çerezsiz analitik.
- **İki dil:** /tr ve /en adresleri; arayüz metinleri sözlükte.
- **Prototipten taşınanlar:** Tasarım sistemi (renk, yazı, ışık, hareket), bileşenler ve kendi afiş çizimlerimiz (yalnızca paylaşım kartlarında ve afişi olmayan filmlerde).

## Yol haritası

Her aşamanın sonunda yayında, denenebilir bir sürüm olur. İçerik yazımı birinci aşamadan itibaren paralel yürür.

1. **Kurulum:** Depo, Next.js, Supabase, Payload, TMDB bağlantısı, tasarım sistemi ve Vercel'de ilk yayın.
2. **Katalog:** Film ve dizi sayfaları, arama, ana sayfa (vitrin ve satırlar), filmin rengi ve ışık geçişi.
3. **Hesap ve günlük:** Kayıt ve giriş, kaydetme, puan, yorum, izleme listesi, günlüğün üç görünümü, profil ve arşiv rafı.
4. **Sosyal:** Takip, etkinlik akışı, listeler, Letterboxd'dan aktarma.
5. **Hap bilgiler:** CMS koleksiyonları, editör iş akışı, film sayfasındaki bilgi bölümü, paylaşım kartı.
6. **Tamamlama:** Nerede izlenir, arama motoru ayrıntıları, erişilebilirlik ve performans.
7. **Açılış:** Kapalı beta, moderasyon, hukuki metinler ve geri bildirimlerle açılış.

## Senden gerekenler

Hesapları senin açman gerekiyor; ben hesap açamam ve şifre giremem.

- **Klasör ve depo:** Kodun duracağı bir klasör ve bir GitHub deposu.
- **Supabase:** Hesap ve bir proje.
- **Vercel:** Hesap.
- **TMDB:** Hesap ve API anahtarı; ticari kullanım için TMDB ile lisans görüşmesi.
- **Alan adı:** Sitenin adresi.
- **Editörler:** Hap bilgileri kimin yazıp kimin doğrulayacağı.
- **Hukuki metinler:** Gizlilik (KVKK ve GDPR), kullanım koşulları ve afiş kaldırma süreci; bir hukukçuyla hazırlanmalı.

## Açık konular ve riskler

- **İsim:** "Projectionist" için marka ve alan adı kontrolü yapılmadı.
- **TMDB lisansı:** Site ücretsiz başlasa da ileride gelir planlandığı için TMDB'yle erkenden konuşulmalı.
- **Afişler:** TMDB'den gelen, değiştirilmemiş afişler kullanılır; kaynak notu ve kaldırma süreciyle.
- **Nerede izlenir:** Veri JustWatch kaynaklı ve atıf zorunlu; ortaklık geliri için ayrıca anlaşma gerekir.
- **Letterboxd'dan aktarma:** Yalnızca kullanıcının kendi indirdiği dosyayla; Letterboxd'dan veri kazınmaz.
- **İçerik yükü:** Yaklaşık 500 bilgi için editör kapasitesi gerekiyor.
- **Moderasyon:** Takip ve yorumlar açılınca kötüye kullanım ihtimali artar.
