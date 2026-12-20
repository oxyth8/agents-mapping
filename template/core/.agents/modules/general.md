<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/general.md
@tags #AI #Rules
@desc {ProjectName} AI sisteminin her konuya uygulanan genel kuralları.
-->

## Genel
- **Tek iş:** Her dosya, modül ve fonksiyon tek işi yapar; yeni konu yeni dosya olarak açılır.
- **Tekrar yok:** Her kural ve her mantık tek yerde durur; başka yerde tekrar yazılmaz.
- **Yönlendirme:** Yönlendirme yalnız `router.md`'dedir; modüller birbirine yol vermez.
- **Değişken:** Belgeler `settings.md > Değişkenler` değerlerini süslü parantez içinde adıyla yazar (ör. `{ProjectName}`).
- **Belge güncelliği:** Bir sistemi değiştiren iş, o sistemin belgesini aynı commit'te günceller.
- !ÖNEMLİ! **Kural koruması:** `AGENTS.md`, `CLAUDE.md`, `router.md`, `modules/` ve `settings.md` yalnız kullanıcının açık isteğiyle değişir; yapay zekâ bir işi kolaylaştırmak için kural, bütçe ya da sınırı kendiliğinden değiştirmez, gerekiyorsa önerir.
- **Çelişki:** Kaynaklar çelişirse kullanıcının son talimatı, sonra modüller, sonra `systems/` belgeleri esastır; çelişki kullanıcıya bildirilir.
- !ÖNEMLİ! **İstisna:** İstek `!ÖNEMLİ!` bir kurala aykırıysa ya da projenin mantığına, güvenliğine veya performansına belirgin zarar verecekse kullanıcı uyarılır ve açık onay istenir.
