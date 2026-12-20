/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /lib/plans.js
 * @tags #AgentsMapping #Plans
 * @desc Plan dosyası kuralları: `P-XXX.md` adı, Durum, Görevler, kapanış (Uygulama saati, Sonuç, kayıt satırı), sıradaki
 *       numara, sınır aşımında silinecek planlar ve kimlik bloğunun tamamlanması. Bağımlılığı yoktur; `sync` projeye kopyalar.
 */
/** Plan klasörü (depo köküne göre). */
export const PLAN_DIR = ".agents/plans/";
/** Geçerli Durum değerleri. */
export const PLAN_STATES = ["Açık", "Uygulandı"];
/** Panelden içe aktarılan plan metninin üst sınırı (karakter). */
export const PLAN_MAX_LENGTH = 100_000;
/** Numara → kod: en az üç hane (`P-001`, `P-1000`). */
export const formatPlanCode = (number) => "P-" + String(number).padStart(3, "0");
/** Plan dosyası adı (`P-001.md`) → numara; biçime uymayan ad (`P-1.md`, `P-0001.md`) null. */
export function planNumber(name) {
    const match = /^P-(\d{3,})\.md$/.exec(name);
    if (!match || Number(match[1]) < 1)
        return null;
    return formatPlanCode(Number(match[1])) + ".md" === name ? Number(match[1]) : null;
}
/** Plan dosyası adı → kod (`P-001`); plan dosyası değilse null. */
export const planCode = (name) => planNumber(name) === null ? null : name.slice(0, -3);
/** Metindeki bütün plan numaraları (`P-001` biçimi). */
export const planNumbersIn = (text) => [...text.matchAll(/\bP-(\d{3,})\b/g)].map(match => Number(match[1]));
const lines = (text) => text.replace(/\r\n?/g, "\n").split("\n");
const field = (rows, name) => {
    const prefix = `- **${name}:**`;
    const index = rows.findIndex(row => row.startsWith(prefix));
    return index < 0 ? null : { index, value: rows[index].slice(prefix.length).trim() };
};
/** `## Başlık` bölümünün satırları (başlık hariç); yoksa null. */
function section(rows, title) {
    const start = rows.indexOf("## " + title);
    if (start < 0)
        return null;
    const end = rows.findIndex((row, index) => index > start && row.startsWith("## "));
    return { start, rows: rows.slice(start + 1, end < 0 ? undefined : end) };
}
const TIME = /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2})\.(\d{2})$/;
const hasItem = (rows) => rows.some(row => /^(\d+\.|-) \S/.test(row));
/** Plan dosyasının başlığı (`@desc`), durumu ve Devam notu. */
export function planMeta(name, content) {
    const number = planNumber(name);
    if (number === null)
        return null;
    const rows = lines(content);
    const title = /^@desc (.+)$/m.exec(rows.join("\n"))?.[1].trim() || "(başlıksız)";
    const result = section(rows, "Sonuç");
    return { code: name.slice(0, -3), number, title, status: field(rows, "Durum")?.value || "Okunamadı", resume: !!result?.rows.some(row => row.startsWith("- **Devam:**")) };
}
/** Plan içeriğinin kural hataları: Durum, Görevler, `@path` (varsa) ve uygulanan planda Uygulama saati ile Sonuç. */
export function planIssues(name, content) {
    if (planNumber(name) === null)
        return [{ line: 1, message: "plans klasöründe yalnız \"P-XXX.md\" (en az üç hane) adlı plan dosyaları bulunur" }];
    const rows = lines(content);
    const issues = [];
    const state = field(rows, "Durum");
    if (!state)
        issues.push({ line: 1, message: `"- **Durum:** ${PLAN_STATES.join(" | ")}" satırı bulunmalı` });
    else if (!PLAN_STATES.includes(state.value))
        issues.push({ line: state.index + 1, message: `Durum yalnız ${PLAN_STATES.join(" | ")} olabilir` });
    const tasks = section(rows, "Görevler");
    if (!tasks)
        issues.push({ line: 1, message: "\"## Görevler\" bölümü bulunmalı" });
    else if (!hasItem(tasks.rows))
        issues.push({ line: tasks.start + 1, message: "Görevler en az bir madde içermeli" });
    const path = rows.slice(0, 12).findIndex(row => row.startsWith("@path "));
    if (path >= 0 && rows[path] !== "@path /" + PLAN_DIR + name)
        issues.push({ line: path + 1, message: `@path "/${PLAN_DIR}${name}" olmalı` });
    if (state?.value === "Uygulandı") {
        const applied = field(rows, "Uygulama");
        if (!applied || !TIME.test(applied.value))
            issues.push({ line: state.index + 1, message: "uygulanan planda \"- **Uygulama:** GG.AA.YYYY SS.DD\" satırı bulunmalı" });
        const result = section(rows, "Sonuç");
        if (!result || !hasItem(result.rows))
            issues.push({ line: (result?.start ?? 0) + 1, message: "uygulanan planın Sonuç bölümü boş olamaz" });
    }
    return issues;
}
/** `GG.AA.YYYY SS.DD` → gün numarası (tarih karşılaştırması için); biçim dışıysa null. */
function dayNumber(value) {
    const match = TIME.exec(value.trim());
    return match ? Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])) / 86_400_000 : null;
}
/** Uygulama saati saklama süresi içinde olan ama `update.md`'de satırı bulunmayan uygulanmış planların kodları. */
export function unrecordedPlans(plans, updateText, retentionDays, today) {
    if (retentionDays === null)
        return [];
    const todayNumber = Math.floor(today.getTime() / 86_400_000);
    const recorded = new Set(planNumbersIn(updateText));
    return plans.flatMap(plan => {
        const meta = planMeta(plan.name, plan.content);
        if (!meta || meta.status !== "Uygulandı" || recorded.has(meta.number))
            return [];
        const applied = dayNumber(field(lines(plan.content), "Uygulama")?.value ?? "");
        return applied !== null && todayNumber - applied < retentionDays ? [meta.code] : [];
    });
}
/** Sıradaki numara: plan dosyaları ve kayıtlardaki en büyük numaranın bir fazlası. */
export function nextPlanNumber(names, updateText) {
    const used = [...names.map(planNumber).filter((value) => value !== null), ...planNumbersIn(updateText)];
    return Math.max(0, ...used) + 1;
}
/** Numara kullanılabilir mi: plan dosyası yok ve kayıtlardaki en büyük numaradan büyük (numara yeniden kullanılmaz). */
export function planNumberAvailable(number, names, updateText) {
    if (!Number.isSafeInteger(number) || number < 1)
        return false;
    if (names.some(name => planNumber(name) === number))
        return false;
    return number > Math.max(0, ...planNumbersIn(updateText));
}
/** Sınır aşılınca silinecek planlar: yalnız `Uygulandı` olanlar, en küçük numaradan başlayarak; açık plan silinmez. */
export function prunablePlans(plans, limit) {
    if (limit === null || plans.length <= limit)
        return [];
    return plans.map(plan => ({ name: plan.name, meta: planMeta(plan.name, plan.content) }))
        .filter(plan => plan.meta?.status === "Uygulandı").sort((a, b) => a.meta.number - b.meta.number)
        .slice(0, plans.length - limit).map(plan => plan.name);
}
const MARKER = "DOSYA KİMLİK BİLGİLERİ";
const FIELD_ORDER = ["@author ", "@path ", "@tags ", "@desc ", "@AIMessage "];
/** Baştaki kimlik bloğu (`<!-- … -->`): alan satırları ve bloğun uzunluğu. */
function identityBlock(text) {
    const block = new RegExp(`^<!-- ${MARKER}\\n([\\s\\S]*?)\\n?-->(?:\\n|$)`).exec(text);
    return block ? { fields: block[1].split("\n").filter(Boolean), length: block[0].length } : null;
}
/** Metin eski (`---`) kimlik bloğuyla mı başlıyor; panel bu biçimi kabul etmez. */
export const hasLegacyIdentity = (text) => new RegExp(`^\\uFEFF?---\\r?\\n# ${MARKER}`).test(text.trimStart());
/** Kimlik bloğunu numaraya göre yeni biçimde yazar: `@path`'i düzeltir, `@desc`'i başlıkla değiştirir ya da tamamlar. */
export function normalizePlan(content, number, author, title) {
    const text = content.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
    const desc = title.replace(/\s+/g, " ").trim();
    const block = identityBlock(text);
    let fields = block?.fields ?? [`@author ${author}`, "@tags #AI #Plan"];
    const set = (prefix, value) => {
        fields = fields.some(row => row.startsWith(prefix)) ? fields.map(row => row.startsWith(prefix) ? value : row) : [...fields, value];
    };
    set("@path ", `@path /${PLAN_DIR}${formatPlanCode(number)}.md`);
    if (desc)
        set("@desc ", `@desc ${desc}`);
    else if (!fields.some(row => row.startsWith("@desc ")))
        fields.push("@desc (başlıksız)");
    const rank = (row) => { const index = FIELD_ORDER.findIndex(prefix => row.startsWith(prefix)); return index < 0 ? FIELD_ORDER.length : index; };
    fields = [...fields].sort((a, b) => rank(a) - rank(b));
    const body = text.slice(block?.length ?? 0).replace(/^\n*/, "");
    return `<!-- ${MARKER}\n${fields.join("\n")}\n-->\n\n${body}\n`;
}
