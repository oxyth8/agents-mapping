<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/git.md
@tags #AI #Git
@desc Dal, commit, doğrulama ve push kuralları.
-->

## Git
- **Dal:** Yalnız `main`; kullanıcıdan habersiz branch, worktree ve PR açılmaz. Çekme `git pull --rebase` ile yapılır.
- **Commit:** Geri alınabilir; görev dışı dosyaya dokunulmaz.
- **Commit mesajı:** Yapay zekânın her commit'i bir planın sonucudur ve `P-XXX: kısa, net açıklama` biçimindedir (ör. `P-001: Bakım modu planlandığı gibi düzenlendi.`).
- **Kullanıcı commit'i:** Kullanıcının elle yaptığı değişiklik yalnız `o` mesajıyla commit'lenir; yapay zekâ `o` kullanmaz.
- **Kanca:** `.githooks/commit-msg` mesajı denetler; `pnpm install` bağlar. Kanca `--no-verify` ile atlanabilir; atlanmaz. `git revert` mesajı elle `P-XXX: …` yazılır.
- **İmza:** Zorunlu değildir.
- **Push:** Doğrulanan iş onay beklemeden `main`'e push edilir; önce `git fetch`, gerekirse rebase.
- !ÖNEMLİ! **Yıkıcı işlem:** Force push, push edilmiş geçmişi yeniden yazma ve yıkıcı Git işlemi yapılmaz.
