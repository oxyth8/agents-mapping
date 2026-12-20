<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/session.md
@tags #AI #Session
@desc Oturum açılışı, okuma kademeleri ve oturum hafızası.
-->

## Açılış
- **Ne zaman:** İlk mesaj projeyi ya da AI sistemini analiz etmeyi isterse.
- **Okuma:** `Okuma > Her oturum` dosyaları ve planların Durum ile `@desc` satırları.
- **Cevap:** Başka hiçbir şey eklenmeden tam olarak şu üç satır:
    - `Son yapılan görev: P-XXX` (Durumu Uygulandı olan en büyük numara; yoksa `Yok`)
    - `Açık görev: P-XXX (Başlık)` (birden çoksa virgülle; Devam notu olan planın yanına `(yarım kaldı)`; yoksa `Yok`)
    - `Sıradaki görev numarası: P-XXX`
- **Uyarı:** Açılışta görülen bir sorun (biçimi bozuk plan, kaydı eksik uygulanmış plan, kurallarla çelişen durum) varsa üç satırın altına tek bir `Uyarı: …` satırı eklenir; sorun yoksa eklenmez.

## Okuma
- **Her oturum:** `AGENTS.md`'nin `@` satırları: `router.md` ve içe aktardığı modüller, `settings.md`, `project.md`, `lessons.md`.
- **İşe göre:** Uygulanacak plan ve `router.md > Projeye Özel` belgelerinden işin ilgilendirdiği bölümler.
- **Okunmaz:** `update.md`'nin eski satırları ve uygulanmış eski planlar.
- **İsteğe bağlı modül:** `router.md`'de "isteğe bağlı" diye işaretli, `@` satırı olmayan modül yalnız konusu gelince okunur.
- **Yükleme:** `@` ile başlayan satır, açılışta okunacak dosyanın yoludur; okunan dosyadaki `@` satırları da okunur. Claude Code bunları kendisi yükler; başka yapay zekâ aynı dosyaları aynı sırayla kendisi okur. Sonuç her yapay zekâda aynıdır.

## Hafıza
- **Tekrar okuma yok:** Bir kez okunan dosya oturumda değişmedikçe tekrar okunmaz; değişiklik `git pull` ve `git log` ile anlaşılır.
- **Özet:** Bağlam özetlendiyse yalnız `router.md` ve modülleri yeniden okunur.
