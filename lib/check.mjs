/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /lib/check.mjs
 * @tags #AgentsMapping #Validation
 * @desc AI sistemi denetimi (`check`): zorunlu belgeler ve ayarlar, tanımsız `{Değişken}`, plan dosyaları ve kapanışları,
 *       kayıt satırları, hata notları, modül yönlendirmesi, `.agents` belgelerinin `@path` satırı, kimlik bloğu biçimi,
 *       gizli değerler ve çekirdeğin paketle birebir aynı olması derlemeyi durdurur. Plan sınırı, süresi dolan kayıt,
 *       emekliye ayrılabilecek not ve boyut bütçesi yalnız uyarılır.
 */import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { join } from "node:path";
import { PLAN_DIR, planIssues, planNumbersIn, prunablePlans, unrecordedPlans } from "./plans.js";
import { readSettings, settingNumber, settingVariables, SETTINGS_PATH } from "./settings.js";
import { expectedCore, extraModules, PACKAGE_DIR, ROUTER } from "./sync.mjs";

const split = content => content.replace(/\r\n?/g, "\n").split("\n");

/** Varlığı zorunlu AI belgeleri. */
export const REQUIRED_DOCS = ["AGENTS.md", "CLAUDE.md", ".agents/router.md", SETTINGS_PATH, ".agents/project.md", ".agents/arch.md", ".agents/lessons.md", ".agents/update.md"];
/** `settings.md`'de bulunması zorunlu ayarlar: paketin şablonundaki bütün anahtarlar. */
export const REQUIRED_SETTINGS = [...readSettings(readFileSync(join(PACKAGE_DIR, "template", "settings.md"), "utf8")).keys()];

/** Eksik ya da sayı olmayan ayarlar (değişkenler metindir, diğerleri sayı ile başlar). */
export function settingsErrors(content) {
    const settings = readSettings(content);
    return REQUIRED_SETTINGS.filter(key => key.startsWith("Değişkenler > ") ? !settings.get(key) : settingNumber(settings, key) === null)
        .map(key => `${SETTINGS_PATH}: "${key}" ayarı eksik ya da geçersiz`);
}

/** Belgede kullanılan ama `settings.md > Değişkenler`'de tanımlı olmayan `{Ad}` değişkenleri. */
export function variableErrors(content, path, variables) {
    return split(content).flatMap((line, index) => [...line.matchAll(/\{([A-Z][A-Za-z0-9]*)\}/g)]
        .filter(match => !variables.has(match[1])).map(match => `${path}:${index + 1}: {${match[1]}} settings.md > Değişkenler'de tanımlı değil`));
}

/** Plan dosyası hataları (kurallar global/core/agents/plans.ts'te; panel içe aktarma da aynısını kullanır). */
export const planErrors = (content, path) => planIssues(path.slice(PLAN_DIR.length), content).map(issue => `${path}:${issue.line}: ${issue.message}`);

/** Sınırı aşan plan sayısı için uyarı; yalnız uygulanmış planlar silinebilir. */
export function planLimitWarning(plans, limit) {
    if (limit === null || plans.length <= limit) return null;
    const prunable = prunablePlans(plans.map(plan => ({ name: plan.path.slice(PLAN_DIR.length), content: plan.content })), limit);
    return `${plans.length} plan dosyası var, sınır ${limit}` + (prunable.length ? `; silinecek uygulanmış plan: ${prunable.map(name => name.slice(0, -3)).join(", ")}` : "; uygulanmış plan yok, hepsi açık");
}

/** Kayıt dosyası: `## Güncellemeler` altında yalnız `- GG.AA.YYYY SS.DD - Alan - Tür - Tek cümle [P-XXX]`, azalan saat sırasıyla. */
export function updateLogErrors(content, path) {
    const lines = split(content);
    const start = lines.indexOf("## Güncellemeler");
    if (start < 0) return [`${path}:1: "## Güncellemeler" başlığı bulunmalı`];
    const errors = [];
    let previous = null;
    for (let index = start + 1; index < lines.length; index++) {
        const line = lines[index];
        if (line === "") continue;
        const match = /^- (\d{2})\.(\d{2})\.(\d{4}) (\d{2})\.(\d{2}) - \S.* - \S.* - \S.* \[P-\d{3,}\]$/.exec(line);
        if (!match) { errors.push(`${path}:${index + 1}: kayıt satırı "GG.AA.YYYY SS.DD - Alan - Tür - Tek cümle [P-XXX]" biçiminde olmalı`); continue; }
        const [, day, month, year, hour, minute] = match;
        const time = year + month + day + hour + minute;
        if (previous !== null && time > previous) errors.push(`${path}:${index + 1}: kayıtlar azalan tarih-saat sırasıyla yazılmalı`);
        previous = time;
    }
    return errors;
}

