<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/lessons.md
@tags #AI #Lessons
@desc Hata notlarının (`lessons.md`) biçimi ve yaşam döngüsü.
-->

## Hata Notları
- **Yer:** `.agents/lessons.md`; yapay zekâ gerçekten yaptığı hatayı aynı commit'te yazar, gizlemez.
- **Başlık:** `## L-01`; kodlar L-01'den boşluksuz sıralıdır, not silinince sonrakiler kayar.
- **Alanlar (bu sırayla):** `- **Problem:**` kısa ad · `- **Hata Sayısı:**` 1 + Tekrar sayısı · `- **Ne oldu:**` hangi planda (`P-XXX`) ne oldu · `- **Tekrar (P-XXX):**` isteğe bağlı, yinelenince · `- **Çözüm Kuralı:**` bundan sonra uyulacak kural
- **Sınır:** `settings.md > Hata Notları > Sınır`; doluysa son hatası en eski not taşınır ya da silinir.
- **Taşıma:** Hata Sayısı 3 olan not kuralıyla birlikte ilgili modüle ya da `systems/` belgesine taşınır ve silinir.
- **Emeklilik:** Son hatası `settings.md > Hata Notları > Emeklilik eşiği` kadar plan önce kalan not taşınır ya da silinir; `check:agents` uyarır.
