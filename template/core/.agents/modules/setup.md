<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/setup.md
@tags #AI #Setup
@desc AI sisteminin (agents-mapping) bir projeye kurulumu ve güncellenmesi.
-->

## Kurulum
- **1. Ekle:** `pnpm add -D git+https://github.com/oxyth8/agents-mapping.git#vX.Y.Z` (sürüm sabit; `main` kullanılmaz).
- **2. Başlat:** `npx agents-mapping init`; çekirdeği kopyalar, proje katmanını boş şablonla açar, kancayı bağlar, `package.json`'a `check:agents` ve `prepare` ekler.
- **3. Ayarla:** `settings.md > Değişkenler` doldurulur; `project.md` ve `arch.md` yazılır. Kütüphane kopyasının yeri `package.json > agentsMapping.lib`'dir (varsayılan `.agents/lib`).
- **4. Derlemeye bağla:** `check:agents` projenin doğrulama komutuna eklenir.
- **5. Kontrol:** Modüllerde açık yazılan dal (`main`) ve doğrulama komutu (`pnpm build`) projeye uymuyorsa paket deposunda değiştirilir.

## Güncelleme
- **Sürüm:** `package.json`'daki `#vX.Y.Z` yükseltilir, `pnpm install` çalıştırılır; `prepare` `sync`'i çalıştırır.
- **Korunanlar:** `router.md > Projeye Özel`, `settings.md` değerleri ve proje katmanı (`project.md`, `arch.md`, `systems/`, `plans/`, `update.md`, `lessons.md`).
- **Yerel değişiklik:** Çekirdek dosya projede değiştirilmez; `check` farkı derlemede durdurur, değişiklik paket deposunda yapılır.
