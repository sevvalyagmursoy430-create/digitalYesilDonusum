# DIGI-GREEN-YW · Web Sitesi

**Erasmus+ KA153-YOU · Gençlik Çalışanlarının Hareketliliği**  
**Proje No:** `2026-1-TR01-KA153-YOU-000396463`  
**Koordinatör:** Samsun Üniversitesi

Gençlik çalışmalarında yapay zekânın etik, kapsayıcı ve çevreye duyarlı kullanımını destekleyen **DIGI-GREEN-YW** projesinin çift dilli (TR / EN), düşük karbonlu ve responsive ön yüz web uygulamasıdır.

## Teknolojiler

- **HTML5** (Semantik bölüm yapısı ve erişilebilirlik)
- **CSS3** (Özel tasarım sistemi değişkenleri, yumuşak kart estetiği, Eko-Mod ve responsive medya sorguları)
- **Bootstrap 5.3.9** (Yerel dağıtım: `assets/css/bootstrap-5.3.9-dist/`)
- **Vanilla JavaScript (ES6+)** (Veri/metin ayrıştırması, TR/EN geçişi, interaktif harita, takvim, filtreleme ve Bootstrap modal yönetimi)

## Klasör Yapısı

```text
digitalYesilDonusum/
├── index.html                  # Ana sayfa ve Bootstrap 5.3.9 düzeni
├── README.md                   # Proje dokümantasyonu
└── assets/
    ├── css/
    │   ├── bootstrap-5.3.9-dist/
    │   └── style.css           # Özel CSS3 tasarım ve responsive kurallar
    ├── js/
    │   ├── texts.js            # Tüm TR/EN metinler, ortaklar, ekip ve haber verileri
    │   └── script.js           # Durum yönetimi, DOM render ve etkileşim mantığı
    ├── logos/                  # DIGI-GREEN-YW logosu, TR/EN AB bayrağı ve ortak logoları
    └── img/                    # Proje görselleri, haber ve galeri varlıkları
```

## Güncelleme Notları

- Metin veya haber ekleme/güncelleme işlemleri yalnızca `assets/js/texts.js` dosyası üzerinden yapılır.
- Yeni katılımcı fotoğrafları KVKK/GDPR onayı alındıktan sonra `assets/img/` klasörüne eklenip `texts.js` içindeki ilgili alanlara bağlanabilir.
