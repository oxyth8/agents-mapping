<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/plans.md
@tags #AI #Plans
@desc Plan dosyalarının yeri, numarası, biçimi, sınırı ve akışı.
-->

## Dosya
- **Yer:** `.agents/plans/P-XXX.md`; klasörde yalnız plan dosyaları bulunur.
- **Numara:** Üç haneli (`P-001`), 999'dan sonra dört hane. Yeni plan, plan dosyaları ve `update.md`'deki en büyük numaranın bir fazlasını alır; numara yeniden kullanılmaz.
- **Çakışma:** Push'tan önce rebase sonrası numara yeniden hesaplanır; aynı numara başka planla gelmişse yeni plan bir sonraki numaraya taşınır (dosya adı, `@path`, commit mesajı ve `update.md` satırı birlikte).
- **Biçim:**
    - Kimlik bloğu; `@desc` planın tek cümlelik amacıdır.
    - `## Plan`: `- **Durum:** Açık | Uygulandı`, `- **Tarih:** GG.AA.YYYY SS.DD` (açılış), uygulanınca `- **Uygulama:** GG.AA.YYYY SS.DD`
    - `## Görevler`: Numaralı maddeler, her biri tek iş
    - `## Sonuç`: Yapılanlar, açık kalanlar, çalıştırılamayan testler
- **Sınır:** `settings.md > Planlar > Sınır`. Yeni plan sınırı aşarsa Durumu Uygulandı olan en eski plan aynı commit'te silinir; açık plan silinmez, hepsi açıksa kullanıcı uyarılır.

## Akış
- **Kim açar:** Kullanıcı (dosyayı push ederek ya da projede varsa panelden) veya kullanıcının talimatıyla yapay zekâ.
- **Oluştur:** "… için plan oluştur" → plan yazılır, Durum Açık, kod değişmez; commit `P-XXX: Plan oluşturuldu.`
- **Ekle:** "P-XXX'e ekle" → Görevler'e madde eklenir; uygulanmış plana eklenmez, yeni plan açılır.
- **Uygula:** "P-XXX uygula" →
    1. Yalnız Görevler uygulanır; plan dışı değişiklik yapılmaz.
    2. Uygularken çıkan belirsizlik uygulanmaz, Sonuç'a yazılır.
    3. Durum Uygulandı, Uygulama saati, Sonuç ve `update.md` satırı yazılır.
    4. Doğrulanır, commit'lenir, push edilir; sonuç raporlanır.
- **Plansız iş:** Önce küçük bir plan açılır ve aynı commit'te uygulanır.
- **Yarım kalırsa:** Sonuç'a `- **Devam:** nerede kalındı; sıradaki adım` yazılır, Durum Açık kalır; yeni oturum oradan sürer.

## Denetim
- **check:agents:** Dosya adı, Durum, Görevler, `@path`; uygulanan planda boş Sonuç ve eksik Uygulama saati; Uygulama saati saklama süresi içindeyse `update.md` satırı.
