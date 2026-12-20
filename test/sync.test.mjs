/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /test/sync.test.mjs
 * @tags #AgentsMapping #Tests
 * @desc init ve sync: boş projeye kurulum, denetimden geçme, Projeye Özel bölümü ve settings.md değerlerinin korunması,
 *       eksik ayar anahtarının eklenmesi, pakette olmayan modülün silinmesi, kütüphane yeri ve yerel değişiklik denetimi.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { coreDriftErrors, run } from "../lib/check.mjs";
import { mergeRouter, mergeSettings, sync } from "../lib/sync.mjs";

/** Boş Git deposu ve package.json'lu geçici proje. */
function project(manifest = { name: "deneme", private: true }) {
    const root = mkdtempSync(join(tmpdir(), "agents-mapping-"));
    execFileSync("git", ["init", "-q"], { cwd: root });
    writeFileSync(join(root, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
    return root;
}
const read = (root, path) => readFileSync(join(root, path), "utf8");
const quiet = fn => { const log = console.log, warn = console.warn, error = console.error; console.log = console.warn = console.error = () => {}; try { return fn(); } finally { Object.assign(console, { log, warn, error }); } };

test("init: çekirdek, proje katmanı, kanca ve betikler kurulur; proje denetimden geçer", () => {
    const root = project();
    const changed = sync(root, { init: true });
    for (const path of ["AGENTS.md", "CLAUDE.md", ".agents/router.md", ".agents/modules/plans.md", ".agents/settings.md", ".agents/project.md", ".agents/arch.md", ".agents/lessons.md", ".agents/update.md", ".agents/lib/plans.js", ".githooks/commit-msg"])
        assert.ok(existsSync(join(root, path)), path);
    assert.ok(changed.includes("package.json"));
    const manifest = JSON.parse(read(root, "package.json"));
    assert.equal(manifest.scripts["check:agents"], "agents-mapping check");
    assert.equal(manifest.scripts.prepare, "agents-mapping sync");
    assert.equal(execFileSync("git", ["config", "core.hooksPath"], { cwd: root, encoding: "utf8" }).trim(), ".githooks");
    assert.match(read(root, ".agents/lib/plans.js"), /^ \* @path \/\.agents\/lib\/plans\.js$/m);
    assert.equal(quiet(() => run(root)), 0);
    assert.deepEqual(sync(root), [], "ikinci sync bir şey değiştirmez");
});

test("sync: Projeye Özel, settings değerleri ve proje katmanı korunur; eksik anahtar eklenir, fazla modül silinir", () => {
    const root = project();
    sync(root, { init: true });
    const router = read(root, ".agents/router.md").replace("## Projeye Özel\n", "## Projeye Özel\n- **Panel:** `arch.md > Admin`\n");
    writeFileSync(join(root, ".agents/router.md"), router);
    writeFileSync(join(root, ".agents/settings.md"), read(root, ".agents/settings.md").replace("- **ProjectName:** Proje", "- **ProjectName:** Sibercin").replace("- **Saklama:** 3 gün\n", ""));
    writeFileSync(join(root, ".agents/project.md"), "<!-- DOSYA KİMLİK BİLGİLERİ\n@path /.agents/project.md\n-->\n\n## Proje\n- **Ne:** Deneme\n");
    writeFileSync(join(root, ".agents/modules/fazla.md"), "x");
    const changed = sync(root);
    assert.match(read(root, ".agents/router.md"), /- \*\*Panel:\*\* `arch\.md > Admin`/);
    assert.match(read(root, ".agents/settings.md"), /ProjectName:\*\* Sibercin/);
    assert.match(read(root, ".agents/settings.md"), /## Kayıt\n- \*\*Saklama:\*\* 3 gün/);
    assert.match(read(root, ".agents/project.md"), /Deneme/);
    assert.ok(!existsSync(join(root, ".agents/modules/fazla.md")));
    assert.ok(changed.includes(".agents/modules/fazla.md (silindi)"));
});

test("Yerel değişiklik: çekirdek modül ya da kütüphane kopyası değişirse check durur, sync düzeltir", () => {
    const root = project({ name: "x", agentsMapping: { lib: "src/agents/lib" } });
    sync(root, { init: true });
    assert.ok(existsSync(join(root, "src/agents/lib/settings.js")), "kütüphane package.json'daki yere kopyalanır");
    assert.deepEqual(coreDriftErrors(root), []);
    writeFileSync(join(root, ".agents/modules/code.md"), read(root, ".agents/modules/code.md") + "- **Yerel:** kural\n");
    writeFileSync(join(root, "src/agents/lib/plans.js"), read(root, "src/agents/lib/plans.js") + "\n// değişti\n");
    const errors = coreDriftErrors(root).join("\n");
    assert.match(errors, /\.agents\/modules\/code\.md: paketteki çekirdekten farklı/);
    assert.match(errors, /src\/agents\/lib\/plans\.js: paketteki çekirdekten farklı/);
    assert.equal(quiet(() => run(root)), 1);
    sync(root);
    assert.deepEqual(coreDriftErrors(root), []);
});

test("Birleştirme yardımcıları: router bölümü ve settings anahtarı", () => {
    const template = "## Modüller\n- a\n\n## Projeye Özel\n- **Varsayılan:** x\n\n@modules/a.md\n";
    assert.equal(mergeRouter(template, null), template);
    assert.equal(mergeRouter(template, "## Projeye Özel\n- **Benim:** y\n- **İkinci:** z\n\n@eski"), "## Modüller\n- a\n\n## Projeye Özel\n- **Benim:** y\n- **İkinci:** z\n\n@modules/a.md\n");
    assert.equal(mergeSettings("## A\n- **x:** 1\n- **y:** 2\n\n## B\n- **z:** 3\n", "## A\n- **x:** 9\n"), "## A\n- **x:** 9\n- **y:** 2\n\n## B\n- **z:** 3\n");
});