/** Saklama süresini aşan kayıt satırları (en yeni satıra göre). */
export function expiredUpdateLines(content, retention) {
    if (!Number.isSafeInteger(retention) || retention < 1) return [];
    const expired = [];
    let newest = null;
    split(content).forEach((line, index) => {
        const match = /^- (\d{2})\.(\d{2})\.(\d{4}) \d{2}\.\d{2} - /.exec(line);
        if (!match) return;
        const day = Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])) / 86_400_000;
        newest ??= day;
        if (newest - day >= retention) expired.push(index + 1);
    });
    return expired;
}

/** Hata notu dosyası: `## Notlar` altında `## L-NN` notları, alan sırası, Hata Sayısı, plan numarası ve sınır. */
export function lessonErrors(content, path, limit) {
    const lines = split(content);
    const start = lines.indexOf("## Notlar");
    if (start < 0) return [`${path}:1: "## Notlar" başlığı bulunmalı`];
    const errors = [], fail = (line, message) => errors.push(`${path}:${line}: ${message}`);
    const notes = [];
    for (let index = start + 1; index < lines.length; index++) {
        const line = lines[index];
        if (line === "") continue;
        const heading = /^## L-(\d{2,})$/.exec(line);
        if (heading) { notes.push({ code: Number(heading[1]), line: index + 1, fields: [] }); continue; }
        const field = /^- \*\*(Problem|Hata Sayısı|Ne oldu|Tekrar \(P-\d{3,}\)|Çözüm Kuralı):\*\* \S.*$/.exec(line);
        if (!field || !notes.length) { fail(index + 1, "beklenmeyen satır (not başlığı \"## L-NN\" ya da tanımlı alan olmalı)"); continue; }
        notes.at(-1).fields.push({ name: field[1].startsWith("Tekrar") ? "Tekrar" : field[1], line: index + 1, text: line });
    }
    notes.forEach((note, index) => {
        if (note.code !== index + 1) fail(note.line, `kod L-${String(index + 1).padStart(2, "0")} olmalı (L-01'den boşluksuz sıralı)`);
        const names = note.fields.map(f => f.name), repeats = names.filter(name => name === "Tekrar").length;
        const expected = ["Problem", "Hata Sayısı", "Ne oldu", ...Array(repeats).fill("Tekrar"), "Çözüm Kuralı"];
        if (names.join("|") !== expected.join("|")) fail(note.line, "alanlar sırayla Problem, Hata Sayısı, Ne oldu, Tekrar (varsa), Çözüm Kuralı olmalı");
        const happened = note.fields.find(f => f.name === "Ne oldu");
        // Plan numarası olmayan not emeklilik hesabına giremez, sonsuza kadar kalırdı.
        if (happened && !/\bP-\d{3,}\b/.test(happened.text)) fail(happened.line, "Ne oldu satırı plan numarası (P-XXX) içermeli");
        const count = note.fields.find(f => f.name === "Hata Sayısı");
        if (count && count.text !== `- **Hata Sayısı:** ${1 + repeats}`) fail(count.line, `Hata Sayısı ${1 + repeats} olmalı (1 + Tekrar satırı)`);
    });
    if (Number.isSafeInteger(limit) && notes.length > limit) fail(start + 1, `not sayısı ${notes.length}, sınır ${limit} (settings.md > Hata Notları > Sınır)`);
    return errors;
}

