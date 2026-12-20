#!/usr/bin/env node
/**
 * DOSYA KİMLİK BİLGİLERİ
 * @author Oxyth8
 * @path /bin/agents-mapping.mjs
 * @tags #AgentsMapping #CLI
 * @desc Komut satırı: `init` (ilk kurulum), `sync` (çekirdeği güncelle), `check` (denetim). Proje kökünde çalışır.
 */
import { run } from "../lib/check.mjs";
import { sync } from "../lib/sync.mjs";

const COMMANDS = {
    init: root => report(sync(root, { init: true }), "Kurulum tamamlandı"),
    sync: root => report(sync(root), "Senkron tamamlandı"),
    check: root => run(root),
};

function report(changed, title) {
    console.log(`${title}: ${changed.length ? changed.length + " dosya" : "değişiklik yok"}.`);
    for (const path of changed) console.log(" - " + path);
    return 0;
}

const command = process.argv[2];
if (!Object.hasOwn(COMMANDS, command)) {
    console.error("Kullanım: agents-mapping <init|sync|check>");
    process.exit(1);
}
process.exitCode = COMMANDS[command](process.cwd());
