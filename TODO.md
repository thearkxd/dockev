# TODO List - Dockev Project

## ✅ Tamamlanan Özellikler

### Temel Yapı

- [x] Electron + React + TypeScript + Vite projesi kuruldu
- [x] Tailwind CSS entegre edildi
- [x] React Router entegre edildi
- [x] Page transitions eklendi

### UI Components

- [x] TitleBar component (minimize, maximize, close butonları)
- [x] Sidebar component (collapsible, kategori filtreleme)
- [x] ProjectCard component
- [x] AddProjectModal component
- [x] ProjectDetail component
- [x] PageTransition component

### Proje Yönetimi

- [x] Proje ekleme (folder seçimi)
- [x] Proje listeleme
- [x] Proje detay sayfası
- [x] Proje silme

### IDE Entegrasyonu

- [x] VS Code açma
- [x] Cursor açma
- [x] WebStorm açma
- [x] Terminal açma
- [x] Dev server çalıştırma (npm/yarn/pnpm)

### Git Entegrasyonu

- [x] Git branch gösterimi
- [x] Son commit bilgisi
- [x] Pending changes gösterimi
- [x] Değişen dosyalar listesi

### Modül Sistemi

- [x] Multi-module project desteği
- [x] Modül otomatik tespit
- [x] Modül ekleme/kaldırma
- [x] Modül bazlı IDE açma
- [x] Technology stack modüllerden çekiliyor

### Proje Detayları

- [x] package.json'dan bilgi çekme (name, description, version, author, license, repository, homepage)
- [x] README.md okuma ve gösterimi
- [x] Klasör istatistikleri (file size, file count, folder count, created date)
- [x] Dil tespiti (TypeScript, Python, Go, Rust, JavaScript)
- [x] Open Folder butonu

---

## 🚧 Yapılması Gerekenler

### Öncelikli Özellikler

#### 1. Placeholder Butonların İşlevselliği

- [x] **Config Butonu**: Proje konfigürasyon modalı
  - [x] Proje ayarları düzenleme
  - [x] Default IDE seçimi
  - [x] Dev server komutları özelleştirme
  - [x] Environment variables yönetimi
- [x] **Manage Tech Stack Butonu**: Technology stack yönetim modalı
  - [x] Teknoloji ekleme/kaldırma
  - [x] Versiyon bilgileri güncelleme
  - [x] Custom teknoloji ekleme
- [x] **View All Changes Butonu**: Git değişikliklerini detaylı göster
  - [x] Tüm değişen dosyaları listele
  - [x] Diff görüntüleme
  - [ ] Commit yapma özelliği (opsiyonel)

#### 2. Veri Kalıcılığı

- [x] Projeleri localStorage'a kaydetme
- [x] Proje ayarlarını kaydetme
- [x] Modül bilgilerini kaydetme
- [x] Veri import/export özelliği

#### 3. Modül Yönetimi Geliştirmeleri

- [x] Modül düzenleme (isim, path değiştirme)
- [x] Modül birleştirme
- [x] Modül yeniden adlandırma
- [x] Modül için özel dev server komutları

#### 4. Arama ve Filtreleme

- [x] TitleBar'daki search bar işlevsel hale getir
- [x] Proje adına göre arama
- [x] Teknoloji stack'e göre filtreleme
- [x] Tag'lere göre filtreleme
- [ ] Tarih aralığına göre filtreleme

#### 5. Bildirimler ve Geri Bildirimler

- [x] Toast notification sistemi
- [x] Copy path için toast bildirimi
- [x] Dev server başlatma bildirimi
- [x] Hata mesajları için toast

---

### Orta Öncelikli Özellikler

#### 6. Proje İstatistikleri

- [x] Son açılma zamanı gösterimi
- [ ] Toplam çalışma süresi takibi
- [ ] En çok kullanılan IDE istatistiği
- [ ] Proje aktivite grafiği

#### 7. Proje Ayarları

- [x] Global ayarlar sayfası
- [x] ~~Tema seçimi (dark/light)~~ — kaldırıldı
- [ ] IDE path'leri özelleştirme
- [ ] Git config ayarları

#### 8. Proje Kategorileri ve Tag'ler

- [ ] Kategori yönetimi
- [ ] Tag ekleme/düzenleme
- [ ] Renk kodlu kategoriler
- [ ] Kategori bazlı filtreleme

