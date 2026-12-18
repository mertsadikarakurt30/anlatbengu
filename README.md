# AnlatBengü – ders takip uygulaması

Bengü'nün öğrencilerini, derslerini ve ödemelerini takip eden web uygulaması (PWA).
iPhone'da Safari'den açılıp "Ana Ekrana Ekle" ile normal bir uygulama gibi kullanılır.
Tüm veriler yalnızca telefonun içinde (IndexedDB) saklanır, hiçbir sunucuya gitmez.

## Özellikler
- **Bugün:** bugünkü ve yarınki dersler, bitmiş ama işaretlenmemiş dersler, paketi bitmek üzere olanlar
- **Takvim:** haftalık görünüm. Öğrencilerin sabit haftalık ders saatleri takvime kendiliğinden gelir, ek/telafi ders eklenebilir
- **Ders sonu işaretleme:** Yapıldı (ders düşer), Gelmedi (ders düşer), İptal (ders düşmez)
- **Öğrenciler:** profil fotoğrafı, iletişim (Ara / WhatsApp / e-posta), veli bilgisi, kalan ders, ödeme geçmişi, ders geçmişi, tarihli notlar
- **Paketler:** 10 / 20 ders ya da özel sayıda, tutar öğrenciye göre elle girilir
- **Özet:** öğrenci sayısı, aydaki ders sayısı, aylık tahmini gelir, ay içinde alınan ödemeler
- **Ayarlar:** dersleri iPhone Takvimi'ne alarmlı aktarma (hatırlatma bildirimi), yedek alma ve geri yükleme

## Bilgisayarda çalıştırma
Node.js 20 veya üstü gerekir.

```
npm install
npm run dev      # geliştirme sunucusu: http://localhost:5173
npm run build    # yayına hazır dosyalar dist/ klasörüne çıkar
```

## Yayınlama
`dist/` klasörü herhangi bir HTTPS statik barındırmaya (GitHub Pages, Netlify vb.) konabilir.
Uygulama göreli yollarla derlendiği için alt klasörde de çalışır.
