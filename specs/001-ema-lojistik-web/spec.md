# Feature Specification: Ana Sayfa Modernizasyonu ve Responsive Tasarım (EMA Lojistik)

**Feature Branch**: $branch  
**Created**: 2025-09-15  
**Status**: Draft  
**Input**: User description: "EMA Lojistik web sitesi (statik HTML/CSS/JS).
Hedef: index.html ana sayfasını modern, responsive ve Türkçe içerikle güncelle.
Performans: Lighthouse mobil ≥ 90, Desktop ≥ 95; LCP ≤ 2.5s.
Erişilebilirlik: ≥ 90; klavye ile gezilebilirlik, odak halkaları, kontrast ≥ AA.
Kısıtlar: Mevcut index.html korunacak; dış build aracı yok; sadece HTML/CSS/JS; dış CDN olmadan çalışmalı.
SEO: Başlık ve meta etiketler, Open Graph/Twitter, structured data (Organization) isteğe bağlı.
Varlıklar: Görseller optimize edilecek; toplam sayfa boyutu (gzip hariç) < 200KB hedeflenecek.
Teslimatlar: güncellenmiş index.html, gerekli min. CSS/JS, kabul kriterleri ve hızlı test adımları."

## User Scenarios & Testing (mandatory)

### Primary User Story
Ziyaretçi olarak, EMA Lojistik ana sayfasına mobil veya masaüstü cihazımdan geldiğimde; içerikleri hızlı, düzenli ve Türkçe olarak görmeli; ana mesajı ve CTA'yı (iletişim/teklif) hemen fark etmeli; sayfa erişilebilir ve klavye ile gezilebilir olmalıdır.

### Acceptance Scenarios
1. Given mobil genişlik (≤ 375px), When sayfa yüklenir, Then başlık, hero metni, CTA ve temel hizmet kartları dikey ve okunabilir hiyerarşide görünür; menü hamburger olarak toplanır ve açılıp kapanır.
2. Given masaüstü (≥ 1200px), When sayfa yüklenir, Then hero bölümü, hizmetler, referanslar ve footer yalın grid ile hizalanır; CTA üst bölümde görünür.
3. Given yavaş 3G simülasyonu, When sayfa yüklenir, Then LCP ≤ 2.5s ve toplam istek sayısı düşük kalır; kritik CSS satır‑içi uygulanır veya tek küçük CSS dosyası kullanılır.
4. Given klavye ile gezinme, When Tab/Shift+Tab kullanılır, Then odak göstergeleri tüm etkileşimli öğelerde görünür ve mantıklı sıra korunur; skip‑to‑content bağlantısı çalışır.
5. Given görseller, When alt metin gerektiren alanlar vardır, Then anlamsal alt niteliği sağlanır; dekoratif görsellerde boş alt kullanılır.
6. Given SEO, When sayfa açılır, Then title, meta description, canonical, Open Graph/Twitter meta etiketleri doğru doldurulur.

### Edge Cases
- Çok dar ekran (<320px) veya çok geniş ekran (>1920px) düzen bozulmadan akıcı kalsın.
- JS devre dışı iken: içerik ve navigasyon erişilebilir kalsın (temel işlevsellik bozulmasın).
- Ağ yavaş/instable iken: kritik içerik önce yüklenir, görseller lazy‑load edilir.

## Requirements (mandatory)

### Functional Requirements
- FR-001: Ana sayfa düzeni responsive olmalı; 320px–1920px aralığını desteklemeli.
- FR-002: Ana mesaj ve birincil CTA ilk viewport içinde görünür olmalı.
- FR-003: Navigasyon mobilde hamburger menüye dönüşmeli; klavye ve ekran okuyucu uyumlu olmalı.
- FR-004: Bölüm başlıkları ve içerikler semantik HTML ile yapılandırılmalı (header, main, section, nav, footer, h1–h2...).
- FR-005: Görseller optimize edilmeli (uygun boyut, modern format tercihi), lazy‑load uygulanmalı.
- FR-006: Title ve meta description tanımlanmalı; canonical link eklenmeli.
- FR-007: Open Graph ve Twitter kart meta etiketleri eklenmeli.
- FR-008: Favicon ve temel manifest bilgileri eklenmeli (varsa).
- FR-009: Erişilebilirlik hedefi: Lighthouse A11y ≥ 90; kontrast (WCAG AA) sağlanmalı; odak halkaları gizlenmemeli.
- FR-010: Klavye ile gezinmede odak sırası mantıklı olmalı; skip‑link sağlanmalı.
- FR-011: Performans hedefi: Lighthouse Mobil ≥ 90, Desktop ≥ 95; LCP ≤ 2.5s.
- FR-012: Kaynak bütçesi: Toplam sayfa boyutu (gzip hariç) mümkünse < 200KB; render‑blocking minimumda tutulmalı.
- FR-013: Dış CDN zorunlu olmamalı; tüm temel varlıklar yerel çalışmalı.
- FR-014: Minimal JS ile menü aç/kapa ve olası küçük etkileşimler sağlanmalı.
- FR-015: Hızlı test adımları ve kabul kriterleri dokümante edilmeli.
- FR-016: [NEEDS CLARIFICATION: Marka renk paleti ve tipografi var mı?]
- FR-017: [NEEDS CLARIFICATION: İletişim/CTA hedefi (telefon, WhatsApp, form) hangisi?]
- FR-018: [NEEDS CLARIFICATION: Çok dilli destek isteniyor mu (yalnızca Türkçe mi)?]

---

## Review & Acceptance Checklist

### Content Quality
- [ ] Uygulama detaylarına girmiyor (dil/çatı/araç seçimi yok)
- [ ] Kullanıcı değeri ve iş ihtiyacına odaklı
- [ ] Teknik olmayan paydaşlarca anlaşılır
- [ ] Zorunlu bölümler tamamlandı

### Requirement Completeness
- [ ] [NEEDS CLARIFICATION] maddeleri netleştirildi
- [ ] Gereksinimler test edilebilir ve ölçülebilir
- [ ] Kapsam sınırları net
- [ ] Varsayımlar ve bağımlılıklar belirtildi

---

## Execution Status
- [x] Kullanıcı açıklaması işlendi
- [x] Ana kavramlar çıkarıldı
- [x] Muğlaklıklar işaretlendi
- [x] Kullanıcı senaryoları yazıldı
- [x] Gereksinimler üretildi
- [ ] İnceleme kontrol listesi geçti