/** Son hatası (nottaki en büyük P numarası) eşik kadar plan önce kalan notlar. */
export function retiringLessons(content, latestPlan, threshold) {
    if (!Number.isSafeInteger(threshold) || !Number.isFinite(latestPlan)) return [];
    return content.split(/^(?=## L-\d+\s*$)/m).slice(1).flatMap(section => {
        const code = section.match(/^## (L-\d+)/)[1], last = Math.max(...planNumbersIn(section));
        return Number.isFinite(last) && latestPlan - last >= threshold ? [{ code, last, latest: latestPlan }] : [];
    });
}

/** Kimlik bloğu taşıyan belgede `@path` kökten gerçek yol olmalı. */
export function pathLineErrors(content, path) {
    const lines = split(content).slice(0, 12);
    const index = lines.findIndex(line => /^\s*(?:\*|#|\/\/)?\s*@path /.test(line));
    if (index < 0) return [];
    return lines[index].trim().replace(/^(?:\*|#|\/\/)\s*/, "") === "@path /" + path ? [] : [`${path}:${index + 1}: @path "/${path}" olmalı`];
}

const HTML = new Set(["md", "mdx", "html", "svelte"]), BLOCK = new Set(["ts", "js", "mjs", "cjs", "css", "styl", "astro"]);
const HASH = new Set(["yaml", "yml", "sh", "py", "toml"]), HASH_FILES = new Set([".gitignore", ".npmrc", "_headers", "_redirects", "commit-msg"]);
const MARKER = "DOSYA KİMLİK BİLGİLERİ";

/** Kimlik bloğunun dosya türüne uygun yorum içinde olup olmadığı: "ok", "legacy" ya da blok yok/tür kural dışıysa null. */
export function identityStyle(path, content) {
    const name = path.split("/").pop(), extension = name.includes(".") && !name.startsWith(".") ? name.split(".").pop().toLowerCase() : "";
    const lines = split(content).slice(0, 8);
    const index = lines.findIndex(line => line.includes(MARKER));
    if (index < 0) return null;
    const before = lines.slice(0, index + 1).join("\n");
    if (HTML.has(extension)) return before.lastIndexOf("<!--") > before.lastIndexOf("-->") ? "ok" : "legacy";
    if (BLOCK.has(extension)) return before.lastIndexOf("/*") > before.lastIndexOf("*/") ? "ok" : "legacy";
    if (HASH.has(extension) || HASH_FILES.has(name)) return new RegExp(`^#\\s+${MARKER}`).test(lines[index].trim()) ? "ok" : "legacy";
    if (extension === "jsonc") return new RegExp(`^//\\s*${MARKER}`).test(lines[index].trim()) ? "ok" : "legacy";
    return null;
}

export const MODULE_DIR = ".agents/modules/";

/** Yönlendirme: her modül `router.md`'de yoluyla (`modules/x.md`) ve isteğe bağlı değilse `@modules/x.md` satırıyla anılır; `@` satırı var olan modülü gösterir. */
export function moduleRoutingErrors(router, modulePaths) {
    const names = modulePaths.map(path => path.slice(MODULE_DIR.length));
    const imports = split(router).filter(line => /^@\S+\.md$/.test(line.trim())).map(line => line.trim().slice(1));
    // İsteğe bağlı modül: yönlendirme satırında "isteğe bağlı" yazar, `@` satırı olmaz (yalnız konusu gelince okunur).
    const optional = name => split(router).some(line => line.includes("`modules/" + name + "`") && line.includes("isteğe bağlı"));
    return [
        ...names.filter(name => !router.includes("`modules/" + name + "`")).map(name => `.agents/router.md: modules/${name} için yönlendirme satırı yok`),
        ...names.filter(name => !imports.includes("modules/" + name) && !optional(name)).map(name => `.agents/router.md: modules/${name} için @ satırı yok (isteğe bağlıysa yönlendirme satırında "isteğe bağlı" yazar)`),
        ...imports.filter(item => !names.includes(item.replace(/^modules\//, "")) || !item.startsWith("modules/")).map(item => `.agents/router.md: @${item} var olan bir modülü göstermiyor`),
    ];
}

/** Modüller birbirine yol vermez (yönlendirme yalnız `router.md`'dedir): modül gövdesinde var olan başka modülün yolu yazılmaz. */
export function moduleCrossReferenceErrors(modules) {
    const names = modules.map(module => module.path.slice(MODULE_DIR.length));
    return modules.flatMap(module => split(module.content).flatMap((line, index) => [...line.matchAll(/\bmodules\/([a-z0-9-]+\.md)\b/g)]
        .filter(match => names.includes(match[1]) && !line.startsWith("@path ")).map(match => `${module.path}:${index + 1}: modules/${match[1]} yolu yazılmış; yönlendirme yalnız .agents/router.md'de`)));
}

/** Boyut bütçesini aşan belgeler (`settings.md > Okuma`); modüllere tek tek `Modül bütçesi` uygulanır. */
export function budgetWarnings(settings, read, modulePaths = []) {
    const files = [...["router.md", "project.md", "lessons.md"].map(name => [".agents/" + name, `Okuma > ${name} bütçesi`]), ...modulePaths.map(path => [path, "Okuma > Modül bütçesi"])];
    return files.flatMap(([path, key]) => {
        const limit = settingNumber(settings, key), count = split(read(path)).length;
        return limit !== null && count > limit ? [`${path} ${count} satır, bütçe ${limit}`] : [];
    });
}

/** Gizli değere benzeyen ifadeler yalnız konumlarıyla raporlanır. */
export function secretValueErrors(content, path) {
    const prefix = /\b(?:cfut_|ghp_|gho_|ghs_|github_pat_|sk-|re_|xox[abp]-)[A-Za-z0-9_-]{16,}/;
    const mixed = /(?<![A-Za-z0-9_/.-])(?=[A-Za-z0-9_+-]*[A-Z])(?=[A-Za-z0-9_+-]*[a-z])(?=[A-Za-z0-9_+-]*\d)[A-Za-z0-9_+-]{40,}={0,2}(?![A-Za-z0-9_/.-])/;
    return content.split("\n").flatMap((line, index) => prefix.test(line) || mixed.test(line) ? [`${path}:${index + 1}: gizli değere benzeyen ifade`] : []);
}

/** Yerel değişiklik: çekirdek dosya ya da kütüphane kopyası paketten farklı, eksik ya da şablonda olmayan modül. */
export function coreDriftErrors(root) {
    const expected = expectedCore(root);
    const differs = [...expected].filter(([path, content]) => {
        const full = join(root, path);
        return !existsSync(full) || readFileSync(full, "utf8").replace(/\r\n?/g, "\n") !== content;
    }).map(([path]) => `${path}: paketteki çekirdekten farklı ya da eksik; değişiklik agents-mapping'de yapılır, projede "agents-mapping sync" çalıştırılır`);
    return [...differs, ...extraModules(root, expected).map(path => `${path}: pakette olmayan modül; projeye özel kural systems/ altına yazılır`)];
}

const code = number => "P-" + String(number).padStart(3, "0");

/** Denetimi çalıştırır, sonucu yazar; hata varsa 1 döndürür. */
export function run(root) {
    let exitCode = 0;
    // İzlenen ve henüz eklenmemiş (yok sayılmayan) dosyalar: yeni dosya commit'ten önce de denetlenir.
    const paths = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8" })
        .split("\n").filter(path => path && existsSync(resolve(root, path)));
    const read = path => existsSync(resolve(root, path)) ? readFileSync(resolve(root, path), "utf8") : "";
    const settings = readSettings(read(SETTINGS_PATH));
    const docs = paths.filter(path => path === "AGENTS.md" || path === "CLAUDE.md" || (path.startsWith(".agents/") && path.endsWith(".md")));
    const plans = paths.filter(path => path.startsWith(PLAN_DIR)).map(path => ({ path, content: read(path) }));
    const update = read(".agents/update.md"), variables = settingVariables(settings);
    const modules = paths.filter(path => path.startsWith(MODULE_DIR) && path.endsWith(".md"));
    const unrecorded = unrecordedPlans(plans.map(plan => ({ name: plan.path.slice(PLAN_DIR.length), content: plan.content })), update, settingNumber(settings, "Kayıt > Saklama"), new Date());
    const errors = [
        ...REQUIRED_DOCS.filter(path => !existsSync(resolve(root, path))).map(path => `${path}: zorunlu AI belgesi yok`),
        ...settingsErrors(read(SETTINGS_PATH)),
        ...plans.flatMap(plan => planErrors(plan.content, plan.path)),
        ...unrecorded.map(item => `${PLAN_DIR}${item}.md: uygulanan planın .agents/update.md'de [${item}] satırı yok`),
        ...updateLogErrors(update, ".agents/update.md"),
        ...lessonErrors(read(".agents/lessons.md"), ".agents/lessons.md", settingNumber(settings, "Hata Notları > Sınır")),
        ...moduleRoutingErrors(read(ROUTER), modules),
        ...coreDriftErrors(root),
        ...moduleCrossReferenceErrors(modules.map(path => ({ path, content: read(path) }))),
        ...docs.flatMap(path => [...pathLineErrors(read(path), path), ...variableErrors(read(path), path, variables), ...secretValueErrors(read(path), path)]),
        ...paths.filter(path => identityStyle(path, read(path)) === "legacy").map(path => `${path}: kimlik bloğu dosya türünün yorum biçiminde değil (.agents/modules/comments.md)`),
    ];
    if (errors.length) {
        console.error("AI sistemi denetimi başarısız (.agents/router.md):\n" + errors.map(item => " - " + item).join("\n"));
        exitCode = 1;
    } else console.log(`AI sistemi denetimi başarılı: ${plans.length} plan, ${docs.length} belge.`);
    const warn = message => console.warn("Uyarı: " + message);
    const limit = planLimitWarning(plans, settingNumber(settings, "Planlar > Sınır"));
    if (limit) warn(`${PLAN_DIR} ${limit}.`);
    const expired = expiredUpdateLines(update, settingNumber(settings, "Kayıt > Saklama"));
    if (expired.length) warn(`.agents/update.md saklama süresini aşan ${expired.length} satır (satır ${expired[0]}…); bir sonraki kayıtta silinmeli.`);
    const latest = Math.max(...planNumbersIn(update), ...plans.flatMap(plan => planNumbersIn(plan.path)));
    for (const note of retiringLessons(read(".agents/lessons.md"), latest, settingNumber(settings, "Hata Notları > Emeklilik eşiği")))
        warn(`.agents/lessons.md ${note.code} emekliye ayrılabilir (son hata ${code(note.last)}, şimdi ${code(note.latest)}).`);
    for (const item of budgetWarnings(settings, read, modules)) warn(item + ".");
    return exitCode;
}
