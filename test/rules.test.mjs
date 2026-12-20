/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /test/rules.test.mjs
 * @tags #AgentsMapping #Tests
 * @desc Plan ve ayar kuralları: P-XXX adı, Durum/Görevler/kapanış, kayıtsız uygulanmış plan, numara, sınır, kimlik bloğu
 *       ve settings.md okuyucusu.
 */import assert from "node:assert/strict";
import test from "node:test";

import { formatPlanCode, planNumber, planCode, planMeta, planIssues, unrecordedPlans, nextPlanNumber, planNumberAvailable, prunablePlans, normalizePlan, hasLegacyIdentity } from "../lib/plans.js";
import { readSettings, settingText, settingNumber, settingVariables } from "../lib/settings.js";

const body = (state = "Açık", tasks = "1. İş.", extra = "") => `## Plan\n- **Durum:** ${state}\n${extra}\n## Görevler\n${tasks}\n`;
const applied = (when = "20.12.2026 06.00", result = "- Yapıldı.") => body("Uygulandı", "1. İş.", `- **Uygulama:** ${when}\n`) + `\n## Sonuç\n${result}\n`;

test("Ad: yalnız üç ve daha fazla haneli P-XXX.md; kod biçimi", () => {
    assert.equal(formatPlanCode(1), "P-001");
    assert.equal(formatPlanCode(1000), "P-1000");
    assert.equal(planNumber("P-001.md"), 1);
    assert.equal(planNumber("P-1000.md"), 1000);
    for (const name of ["P-1.md", "P-01.md", "P-0001.md", "P-000.md", "p-001.md", "liste.md"]) assert.equal(planNumber(name), null, name);
    assert.equal(planCode("P-012.md"), "P-012");
});

test("Meta: başlık @desc'ten, Durum ve Devam notu", () => {
    assert.deepEqual(planMeta("P-009.md", "<!-- DOSYA KİMLİK BİLGİLERİ\n@desc Başlık\n-->\n" + body()), { code: "P-009", number: 9, title: "Başlık", status: "Açık", resume: false });
    assert.equal(planMeta("P-009.md", body() + "\n## Sonuç\n- **Devam:** 3. maddede kalındı.\n").resume, true);
    assert.deepEqual(planMeta("P-009.md", "boş"), { code: "P-009", number: 9, title: "(başlıksız)", status: "Okunamadı", resume: false });
});

test("Denetim: Durum, Görevler, @path ve uygulanan planın kapanışı", () => {
    assert.deepEqual(planIssues("P-001.md", body()), []);
    assert.deepEqual(planIssues("P-001.md", applied()), []);
    assert.match(planIssues("P-1.md", body())[0].message, /P-XXX/);
    assert.match(planIssues("P-001.md", body("Bitti")).map(issue => issue.message).join(), /Durum yalnız/);
    assert.match(planIssues("P-001.md", body("Açık", "")).map(issue => issue.message).join(), /en az bir madde/);
    assert.match(planIssues("P-001.md", "@path /.agents/plans/P-002.md\n" + body()).map(issue => issue.message).join(), /@path/);
    assert.match(planIssues("P-001.md", body("Uygulandı") + "\n## Sonuç\n- x\n").map(issue => issue.message).join(), /Uygulama/);
    assert.match(planIssues("P-001.md", applied("20.12.2026 06.00", "")).map(issue => issue.message).join(), /Sonuç bölümü boş/);
});

test("Kayıtsız uygulanmış plan: yalnız saklama süresi içindeki uygulamalar aranır", () => {
    const plans = [{ name: "P-001.md", content: applied("20.12.2026 06.00") }, { name: "P-002.md", content: applied("01.12.2026 06.00") }, { name: "P-003.md", content: body() }];
    const today = new Date("2026-12-21T09:00:00Z");
    assert.deepEqual(unrecordedPlans(plans, "", 7, today), ["P-001"]);
    assert.deepEqual(unrecordedPlans(plans, "- 20.12.2026 06.01 - @ - Tür - Cümle. [P-001]", 7, today), []);
    assert.deepEqual(unrecordedPlans(plans, "", null, today), []);
});

