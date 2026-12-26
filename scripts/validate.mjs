import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const read = (path) => readFileSync(new URL(path, import.meta.url).pathname, "utf8");
const html = read("../index.html");
const app = read("../app.js");
const advanced = read("../advanced.js");
const sw = read("../sw.js");
const config = read("../supabase-config.js");
const readme = read("../README_AR.md");
const syncSafetySource = read("../sync-safety.js");
const syncSafetyContext = { window: {} };
vm.runInNewContext(syncSafetySource, syncSafetyContext);
const syncSafety = syncSafetyContext.window.BillCraftSyncSafety;

const assetVersion = (name, source = html) => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return source.match(new RegExp(escaped + "\\?v=(\\d+)"))?.[1];
};
const appVersion = assetVersion("app.js");
const advancedVersion = assetVersion("advanced.js");
const cssVersion = assetVersion("styles.css");

assert.ok(appVersion, "app.js cache version missing");
assert.ok(advancedVersion, "advanced.js cache version missing");
assert.ok(cssVersion, "styles.css cache version missing");
const syncSafetyVersion = assetVersion("sync-safety.js");
assert.ok(syncSafetyVersion, "sync-safety.js cache version missing");
assert.ok(html.indexOf("sync-safety.js?v=" + syncSafetyVersion) < html.indexOf("app.js?v=" + appVersion), "Sync safety helper must load before app.js");
assert.ok(sw.includes("sync-safety.js?v=" + syncSafetyVersion), "Service worker sync safety helper version mismatch");
assert.equal(advancedVersion, appVersion, "app.js and advanced.js versions differ");
assert.ok(sw.includes("app.js?v=" + appVersion), "service worker app.js version mismatch");
assert.ok(sw.includes("advanced.js?v=" + appVersion), "service worker advanced.js version mismatch");
assert.ok(sw.includes("styles.css?v=" + cssVersion), "service worker CSS version mismatch");
assert.match(sw, /billcraft-v\d+-cache/, "service worker cache version missing");

for (const id of ["syncNowBtn", "installAppBtn", "signOutBtn", "authForm", "invoiceForm", "settingsForm"]) {
  assert.ok(html.includes('id="' + id + '"'), "Required UI element missing: " + id);
}
assert.ok(app.includes('$("#syncNowBtn")'), "Manual sync handler missing");
assert.ok(app.includes("renderAuthMode();initCloudAuth();"), "Supabase authentication initializer must be invoked");
const queryAllSelector = String.fromCharCode(36, 36) + '("[data-i18n-placeholder]").forEach';
const queryOneSelector = String.fromCharCode(36) + '("[data-i18n-placeholder]").forEach';
assert.ok(app.includes(queryAllSelector), "Language placeholder updates must use querySelectorAll");
assert.ok(!app.includes(queryOneSelector), "Single-element query must not be used with forEach during startup");
assert.ok(app.includes('form.addEventListener("submit"'), "Login form submit handler missing");
assert.ok(app.includes('$("#authForm").requestSubmit()'), "Forgot-password action must submit when an email is already entered");
assert.ok(app.includes('أدخل بريدك الإلكتروني أولاً') && app.includes('$("#authEmail").focus()'), "Forgot-password action must guide and focus the email field");
assert.equal((app.match(/\binitCloudAuth\(\);/g)||[]).length,1,"Authentication must initialize exactly once");
assert.ok(app.includes("beforeinstallprompt"), "PWA install handler missing");
assert.ok(advanced.includes("validDateOnly(r.nextDate)"), "Recurring date validation missing");
assert.ok(app.includes("function validateBackupData(data)"), "Backup validation missing");
assert.ok(app.includes("file.size>20*1024*1024"), "Backup size limit missing");
assert.ok(app.includes("Backup restored and synced"), "Backup cloud sync confirmation missing");
assert.ok(app.includes("تعذر الحفظ على هذا الجهاز"), "Local storage failure warning missing");
assert.ok(app.includes("clearTimeout(syncTimer)"), "Cloud sync debounce missing");
assert.ok(app.includes("return false}renderAll()"), "Local save failure must stop before cloud sync");
assert.ok(app.includes("BillCraftConflictError"), "Cloud conflict detection missing");
assert.ok(app.includes('.eq("updated_at",remoteStamp)'), "Conditional cloud update missing");
assert.ok(app.includes("billcraft-conflict-recovery-"), "Conflict recovery download missing");
assert.ok(app.includes("async function loadLatestCloudData(user)"), "Conflict recovery must load cloud data without writing it back");
assert.ok(app.includes("await loadLatestCloudData(currentUser)"), "Manual conflict resolution must use cloud-only recovery");
assert.ok(app.includes("BillCraftSyncSafety.shouldRejectRemoteWrite"), "Strict timestamp conflict check missing");
assert.ok(app.includes("BillCraftSyncSafety.isUniqueViolation"), "Concurrent first-insert conflict check missing");
assert.ok(app.includes("JSON.stringify(normalizeDB(verify.data.payload))!==JSON.stringify(snapshot)"), "Cloud payload must be verified as well as timestamp");
assert.ok(app.includes("let backupData=conflictRecoveryData||db"), "In-memory conflict backup must be preferred when local storage is full");
assert.ok(app.includes("conflictRecoveryData=normalizeDB(data)"), "Conflict backup must be retained in memory");
assert.ok(app.includes('.insert({user_id:userId,payload:snapshot,updated_at:stamp})'), "Initial cloud save must use insert rather than upsert");
assert.ok(syncSafety, "Sync safety helper failed to initialize");
assert.equal(syncSafety.shouldRejectRemoteWrite("2026-12-17T09:00:00.000Z","2026-12-17T09:00:01.000Z"), false, "Older cloud version should allow a conditional update");
assert.equal(syncSafety.shouldRejectRemoteWrite("2026-12-17T09:00:01.000Z","2026-12-17T09:00:01.000Z"), true, "Equal timestamps must be treated as a conflict");
assert.equal(syncSafety.shouldRejectRemoteWrite("2026-12-17T09:00:02.000Z","2026-12-17T09:00:01.000Z"), true, "Newer cloud version must be protected");
assert.equal(syncSafety.shouldRejectRemoteWrite("invalid","2026-12-17T09:00:01.000Z"), true, "Invalid cloud timestamp must fail safely");
assert.equal(syncSafety.shouldRejectRemoteWrite("2026-12-17T09:00:01.000Z","invalid"), true, "Invalid local timestamp must fail safely");
assert.equal(syncSafety.isUniqueViolation({code:"23505"}), true, "Duplicate first insert must be detected");
assert.equal(syncSafety.isUniqueViolation({code:"42P01"}), false, "Unrelated database errors must not be treated as duplicates");
assert.ok(config.includes("https://") && /anonKey\s*:\s*"sb_publishable_/.test(config), "Supabase publishable configuration missing");
const configCode = config.replace(/^\s*\/\/.*$/gm, "");
assert.ok(!/service[_-]?role|secret_key/i.test(configCode), "A secret key must never be shipped to the browser");
assert.match(readme, /BillCraft V32/, "README version is outdated");

console.log("BillCraft static validation passed.");
console.log("Asset versions: app=" + appVersion + ", advanced=" + advancedVersion + ", css=" + cssVersion);
