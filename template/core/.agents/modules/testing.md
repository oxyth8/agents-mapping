<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/testing.md
@tags #AI #Testing
@desc Test ve doğrulama kuralları.
-->

## Test
- **Ne zaman:** Davranış değiştiren iş testle gelir; hata düzeltmesinde önce hatayı yakalayan test yazılır.
- **Kapsam:** Test kenar durumu ve hata yolunu da sınar; yalnız başarılı yolu değil.

## Doğrulama
- **Push öncesi:** `pnpm build` hatasız biter.
- **Görünüm:** Görünümü etkileyen değişiklikte tarayıcıda bakılır.
- !ÖNEMLİ! **Dürüstlük:** Çalıştırılmayan test başarılı bildirilmez; çalıştırılamayan adım nedeniyle raporda yazılır.