test("Numara: sıradaki = dosyalar ve kayıtlardaki en büyük + 1; var olan ve eski numara kullanılamaz", () => {
    const update = "- 20.12.2026 06.00 - @ - Tür - Cümle. [P-004]\n";
    assert.equal(nextPlanNumber(["P-005.md", "P-002.md"], update), 6);
    assert.equal(nextPlanNumber([], ""), 1);
    assert.equal(planNumberAvailable(6, ["P-005.md"], update), true);
    assert.equal(planNumberAvailable(5, ["P-005.md"], update), false);
    assert.equal(planNumberAvailable(3, ["P-005.md"], update), false, "kayıtta geçen eski numara yeniden kullanılmaz");
    assert.equal(planNumberAvailable(0, [], ""), false);
});

test("Sınır: yalnız Uygulandı planlar, en küçük numaradan; açık plan silinmez", () => {
    const plan = (n, open) => ({ name: formatPlanCode(n) + ".md", content: open ? body() : applied() });
    const plans = [plan(4, true), plan(3, false), plan(2, false), plan(1, true)];
    assert.deepEqual(prunablePlans(plans, 4), []);
    assert.deepEqual(prunablePlans(plans, 3), ["P-002.md"]);
    assert.deepEqual(prunablePlans(plans, 1), ["P-002.md", "P-003.md"]);
});

test("Kimlik bloğu: yeni biçimde yazılır; @path düzelir, @desc korunur ya da değişir; eski (---) biçim tanınır", () => {
    const fresh = normalizePlan("\uFEFF" + body().replace(/\n/g, "\r\n"), 2, "Oxyth8", "Yeni özellik");
    assert.ok(fresh.startsWith("<!-- DOSYA KİMLİK BİLGİLERİ\n@author Oxyth8\n@path /.agents/plans/P-002.md\n@tags #AI #Plan\n@desc Yeni özellik\n-->\n\n## Plan\n"));
    assert.deepEqual(planIssues("P-002.md", fresh), []);
    const existing = "<!-- DOSYA KİMLİK BİLGİLERİ\n@author A\n@path /.agents/plans/P-001.md\n@tags #AI #Plan\n@desc Eski başlık\n-->\n\n" + body();
    const moved = normalizePlan(existing, 3, "B", "");
    assert.ok(moved.startsWith("<!-- DOSYA KİMLİK BİLGİLERİ\n@author A\n@path /.agents/plans/P-003.md\n"));
    assert.match(moved, /^@desc Eski başlık$/m);
    assert.equal(normalizePlan(moved, 3, "B", ""), moved, "tekrar uygulamak değiştirmez");
    assert.match(normalizePlan(moved, 3, "B", "Yeni"), /^@desc Yeni$/m);
    assert.equal(hasLegacyIdentity("---\n# DOSYA KİMLİK BİLGİLERİ\n@desc x\n---\n"), true);
    assert.equal(hasLegacyIdentity("\uFEFF---\r\n# DOSYA KİMLİK BİLGİLERİ\r\n"), true);
    assert.equal(hasLegacyIdentity(existing), false);
    assert.equal(hasLegacyIdentity(body()), false);
});

test("settings.md: kategori > anahtar, sayısal değer, değişkenler ve eksik ayar hatası", () => {
    const settings = readSettings("<!-- x -->\n\n## Değişkenler\n- **ProjectName:** Deneme\n\n## Kayıt\n- **Saklama:** 7 gün\n- **Bozuk:** yedi\n");
    assert.equal(settingText(settings, "Değişkenler > ProjectName"), "Deneme");
    assert.equal(settingNumber(settings, "Kayıt > Saklama"), 7);
    assert.equal(settingNumber(settings, "Kayıt > Bozuk"), null);
    assert.equal(settingNumber(settings, "Yok > Yok"), null);
    assert.deepEqual([...settingVariables(settings)], [["ProjectName", "Deneme"]]);
    assert.throws(() => settingText(settings, "Planlar > Sınır"), /Planlar > Sınır eksik/);
});
