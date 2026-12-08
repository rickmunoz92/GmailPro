"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.name, "Gmail Pro");
assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
assert.ok(manifest.description.length <= 132, 'Chrome Web Store description is at most 132 characters');
const reminders = require('../shared/labelRecency.js');
assert.deepEqual(manifest.permissions, reminders.available ? ['storage', 'scripting', 'identity'] : ['storage', 'scripting']);
assert.deepEqual(manifest.background, { service_worker: 'background/settings.js' });
assert.deepEqual(manifest.host_permissions, ['https://gmail-pro.netlify.app/*', 'https://mail.google.com/*']);
assert.deepEqual(manifest.optional_host_permissions, reminders.available ? ['https://gmail.googleapis.com/*'] : undefined);
if (!reminders.available) assert.equal(manifest.oauth2, undefined);
if (manifest.oauth2) {
  assert.match(manifest.oauth2.client_id, /^[\w-]+\.apps\.googleusercontent\.com$/);
  assert.deepEqual(manifest.oauth2.scopes, ['https://www.googleapis.com/auth/gmail.readonly']);
}
assert.equal(manifest.optional_permissions, undefined);
for (const key of ["web_accessible_resources", "externally_connectable"]) {
  assert.equal(manifest[key], undefined, `Unexpected manifest capability: ${key}`);
}
assert.equal(manifest.content_scripts.length, 2);
assert.ok(manifest.content_scripts.every(content => content.js.every(file => !file.startsWith("tests/"))), "Test probes must never ship in the production manifest");
for (const content of manifest.content_scripts) {
  assert.deepEqual(content.matches, ["https://mail.google.com/*"]);
  assert.equal(content.all_frames, false);
  assert.ok(["document_start", "document_idle"].includes(content.run_at));
  assert.ok(!content.world || content.world === "ISOLATED");
}
assert.equal(manifest.content_scripts[0].run_at, "document_start");
assert.deepEqual(manifest.content_scripts[0].css, ["content/reverseThreads.css", "content/messageList.css", "content/labelOrder.css", "content/labelReminders.css", "content/messageZoom.css", "shared/theme.css", "content/appleMail.css", "content/autoPaging.css"]);
assert.equal(manifest.content_scripts[1].run_at, "document_idle");
assert.deepEqual(manifest.content_scripts[1].js, [...manifest.content_scripts[0].js, "content/vendor/jspdf.umd.min.js", "content/autoBcc.js", "content/autoBccStart.js"],
  'Idle startup must include its early dependencies in the same order');
assert.deepEqual(manifest.content_scripts[1].css, manifest.content_scripts[0].css,
  'Idle recovery must include the same local styles');
assert.ok(manifest.content_security_policy.extension_pages.includes(reminders.available ? 'connect-src https://gmail-pro.netlify.app https://gmail.googleapis.com;' : 'connect-src https://gmail-pro.netlify.app;'));

const references = [manifest.background.service_worker, 'background/billing.js', 'background/consent.js', 'background/gmailBootstrap.js', manifest.action.default_popup, ...manifest.content_scripts.flatMap(content => [...content.js, ...(content.css || [])]),
  ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon)];
const html = fs.readFileSync(path.join(root, manifest.action.default_popup), "utf8");
for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  assert.match(match[1], /\bsrc="/i, "Every script must have a local source");
  assert.equal(match[2].trim(), "", "No inline scripts");
}
assert.ok(!/\son\w+\s*=/i.test(html), "No inline event handlers");
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^https:\/\/gmail-pro\.netlify\.app\/(?:support|privacy|terms|subscription-help)$/.test(match[1])) continue;
  assert.ok(!/^(?:[a-z]+:|\/\/)/i.test(match[1]), "Popup resources must be local");
  references.push(path.join("popup", match[1].split("#", 1)[0]));
}
for (const relative of references) {
  const file = path.resolve(root, relative);
  assert.ok(file.startsWith(root + path.sep), "Resource must stay inside project");
  assert.ok(fs.statSync(file).isFile(), `Missing resource: ${relative}`);
}
for (const [size, relative] of Object.entries(manifest.icons)) {
  const png = fs.readFileSync(path.join(root, relative));
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16), Number(size));
  assert.equal(png.readUInt32BE(20), Number(size));
}
for (const directory of ["background", "shared", "content", "popup", "tests"]) {
  for (const file of fs.readdirSync(path.join(root, directory)).filter((file) => file.endsWith(".js"))) {
    const filename = path.join(root, directory, file);
    const source = fs.readFileSync(filename, "utf8");
    new vm.Script(source, { filename });
    if (directory === 'background' && file === 'labelReminders.js') {
      assert.ok(!/\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|setInterval|eval)\s*\(/.test(source));
      assert.ok(source.includes("origin = 'https://gmail.googleapis.com'"), 'Label requests use only the documented Gmail API');
      assert.ok(source.includes("fields: 'internalDate'"), 'Message requests exclude bodies and headers');
    } else if (directory === 'background' && file === 'billing.js') {
      assert.ok(!/\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|setInterval|eval)\s*\(/.test(source));
      assert.ok(source.includes("config.apiOrigin + '/api/billing/'"), 'Worker requests are scoped to our billing service');
    } else if (directory === 'content' && file === 'threadPdf.js') {
      assert.ok(!/\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|setInterval|eval)\s*\(/.test(source));
      assert.equal([...source.matchAll(/\bfetch\s*\(/g)].length, 1);
      assert.ok(source.includes('new URL(accountPath, gmail)') &&
        source.includes('const gmail = "https://mail.google.com"') &&
        source.includes('mode: "same-origin", redirect: "error"'), 'PDF requests stay in the active Gmail account');
    } else assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|setInterval|eval)\s*\(/.test(source), `Unexpected networking, polling, or eval in ${file}`);
  }
}
console.log("Manifest, resource paths, icon dimensions, JavaScript syntax, and minimal-permission checks passed.");
const result = spawnSync(process.execPath, ["--test", "tests/settings.test.cjs"], { cwd: root, stdio: "inherit" });
process.exitCode = result.status ?? 1;
