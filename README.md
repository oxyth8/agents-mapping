<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /README.md
@tags #AgentsMapping #Docs
@desc agents-mapping: plan tabanlı, taşınabilir AI çalışma sistemi; kurulum, komutlar ve güncelleme.
-->

# agents-mapping

Yapay zekâ ile proje geliştirmek için plan tabanlı, taşınabilir bir çalışma sistemi. Kurallar tek yerde yazılır, her projeye aynı şekilde kurulur ve sürümle senkron tutulur.

> **English:** A portable, plan-driven working system for AI coding agents (Claude Code and others). Rules live in small single-purpose modules, a router loads them, every change is tied to a plan (`P-001`), and `agents-mapping sync` keeps the core identical across projects while project-specific files stay untouched. Documentation is in Turkish.

## Nasıl çalışır
- **Plan:** Her iş bir plana bağlıdır (`.agents/plans/P-001.md`). Kullanıcı "P-001 uygula" der, yapay zekâ uygular, doğrular, commit'ler ve kısa rapor verir.
- **Yönlendirici:** `AGENTS.md` → `.agents/router.md` → `.agents/modules/*.md`. Claude Code `@` satırlarını oturum başında kendisi yükler; diğer yapay zekâlar aynı dosyaları aynı sırayla okur.
- **Modüller:** Her biri tek konu: oturum, iletişim, planlar, Git, dağıtım, kayıt, hata notları, belge biçimi, kimlik bloğu, kod, güvenlik, test, kurulum.
- **Ayarlar:** `.agents/settings.md` yalnız değer taşır (`ProjectName`, plan sınırı, kayıt saklama süresi, bütçeler).
- **Denetim:** `agents-mapping check` planları, kayıtları, notları, yönlendirmeyi, kimlik bloklarını, gizli değerleri ve çekirdeğin paketle aynı olduğunu denetler.

## Katmanlar
| Katman | Dosyalar | Sync |
|---|---|---|
| Çekirdek | `AGENTS.md`, `CLAUDE.md`, `.agents/router.md`, `.agents/modules/`, `.githooks/commit-msg`, kütüphane kopyası | Her sync'te paketle aynı yapılır |
| Ayarlar | `.agents/settings.md` | Değerler korunur, yalnız eksik anahtar eklenir |
| Projeye özel | `router.md > Projeye Özel`, `project.md`, `arch.md`, `systems/`, `plans/`, `update.md`, `lessons.md` | Dokunulmaz (`init` eksikse boş şablon açar) |

## Kurulum
```sh
pnpm add -D git+https://github.com/oxyth8/agents-mapping.git#v1.0.0
npx agents-mapping init
```
- `init`, `package.json`'a `check:agents` ve `prepare` (`agents-mapping sync`) ekler; `pnpm install` her seferinde çekirdeği eşitler.
- Kütüphane kopyasının yeri `package.json > agentsMapping.lib` ile seçilir (varsayılan `.agents/lib`).
- `check:agents` projenin doğrulama komutuna eklenir.

## Komutlar
| Komut | İş |
|---|---|
| `agents-mapping init` | İlk kurulum: çekirdek, boş proje katmanı, kanca, betikler |
| `agents-mapping sync` | Çekirdeği paketle aynı yapar; projeye özel olanı korur |
| `agents-mapping check` | Denetim; hata varsa 1 ile çıkar |

## Güncelleme
- `package.json`'daki sürüm etiketini yükselt (`#v1.1.0`), `pnpm install` çalıştır.
- Çekirdek projede elle değiştirilmez; `check` farkı yakalar. Kural değişikliği bu depoda yapılır, yeni sürüm etiketlenir.

## Lisans
MIT
