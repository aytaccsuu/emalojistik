# EMA Lojistik - Profesyonel Taşımacılık Web Sitesi

## Proje Açıklaması
EMA Lojistik için hazırlanmış modern, responsive ve kullanıcı dostu web sitesidir. Parça eşya taşımacılığı, evden eve taşıma ve lojistik hizmetleri sunan şirket için tasarlanmıştır.

## Özellikler
- ✅ **Modern ve Elegant Tasarım** - Klasik ve şık görünüm
- ✅ **Responsive Design** - Tüm cihazlarda uyumlu
- ✅ **Türkçe Dil Desteği** - Tam Türkçe içerik
- ✅ **Dinamik Fiyat Hesaplayıcı** - Türkiye ekonomik koşullarına uygun
- ✅ **WhatsApp Entegrasyonu** - Direkt iletişim
- ✅ **SEO Optimizasyonu** - Arama motorları için optimize
- ✅ **Şeffaf Fiyatlandırma** - Enflasyon, KDV, yakıt dahil

## Teknik Özellikler
### Teknolojiler
- HTML5 (Semantic markup)
- CSS3 (Modern features, grid, flexbox)
- Vanilla JavaScript (ES6+)
- Google Fonts (Inter font family)

### Fiyat Hesaplama Sistemi
- **Enflasyon Dahil**: %65 enflasyon oranı uygulanmış
- **Yakıt Maliyeti**: Güncel mazot fiyatları (₺32.50/L)
- **KDV**: %20 KDV tüm fiyatlara dahil
- **İşçilik**: Güncel piyasa ücretleri (₺75/saat)

### Fiyatlandırma Detayları
- **Taban Fiyat**: ₺660 (enflasyon dahil)
- **Mesafe Ücreti**: ₺20/km (yakıt + aşınma)
- **Kat Hizmeti**: ₺56/kat (işçilik dahil)
- **Paketleme**: ₺248 (enflasyon dahil)
- **Ek Sigorta**: ₺132 
- **Express**: ₺330 (24/7 hizmet)

## Dosya Yapısı
```
EMA-Lojistik-Website/
│
├── index.html          # Ana sayfa
├── services.html       # Hizmetler sayfası
├── calculator.html     # Fiyat hesaplayıcı
├── regions.html        # Hizmet bölgeleri
├── about.html          # Hakkımızda
├── contact.html        # İletişim formu
├── styles.css          # Ana stil dosyası
├── script.js           # JavaScript fonksiyonları
└── README.md           # Bu dosya
```

## Sayfalar
1. **Ana Sayfa (index.html)** - Hero section, özellikler, istatistikler
2. **Hizmetler (services.html)** - Detaylı hizmet açıklamaları ve fiyatlandırma
3. **Fiyat Hesaplayıcı (calculator.html)** - Interaktif hesaplama aracı
4. **Bölgeler (regions.html)** - Hizmet verilen coğrafi alanlar
5. **Hakkımızda (about.html)** - Şirket bilgileri ve tarihçe
6. **İletişim (contact.html)** - İletişim formu ve bilgiler

## Kurulum ve Kullanım
1. Tüm dosyaları bir web sunucusuna yükleyin
2. `index.html` dosyasını tarayıcıda açın
3. WhatsApp numarasını güncelleyin (şu anda: 905000000000)
4. Gerekirse fiyatları `script.js` dosyasından güncelleyin

## Özelleştirme
### Renk Paleti
```css
--primary-color: #2d3748;     /* Ana renk */
--accent-color: #4299e1;      /* Vurgu rengi */
--text-primary: #2d3748;      /* Ana metin */
--text-muted: #718096;        /* İkincil metin */
```

### Fiyat Güncellemeleri
`script.js` dosyasındaki `economicFactors` objesini düzenleyin:
```javascript
const economicFactors = {
    fuelPricePerLiter: 32.50,    // Yakıt fiyatı
    inflationRate: 0.65,         // Enflasyon oranı
    vatRate: 0.20,               // KDV oranı
    laborCostPerHour: 75,        // İşçilik ücreti
    // ...
};
```

## İletişim Bilgileri Güncelleme
1. WhatsApp numarası: Tüm dosyalarda `905000000000` aratın ve değiştirin
2. E-posta: `info@emalojistik.com` adresi örnek olarak kullanılmıştır
3. Adres ve telefon bilgilerini `contact.html` dosyasından güncelleyin

## Tarayıcı Desteği
- Chrome 70+
- Firefox 65+
- Safari 12+
- Edge 79+
- Internet Explorer desteklenmez

## Lisans
Bu proje EMA Lojistik için özel olarak geliştirilmiştir.

## Geliştirici Notları
- Tüm fiyatlar Türkiye ekonomik koşullarına göre ayarlanmıştır
- Responsive tasarım mobil öncelikli yaklaşım kullanır
- SEO optimizasyonu için tüm sayfalar meta etiketleri içerir
- Accessibility standartlarına uygun ARIA etiketleri eklenmiştir

---
**Son Güncelleme**: 2024 Aralık
**Sürüm**: 1.0.0