/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /lib/plans.d.ts
 * @tags #AgentsMapping #Plans
 * @desc `plans.js` tip tanımları.
 */
/** Plan klasörü (depo köküne göre). */
export declare const PLAN_DIR = ".agents/plans/";
/** Geçerli Durum değerleri. */
export declare const PLAN_STATES: string[];
/** Panelden içe aktarılan plan metninin üst sınırı (karakter). */
export declare const PLAN_MAX_LENGTH = 100000;
export interface PlanIssue {
    line: number;
    message: string;
}
export interface PlanMeta {
    code: string;
    number: number;
    title: string;
    /** `Açık`, `Uygulandı`; Durum satırı okunamazsa `Okunamadı`. */
    status: string;
    /** Sonuç'ta `Devam:` notu var mı (yarım kalan plan). */
    resume: boolean;
}
/** Numara → kod: en az üç hane (`P-001`, `P-1000`). */
export declare const formatPlanCode: (number: number) => string;
/** Plan dosyası adı (`P-001.md`) → numara; biçime uymayan ad (`P-1.md`, `P-0001.md`) null. */
export declare function planNumber(name: string): number | null;
/** Plan dosyası adı → kod (`P-001`); plan dosyası değilse null. */
export declare const planCode: (name: string) => string | null;
/** Metindeki bütün plan numaraları (`P-001` biçimi). */
export declare const planNumbersIn: (text: string) => number[];
/** Plan dosyasının başlığı (`@desc`), durumu ve Devam notu. */
export declare function planMeta(name: string, content: string): PlanMeta | null;
/** Plan içeriğinin kural hataları: Durum, Görevler, `@path` (varsa) ve uygulanan planda Uygulama saati ile Sonuç. */
export declare function planIssues(name: string, content: string): PlanIssue[];
/** Uygulama saati saklama süresi içinde olan ama `update.md`'de satırı bulunmayan uygulanmış planların kodları. */
export declare function unrecordedPlans(plans: {
    name: string;
    content: string;
}[], updateText: string, retentionDays: number | null, today: Date): string[];
/** Sıradaki numara: plan dosyaları ve kayıtlardaki en büyük numaranın bir fazlası. */
export declare function nextPlanNumber(names: string[], updateText: string): number;
/** Numara kullanılabilir mi: plan dosyası yok ve kayıtlardaki en büyük numaradan büyük (numara yeniden kullanılmaz). */
export declare function planNumberAvailable(number: number, names: string[], updateText: string): boolean;
/** Sınır aşılınca silinecek planlar: yalnız `Uygulandı` olanlar, en küçük numaradan başlayarak; açık plan silinmez. */
export declare function prunablePlans(plans: {
    name: string;
    content: string;
}[], limit: number | null): string[];
/** Metin eski (`---`) kimlik bloğuyla mı başlıyor; panel bu biçimi kabul etmez. */
export declare const hasLegacyIdentity: (text: string) => boolean;
/** Kimlik bloğunu numaraya göre yeni biçimde yazar: `@path`'i düzeltir, `@desc`'i başlıkla değiştirir ya da tamamlar. */
export declare function normalizePlan(content: string, number: number, author: string, title: string): string;
