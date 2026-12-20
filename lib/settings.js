/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /lib/settings.js
 * @tags #AgentsMapping #Settings
 * @desc `.agents/settings.md` okuyucusu: `## Kategori` altındaki `- **Anahtar:** değer` satırları, sayısal değerler ve
 *       `Değişkenler` kategorisindeki `{Ad}` değişkenleri. Bağımlılığı yoktur; `sync` projeye kopyalar.
 */
/** Ayar dosyasının depo kökündeki yolu. */
export const SETTINGS_PATH = ".agents/settings.md";
/** Belgelerde değişken olarak kullanılabilen değerlerin kategorisi. */
export const VARIABLES = "Değişkenler";
/** `Kategori > Anahtar` → değer. */
export function readSettings(text) {
    const settings = new Map();
    let category = "";
    for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
        const heading = /^## (.+)$/.exec(line);
        if (heading) {
            category = heading[1].trim();
            continue;
        }
        const entry = /^- \*\*([^:*]+):\*\* (.+)$/.exec(line);
        if (entry && category)
            settings.set(`${category} > ${entry[1].trim()}`, entry[2].trim());
    }
    return settings;
}
/** Metin ayarı; yoksa adıyla hata verir (eksik ayar sessiz varsayılanla geçilmez). */
export function settingText(settings, key) {
    const value = settings.get(key);
    if (!value)
        throw new Error(`${SETTINGS_PATH} > ${key} eksik.`);
    return value;
}
/** Sayısal ayar: değerin baştaki tam sayısı (`7 gün` → 7); yoksa ya da sayı değilse null. */
export function settingNumber(settings, key) {
    const match = /^(\d+)\b/.exec(settings.get(key) ?? "");
    return match ? Number(match[1]) : null;
}
/** `Değişkenler` kategorisindeki ad → değer. */
export function settingVariables(settings) {
    const prefix = VARIABLES + " > ";
    return new Map([...settings].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key.slice(prefix.length), value]));
}