#### 9. Proje Arşivleme

- [ ] Proje arşivleme özelliği
- [ ] Arşivlenen projeleri görüntüleme
- [ ] Arşivden geri yükleme

#### 10. Proje Şablonları

- [ ] Proje şablonu oluşturma
- [ ] Şablondan proje oluşturma
- [ ] Popüler şablonlar

---

### Düşük Öncelikli / Gelecek Özellikler

#### 11. Docker Entegrasyonu

- [ ] Dockerfile tespiti
- [ ] Docker compose desteği
- [ ] Container başlatma/durdurma

#### 12. Proje Bağımlılıkları

- [x] package.json dependencies analizi
- [ ] Eski/güvenlik açığı olan paketleri tespit
- [ ] Bağımlılık güncelleme önerileri

#### 13. Proje Dokümantasyonu

- [ ] README.md editörü
- [ ] Proje notları ekleme
- [ ] Changelog yönetimi

#### 14. Proje Paylaşımı

- [ ] Proje export/import
- [ ] Proje şablonu paylaşımı
- [ ] Team collaboration özellikleri

#### 15. Performans İyileştirmeleri

- [ ] Büyük projeler için lazy loading
- [ ] Virtual scrolling
- [ ] Cache mekanizması
- [ ] Background task'lar için worker threads

#### 16. Erişilebilirlik

- [x] Keyboard shortcuts
- [ ] Screen reader desteği
- [ ] High contrast mode

#### 17. Çoklu Dil Desteği

- [ ] i18n entegrasyonu
- [ ] Türkçe/İngilizce dil desteği
- [ ] Dil seçimi ayarı

#### 18. Proje Yedekleme

- [ ] Otomatik yedekleme
- [ ] Yedekten geri yükleme
- [ ] Cloud sync (opsiyonel)

---

## 🐛 Bilinen Hatalar / İyileştirmeler

- [x] Git status refresh mekanizması optimize edilmeli
- [x] Büyük klasörlerde stats hesaplama performansı iyileştirilmeli
- [ ] Modül tespit algoritması daha akıllı hale getirilmeli
- [x] Error handling iyileştirilmeli (daha kullanıcı dostu mesajlar)
- [x] Loading states daha iyi gösterilmeli

---

## 🔍 İnceleme Sonrası Yol Haritası (2026-12-06)

### Sprint 1 — Doğruluk (kritik hatalar)

- [x] Özel IDE başlatma: `launchIde` id'yi komut olarak çalıştırıyor → IDE komutunu ayarlardan çöz (`subl`, `studio` vb. de bozuk)
- [x] Windows'ta boşluklu yollar: `shell: true` kaldır, `.cmd` dosyalarını doğrudan çağır
- [x] macOS/Linux'ta modül yolu birleştirme hatası (`ProjectDetail.tsx` – sadece Windows'ta join ediliyor)
- [x] `App.tsx`'teki çift `<Toaster>` kaldır (toast'lar iki kez görünüyor)
- [x] `lastOpenedAt` kart/sağ tık/widget/tray açılışlarında da güncellensin; "Edited" etiketi → "Last opened"
- [x] `preload.js` `checkNodeModules` `modulePaths` parametresini iletsin
- [x] Paket kurulumu: sahte başarı yerine gerçek çıkış kodu + ilerleme/log
- [x] Git diff: staged (`--cached`) ve untracked dosyaları da göster
- [x] Global hata yakalayıcı yerine React Error Boundary + toast
- [x] Arşivleme: kategoriyi ezmek yerine `archived: boolean` alanı
- [x] Detached HEAD'de sahte "main" branch, `|` içeren commit mesajı, `git rev-parse` ile repo tespiti
- [x] Proje taşıma: `fs.cp` kullan, symlink desteği, `EXDEV` fallback, silmeden önce kopyayı doğrula
- [x] `alert()`/`confirm()` → toast + onay modalı; debug `console.log`'larını temizle
- [x] CI: Node 22, `type-check` → `tsc -b`, Vitest/jsdom güncelle, `electron/` tip kontrolüne dahil et

### Sprint 2 — Sağlamlık & Güvenlik & Performans

