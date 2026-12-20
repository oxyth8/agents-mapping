/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /test/check.test.mjs
 * @tags #AgentsMapping #Tests
 * @desc Denetim: ayarlar, tanımsız değişken, plan dosyaları ve sınırı, kayıt satırı, hata notları, @path, kimlik bloğu,
 *       bütçe, gizli değer ve modül yönlendirmesi; şablonun kendisi denetimden geçer.
 */import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import {
    budgetWarnings, expiredUpdateLines, identityStyle, lessonErrors, moduleCrossReferenceErrors, moduleRoutingErrors, pathLineErrors, planErrors, planLimitWarning, retiringLessons,
    secretValueErrors, settingsErrors, updateLogErrors, variableErrors,
} from "../lib/check.mjs";
import { readSettings } from "../lib/settings.js";

const repo = path => readFileSync(new URL("../template/core/" + path, import.meta.url), "utf8");

test("Depodaki ayarlar geçerli; eksik ya da sayısız ayar yakalanır", () => {
    assert.deepEqual(settingsErrors(readFileSync(new URL("../template/settings.md", import.meta.url), "utf8")), []);
    const broken = settingsErrors("## Değişkenler\n- **ProjectName:** X\n\n## Kayıt\n- **Saklama:** yedi gün\n");
    assert.ok(broken.some(item => item.includes("Kayıt > Saklama")));
    assert.ok(broken.some(item => item.includes("Planlar > Sınır")));
    assert.ok(!broken.some(item => item.includes("ProjectName")));
});

test("Değişken: settings.md > Değişkenler'de olmayan {Ad} durdurur", () => {
    const variables = new Map([["ProjectName", "Sibercin"]]);
    assert.deepEqual(variableErrors("{ProjectName} projesi; `{…}` ve {küçük} sayılmaz.", "a.md", variables), []);
    assert.match(variableErrors("satır\n{Branch} dalı", "a.md", variables).join(), /a\.md:2: \{Branch\}/);
});

test("Plan: dosya adı ve içerik kuralları lib/plans.js'ten; sınır aşımında yalnız uygulanmış plan önerilir", () => {
    const open = "## Plan\n- **Durum:** Açık\n\n## Görevler\n1. İş.\n";
    const done = "## Plan\n- **Durum:** Uygulandı\n- **Uygulama:** 20.12.2026 06.00\n\n## Görevler\n1. İş.\n\n## Sonuç\n- Tamam.\n";
    assert.deepEqual(planErrors(open, ".agents/plans/P-001.md"), []);
    assert.match(planErrors(open, ".agents/plans/P-1.md").join(), /P-XXX/);
    assert.match(planErrors(open.replace("Açık", "Uygulandı"), ".agents/plans/P-001.md").join(), /Uygulama/);
    const plans = [["P-004", open], ["P-003", done], ["P-002", done], ["P-001", open]].map(([code, content]) => ({ path: `.agents/plans/${code}.md`, content }));
    assert.equal(planLimitWarning(plans, 4), null);
    assert.match(planLimitWarning(plans, 3), /P-002/);
    assert.match(planLimitWarning([plans[0], plans[3]], 1), /hepsi açık/);
});

test("update.md: her satır [P-XXX] ile biter, azalan sıra; süre settings.md'den", () => {
    const file = lines => ["<!-- DOSYA KİMLİK BİLGİLERİ", "-->", "", "## Güncellemeler", ...lines].join("\n");
    assert.deepEqual(updateLogErrors(file(["- 20.12.2026 05.00 - .agents - Kayıt - Yeni. [P-002]", "- 20.12.2026 03.00 - Website - Eski - Önceki. [P-001]"]), "u.md"), []);
    assert.deepEqual(updateLogErrors(file([]), "u.md"), []);
    assert.match(updateLogErrors(file(["- 20.12.2026 05.00 - .agents - Kayıt - Plansız."]), "u.md").join(), /\[P-XXX\]/);
    assert.match(updateLogErrors(file(["- 20.12.2026 05.00 - A - B - C. [P-01]"]), "u.md").join(), /biçiminde/);
    assert.match(updateLogErrors(file(["- 19.12.2026 05.00 - A - B - C. [P-001]", "- 20.12.2026 05.00 - A - B - C. [P-002]"]), "u.md").join(), /azalan/);
    assert.match(updateLogErrors("satır yok", "u.md").join(), /Güncellemeler/);
    assert.deepEqual(expiredUpdateLines(file(["- 20.12.2026 05.00 - A - B - C. [P-002]", "- 13.12.2026 05.00 - A - B - C. [P-001]"]), 7), [6]);
});

test("lessons.md: alan sırası, Hata Sayısı, kod sırası, P-XXX ve sınır; emeklilik eşiği plan sayısıyla", () => {
    const file = notes => ["<!-- DOSYA KİMLİK BİLGİLERİ", "-->", "", "## Notlar", "", ...notes].join("\n");
    const note = (code, plan = "P-040", extra = []) => [`## L-${code}`, "- **Problem:** p", `- **Hata Sayısı:** ${1 + extra.length}`, `- **Ne oldu:** ${plan}'de hata.`, ...extra, "- **Çözüm Kuralı:** k", ""];
    assert.deepEqual(lessonErrors(file([...note("01"), ...note("02", "P-050", ["- **Tekrar (P-052):** yine."])]), "l.md", 2), []);
    assert.match(lessonErrors(file(note("02")), "l.md", 2).join(), /L-01 olmalı/);
    assert.match(lessonErrors(file(note("01", "P-40")), "l.md", 2).join(), /P-XXX/);
    assert.match(lessonErrors(file([...note("01"), ...note("02"), ...note("03")]), "l.md", 2).join(), /sınır 2/);
    assert.deepEqual(retiringLessons(file([...note("01"), ...note("02", "P-050", ["- **Tekrar (P-052):** yine."])]), 60, 10).map(item => item.code), ["L-01"]);
});

