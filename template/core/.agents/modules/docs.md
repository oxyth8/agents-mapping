<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/docs.md
@tags #AI #Docs
@desc `.agents` belgelerinin yazım biçimi.
-->

## Biçim
- **Kimlik bloğu:** Her belge kimlik bloğuyla başlar.
- **Başlıklar:** H1 yok; bölümler H2, büyük harfle başlar.
- **Maddeler:** Her kural ayrı madde, `- **Etiket:** değer`; alt kurallar dört boşluk girintili; paragraf yok.
- **Ölçülebilirlik:** "Yeterince" gibi belirsiz ifade yerine değer, ad ya da dosya yolu yazılır.
- **Kısalık:** Kural kısa maddedir; dosyalar `settings.md > Okuma` bütçesini aşmaz.
- **Yol:** Belgeler arası yol `.agents/` köküne göre kısaltılır (`modules/x.md`, `systems/<sistem>/x.md`).
- **Önem:** Çiğnenmesi zarar verecek kural `!ÖNEMLİ!` ile başlar; seyrek kullanılır.

## Sistem Belgesi
- **Yer:** `.agents/systems/<sistem>/<konu>.md`; bir plan ile açılır.
- **İçerik:** Yalnız o sisteme özel kurallar.
