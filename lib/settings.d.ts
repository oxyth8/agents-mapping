/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /lib/settings.d.ts
 * @tags #AgentsMapping #Settings
 * @desc `settings.js` tip tanımları.
 */
/** Ayar dosyasının depo kökündeki yolu. */
export declare const SETTINGS_PATH = ".agents/settings.md";
/** Belgelerde değişken olarak kullanılabilen değerlerin kategorisi. */
export declare const VARIABLES = "De\u011Fi\u015Fkenler";
export type AgentSettings = Map<string, string>;
/** `Kategori > Anahtar` → değer. */
export declare function readSettings(text: string): AgentSettings;
/** Metin ayarı; yoksa adıyla hata verir (eksik ayar sessiz varsayılanla geçilmez). */
export declare function settingText(settings: AgentSettings, key: string): string;
/** Sayısal ayar: değerin baştaki tam sayısı (`7 gün` → 7); yoksa ya da sayı değilse null. */
export declare function settingNumber(settings: AgentSettings, key: string): number | null;
/** `Değişkenler` kategorisindeki ad → değer. */
export declare function settingVariables(settings: AgentSettings): Map<string, string>;