test("@path, kimlik bloğu biçimi, boyut bütçesi ve gizli değer", () => {
    assert.deepEqual(pathLineErrors("<!-- DOSYA KİMLİK BİLGİLERİ\n@path /.agents/x.md\n-->", ".agents/x.md"), []);
    assert.match(pathLineErrors("<!-- DOSYA KİMLİK BİLGİLERİ\n@path /.agents/ai/x.md\n-->", ".agents/x.md").join(), /@path/);
    assert.equal(identityStyle("a.md", "<!-- DOSYA KİMLİK BİLGİLERİ\n@path /a.md\n-->"), "ok");
    assert.equal(identityStyle("a.md", "---\n# DOSYA KİMLİK BİLGİLERİ\n---"), "legacy");
    assert.equal(identityStyle("a.svelte", "<!--\n  DOSYA KİMLİK BİLGİLERİ\n-->"), "ok");
    assert.equal(identityStyle("a.svelte", "<script>\n/**\n * DOSYA KİMLİK BİLGİLERİ\n */"), "legacy");
    assert.equal(identityStyle("a.ts", "/**\n * DOSYA KİMLİK BİLGİLERİ\n */"), "ok");
    assert.equal(identityStyle("a.astro", "---\n/**\n * DOSYA KİMLİK BİLGİLERİ\n */\n---"), "ok");
    assert.equal(identityStyle("a.yaml", "# DOSYA KİMLİK BİLGİLERİ\n# @path /a.yaml"), "ok");
    assert.equal(identityStyle("a.yaml", "# --- # DOSYA KİMLİK BİLGİLERİ"), "legacy");
    assert.equal(identityStyle(".gitignore", "# DOSYA KİMLİK BİLGİLERİ"), "ok");
    assert.equal(identityStyle("a.jsonc", "// DOSYA KİMLİK BİLGİLERİ"), "ok");
    assert.equal(identityStyle("posts/a.md", "---\ntitle: Yazı\n---"), null);
    assert.equal(identityStyle("a.json", "{}"), null);
    const settings = readSettings("## Okuma\n- **router.md bütçesi:** 2 satır\n- **Modül bütçesi:** 1 satır\n");
    assert.deepEqual(budgetWarnings(settings, path => path.endsWith("router.md") || path.endsWith("git.md") ? "a\nb\nc" : "a", [".agents/modules/git.md", ".agents/modules/code.md"]),
        [".agents/router.md 3 satır, bütçe 2", ".agents/modules/git.md 3 satır, bütçe 1"]);
    assert.equal(secretValueErrors("token: ghp_" + "a".repeat(30), "x.md").length, 1);
    assert.equal(secretValueErrors("ad: GITHUB_READ_TOKEN (son tarih 01.01.2027)", "x.md").length, 0);
});

test("Modüller: her modül router.md'de yoluyla ve @ satırıyla anılır; @ satırı var olan modülü gösterir; modüller birbirine yol vermez", () => {
    assert.deepEqual(moduleRoutingErrors(repo(".agents/router.md"), readdirSync(new URL("../template/core/.agents/modules/", import.meta.url)).map(name => `.agents/modules/${name}`)), []);
    const router = "<!-- DOSYA KİMLİK BİLGİLERİ\n@path /.agents/router.md\n-->\n- **Git:** `modules/git.md`\n\n@modules/git.md\n@modules/yok.md\n";
    const errors = moduleRoutingErrors(router, [".agents/modules/git.md", ".agents/modules/code.md"]).join("\n");
    assert.match(errors, /modules\/code\.md için yönlendirme satırı yok/);
    assert.match(errors, /modules\/code\.md için @ satırı yok/);
    assert.match(errors, /@modules\/yok\.md var olan bir modülü göstermiyor/);
    assert.ok(!errors.includes("@path"), "kimlik alanları içe aktarma sayılmaz");
    const optional = "- **Kurulum (isteğe bağlı; yalnız kurulumda okunur):** `modules/setup.md`\n- **Git:** `modules/git.md`\n\n@modules/git.md\n";
    assert.deepEqual(moduleRoutingErrors(optional, [".agents/modules/git.md", ".agents/modules/setup.md"]), [], "isteğe bağlı modül @ satırı istemez");
    const modules = readdirSync(new URL("../template/core/.agents/modules/", import.meta.url)).map(name => ({ path: `.agents/modules/${name}`, content: repo(`.agents/modules/${name}`) }));
    assert.deepEqual(moduleCrossReferenceErrors(modules), [], "depodaki modüller birbirine yol vermez");
    const linked = [{ path: ".agents/modules/code.md", content: "@path /.agents/modules/code.md\n- **İlgili:** `modules/security.md`" }, { path: ".agents/modules/security.md", content: "- örnek `modules/x.md`" }];
    assert.match(moduleCrossReferenceErrors(linked).join(), /code\.md:2: modules\/security\.md yolu yazılmış/);
    assert.equal(moduleCrossReferenceErrors(linked).length, 1, "@path ve var olmayan örnek yol sayılmaz");
});
