/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /lib/sync.mjs
 * @tags #AgentsMapping #Sync
 * @desc Çekirdeği projeye yazar (`sync`) ve ilk kurulumu yapar (`init`). Çekirdek: `template/core/` dosyaları, kütüphane
 *       kopyası ve `settings.md`'nin eksik anahtarları. `router.md > Projeye Özel` bölümü, `settings.md` değerleri ve
 *       proje katmanı korunur. Beklenen çekirdek içeriği `check` de buradan alır (yerel değişiklik denetimi).
 */
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
export const ROUTER = ".agents/router.md", SETTINGS = ".agents/settings.md", MODULE_DIR = ".agents/modules/";
export const PROJECT_SECTION = "## Projeye Özel";
export const DEFAULT_LIB = ".agents/lib";
/** Projeye kopyalanan kütüphane dosyaları. */
export const LIB_FILES = ["plans.js", "plans.d.ts", "settings.js", "settings.d.ts"];
const EXECUTABLE = new Set([".githooks/commit-msg"]);

const read = path => readFileSync(path, "utf8").replace(/\r\n?/g, "\n");
const normalizeSlashes = path => path.split("\\").join("/");

/** Klasördeki bütün dosyaların göreli yolları. */
function walk(dir, base = dir) {
    return readdirSync(dir).flatMap(name => {
        const full = join(dir, name);
        return statSync(full).isDirectory() ? walk(full, base) : [normalizeSlashes(relative(base, full))];
    }).sort();
}

/** Projenin `package.json > agentsMapping.lib` ayarı (kütüphane kopyasının yeri). */
export function libDir(root) {
    const path = join(root, "package.json");
    const value = existsSync(path) ? JSON.parse(read(path)).agentsMapping?.lib : undefined;
    return normalizeSlashes(String(value || DEFAULT_LIB)).replace(/^\.?\/+|\/+$/g, "");
}

/** Kimlik bloğundaki `@path` satırını gerçek yola çevirir (kopya dosyalar için). */
export const withPath = (content, path) => content.replace(/^(\s*\*?\s*)@path .*$/m, `$1@path /${path}`);

/** `## Projeye Özel` bölümü (başlık hariç, sonraki H2'ye ya da ilk `@` satırına kadar); yoksa null. */
export function projectSection(text) {
    const lines = text.split("\n"), start = lines.indexOf(PROJECT_SECTION);
    if (start < 0) return null;
    let end = start + 1;
    while (end < lines.length && !lines[end].startsWith("## ") && !lines[end].startsWith("@")) end++;
    return lines.slice(start + 1, end);
}

/** Şablon router'ına projenin `Projeye Özel` bölümünü yerleştirir. */
export function mergeRouter(template, current) {
    const own = current === null ? null : projectSection(current);
    if (own === null) return template;
    const lines = template.split("\n"), start = lines.indexOf(PROJECT_SECTION);
    const section = projectSection(template);
    return [...lines.slice(0, start + 1), ...own, ...lines.slice(start + 1 + section.length)].join("\n");
}

/** `## Kategori` → `- **Anahtar:**` satırları. */
function settingEntries(text) {
    const entries = [];
    let category = null;
    for (const line of text.split("\n")) {
        const heading = /^## (.+)$/.exec(line);
        if (heading) { category = heading[1].trim(); continue; }
        const entry = /^- \*\*([^:*]+):\*\* /.exec(line);
        if (entry && category) entries.push({ category, key: entry[1].trim(), line });
    }
    return entries;
}

/** Projenin `settings.md`'sine şablondaki eksik anahtarları ekler; var olan değerlere dokunmaz. */
export function mergeSettings(template, current) {
    if (current === null) return template;
    const have = new Set(settingEntries(current).map(entry => entry.category + " > " + entry.key));
    let lines = current.replace(/\n+$/, "").split("\n");
    for (const entry of settingEntries(template)) {
        if (have.has(entry.category + " > " + entry.key)) continue;
        const heading = lines.indexOf("## " + entry.category);
        if (heading < 0) { lines.push("", "## " + entry.category, entry.line); continue; }
        let end = heading + 1;
        while (end < lines.length && !lines[end].startsWith("## ")) end++;
        while (end > heading + 1 && lines[end - 1] === "") end--;
        lines = [...lines.slice(0, end), entry.line, ...lines.slice(end)];
    }
    return lines.join("\n") + "\n";
}

/** Projede olması gereken çekirdek içerik: göreli yol → içerik. */
export function expectedCore(root) {
    const files = new Map();
    const core = join(PACKAGE_DIR, "template", "core");
    for (const path of walk(core)) files.set(path, read(join(core, path)));
    const currentRouter = existsSync(join(root, ROUTER)) ? read(join(root, ROUTER)) : null;
    files.set(ROUTER, mergeRouter(files.get(ROUTER), currentRouter));
    const lib = libDir(root);
    for (const name of LIB_FILES) files.set(`${lib}/${name}`, withPath(read(join(PACKAGE_DIR, "lib", name)), `${lib}/${name}`));
    return files;
}

/** Şablonda olmayan, projeden silinecek modüller. */
export function extraModules(root, expected) {
    const dir = join(root, MODULE_DIR);
    if (!existsSync(dir)) return [];
    return readdirSync(dir).map(name => MODULE_DIR + name).filter(path => !expected.has(path));
}

const write = (root, path, content) => {
    const full = join(root, path);
    if (existsSync(full) && read(full) === content) return false;
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
    if (EXECUTABLE.has(path)) chmodSync(full, 0o755);
    return true;
};

/** Çekirdeği yazar; `init` ise proje katmanını eksikse açar ve `package.json` betiklerini ekler. Değişen yolları döndürür. */
export function sync(root, { init = false } = {}) {
    const changed = [];
    const expected = expectedCore(root);
    for (const [path, content] of expected) if (write(root, path, content)) changed.push(path);
    for (const path of extraModules(root, expected)) { rmSync(join(root, path)); changed.push(path + " (silindi)"); }
    const settingsPath = join(root, SETTINGS);
    const settings = mergeSettings(read(join(PACKAGE_DIR, "template", "settings.md")), existsSync(settingsPath) ? read(settingsPath) : null);
    if (write(root, SETTINGS, settings)) changed.push(SETTINGS);
    if (init) {
        const project = join(PACKAGE_DIR, "template", "project");
        for (const path of walk(project)) if (!existsSync(join(root, path)) && write(root, path, read(join(project, path)))) changed.push(path);
        const manifestPath = join(root, "package.json");
        if (existsSync(manifestPath)) {
            const manifest = JSON.parse(read(manifestPath));
            manifest.scripts = { ...manifest.scripts };
            manifest.scripts["check:agents"] ??= "agents-mapping check";
            manifest.scripts.prepare ??= "agents-mapping sync";
            const text = JSON.stringify(manifest, null, 2) + "\n";
            if (write(root, "package.json", text)) changed.push("package.json");
        }
    }
    try { execFileSync("git", ["config", "core.hooksPath", ".githooks"], { cwd: root, stdio: "ignore" }); } catch { /* Git deposu değilse kanca bağlanmaz. */ }
    return changed;
}
