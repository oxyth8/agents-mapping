<!-- DOSYA KİMLİK BİLGİLERİ
@author Oxyth8
@path /.agents/modules/comments.md
@tags #AI #Comments
@desc Dosya kimlik bloğunun dosya türüne göre yorum biçimi ve alanları.
-->

## Biçim
- **Dosya türüne göre:**
    - `.md`, `.mdx`, `.html`, `.svelte`: `<!-- DOSYA KİMLİK BİLGİLERİ` … `-->`
    - `ts`, `js`, `mjs`, `cjs`, `css`, `styl`, `.astro` frontmatter'ı: `/**` … `*/`
    - `yaml`, `sh`, `py`, `.gitignore`, `.npmrc`, `_headers`, `_redirects`: her satır `# ` ile
    - `jsonc`: `//` satırları
    - JSON'a kimlik bloğu yazılmaz; yazı içeriklerinin YAML frontmatter'ı kural dışıdır.

## Alanlar
- **Sıra:** `@author`, `@path` (kökten gerçek yol), `@tags`, `@desc` (dosyanın ne olduğu, ne yaptığı); gerekirse `@AIMessage`.
- **`@AIMessage`:** Yalnız `@desc`'ten anlaşılmayan, dosyaya özel bir uyarı varsa yazılır.

## Denetim
- **check:agents:** Kimlik bloğu dosya türünün yorum biçiminde değilse derleme durur.
