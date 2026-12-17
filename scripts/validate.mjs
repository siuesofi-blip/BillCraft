import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const read = (path) => readFileSync(new URL(path, import.meta.url).pathname, "utf8");
const html = read("../index.html");
const app = read("../app.js");
const advanced = read("../advanced.js");
const sw = read("../sw.js");
const config = read("../supabase-config.js");
const readme = read("../README_AR.md");

const appVersion = html.match(/app\\.js\\?v=(\\d+)/)?.[1];
const advancedVersion = html.match(/advanced\\.js\\?v=(\\d+)/)?.[1];
const cssVersion = html.match(/styles\\.css\\?v=(\\d+)/)?.[1];
assert.ok(appVersion, "app.js cache version missing");
assert.equal(advancedVersion, appVersion, "app.js and advanced.js versions differ");
assert.match(sw, new RegExp("app\\.js\\?v=" + appVersion), "service worker app.js version mismatch");
assert.match(sw, new RegExp("advanced\\.js\\?v=" + appVersion), "service worker advanced.js version mismatch");
assert.match(sw, new RegExp("styles\\.css\\?v=" + cssVersion), "service worker CSS version mismatch");
for (const id of ["syncNowBtn", "installAppBtn", "signOutBtn", "authForm", "invoiceForm", "settingsForm"]) {
  assert.ok(html.includes('id="' + id + '"'), "Required UI element missing: " + id);
}
assert.ok(app.includes('$("#syncNowBtn")'), "Manual sync handler missing");
assert.ok(app.includes('beforeinstallprompt'), "PWA install handler missing");
assert.ok(config.includes("https://") && config.includes("anonKey"), "Supabase public configuration missing");
assert.ok(!/service[_-]?role|secret_key/i.test(config), "A secret key must never be shipped to the browser");
assert.match(readme, /BillCraft V21/, "README version is outdated");
console.log("BillCraft static validation passed.");
console.log("Asset versions: app=" + appVersion + ", advanced=" + advancedVersion + ", css=" + cssVersion);