- [x] IPC argüman/sender doğrulaması
- [x] `openExternal` sadece `https:` kabul etsin; CSP ekle
- [x] Google Fonts ve Iconify'ı pakete göm (gerçek offline / local-first)
- [x] `project:getStats` asenkron + worker thread + cache, symlink döngüsü koruması
- [x] IDE algılama asenkron/paralel (`execSync` yerine)
- [x] Kart başına git process'i yerine toplu/önbellekli git durumu
- [x] Widget penceresini ilk kullanımda oluştur (lazy)
- [x] Main process'i derle (`electron-vite` veya `tsc` → `dist-electron/`)
- [x] macOS/Linux için tray ikonu (png/template image)

### Sprint 3 — Refaktör

- [x] `electron/main.ts`'i böl (`ipc/git.ts`, `ipc/project.ts`, `ipc/launch.ts`, `utils/path.ts`)
- [x] Ortak `runGit()` ve `normalizePath()` yardımcıları
- [ ] Ortak IPC tipleri (`shared/types.ts`)
- [x] `ProjectDetail.tsx`'i alt bileşenlere ayır
- [ ] Kalıcı veriyi main process'te JSON dosyasına taşı (localStorage yerine)
- [x] Tek ikon sistemine geç (Material Symbols / Iconify / lucide → bir tanesi)
- [x] Dokümanları senkronla (README sürüm rozeti, CHANGELOG, PRD teknoloji listesi)

### Tasarım / UX

- [x] Daha sade, premium görsel dil (yeni tasarım örneğine göre)
- [x] Kompakt kartlar: boş gradyan başlık yerine git durumu, branch, son commit
- [x] Liste görünümü (grid/list geçişi)
- [x] Tek arama girişi; platforma göre kısayol etiketi (Ctrl/⌘)
- [x] Tutarlı vurgu rengi (ana sayfa mavi / detay turuncu karmaşası)
- [x] README'yi markdown olarak render et
- [x] Yanıltıcı metinleri düzelt ("Active Development", "Initialize a new repository")
- [x] Light tema kaldırıldı (Graphite yalnızca koyu)
- [x] Sürükle-bırak ile proje ekleme
- [x] Klavye ile kart gezintisi (`Enter` aç, `Ctrl+Enter` terminal, `1-9` hızlı açma)
- [x] Kayıp klasör uyarısı + "yeniden bağla"

### Yeni Özellikler

#### Hızlı kazanımlar
- [x] Favoriler / sabitleme (filtre UI'da var, mantığı yok)
- [x] Dışa/içe aktarma (Ayarlar → Data); otomatik yedek henüz yok
- [ ] Klasör tarayıp toplu proje ekleme
- [x] Kartta git rozeti (dirty/clean, ahead/behind)
- [x] Proje notları

#### Orta vade
- [ ] Gömülü terminal / dev server log paneli (`node-pty` + `xterm.js`), çalışıyor/durdu durumu, port
- [ ] Workspace grupları (birden fazla projeyi tek tıkla aç)
- [x] Genişletilmiş tech detection (Flutter, .NET, Java/Gradle, PHP/Composer, Docker) + lockfile'dan paket yöneticisi seçimi
- [ ] Özelleştirilebilir global kısayollar, "açılışta başlat"
- [x] Otomatik güncelleme (`electron-updater` + GitHub Releases) — macOS için code signing gerekli

#### Uzun vade
- [ ] Basit git işlemleri (fetch/pull, branch değiştir, commit)
- [ ] Docker Compose başlat/durdur
- [ ] Aktivite istatistikleri (en çok açılan proje, IDE kullanımı)
- [ ] i18n (TR/EN)

---

## 📝 Notlar

- Proje şu anda localStorage kullanmıyor, her açılışta projeler sıfırlanıyor
- Modül sistemi çalışıyor ama modül bilgileri kalıcı değil
- Technology stack detection temel seviyede, daha fazla teknoloji desteği eklenebilir
- Git entegrasyonu read-only, commit yapma özelliği yok

---

## 🎯 Kısa Vadeli Hedefler (1-2 Hafta)

1. Placeholder butonların işlevselliğini tamamla
2. Veri kalıcılığı ekle (localStorage)
3. Search bar'ı işlevsel hale getir
4. Toast notification sistemi ekle
5. Modül düzenleme özelliği ekle

---

## 📅 Uzun Vadeli Hedefler (1-2 Ay)

1. Proje şablonları sistemi
2. Docker entegrasyonu
3. Proje istatistikleri ve analitik
4. Team collaboration özellikleri
5. Cloud sync desteği
