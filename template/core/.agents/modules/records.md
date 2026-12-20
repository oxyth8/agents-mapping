<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/records.md
@tags #AI #Records
@desc İş kaydının (`update.md`) biçimi ve saklama süresi.
-->

## Kayıt
- **Yer:** `.agents/update.md`; en yeni en üstte.
- **Satır:** `- GG.AA.YYYY SS.DD - Alan - Tür - Tek cümle [P-XXX]`; her satır bir plana bağlıdır.
- **Alan:** Değişen yerin proje alan adı; kökteki klasör adı olduğu gibi, kökteki dosya `@`; birden çoğu ` && ` ile.
- **Tür:** Değişen sistem ya da bileşen adları, virgülle; eylem yazılmaz.
- **Sıklık:** Her plan uygulaması için en üste tek satır; ara commit'ler satır eklemez.
- **Saat:** `TZ=Europe/Istanbul date` çıktısından alınır, tahmin edilmez.
- **Saklama:** `settings.md > Kayıt > Saklama`; süreyi aşan satırlar sonraki kayıtta silinir, geçmiş Git'te kalır.
- **Denetim:** `check:agents` satır biçimini, plan bağını ve azalan saat sırasını denetler; süresi dolan satırı uyarır.
