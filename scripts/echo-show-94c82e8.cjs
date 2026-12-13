// OpenFrame home release 94c82e8 only. Run in the Cosmos OpenFrame app container.
// Run with node echo-show-94c82e8.cjs [check|install|undo] in /app. Default is read-only.
const fs = require("node:fs");
const crypto = require("node:crypto");
const path = require("node:path");
const assert = require("node:assert/strict");
const operation = process.argv[2] || "check";
assert.ok(["check","install","undo"].includes(operation), "Use check, install or undo");
const entry = path.resolve("public/index.html");
const jsName = "index-Ct7u0Q85.js";
const jsFile = path.resolve("public/assets",jsName);
const marker = '<script type="module" crossorigin src="/assets/' + jsName + '">';
const sum = value => crypto.createHash("sha256").update(value).digest("hex");
const expectedEntry = "85686eb3de1e133cfb0d10c42d75740cc68e973438b0ef820741fe26a1c2266c";
const expectedJs = "ca6e1122b91522d973bdae3a8bf33324907e949ccb51d90dd3c12a65cc412e04";
function echoStartup() {
(() => {
  // apps/web/src/lib/cloud.ts
  var rawBase = "/";
  var appBasePath = rawBase.endsWith("/") ? rawBase.slice(0, -1) : rawBase;
  function appRelativePath(pathname = window.location.pathname) {
    if (appBasePath && (pathname === appBasePath || pathname.startsWith(`${appBasePath}/`))) {
      return pathname.slice(appBasePath.length) || "/";
    }
    return pathname;
  }
  function isKioskRoute(pathname) {
    return appRelativePath(pathname).startsWith("/kiosk/");
  }

  // apps/web/src/lib/alexa-storage.ts
  function memoryStorage() {
    const entries = /* @__PURE__ */ new Map();
    return {
      get length() {
        return entries.size;
      },
      key: (index) => {
        var _a;
        return (_a = Array.from(entries.keys())[index]) != null ? _a : null;
      },
      getItem: (key) => {
        var _a;
        return (_a = entries.get(String(key))) != null ? _a : null;
      },
      setItem(key, value) {
        entries.set(String(key), String(value));
      },
      removeItem(key) {
        entries.delete(String(key));
      },
      clear() {
        entries.clear();
      }
    };
  }
  function ensureStorage(name) {
    try {
      const storage = window[name];
      const probe = "openframe.alexa.probe";
      const previous = storage.getItem(probe);
      storage.setItem(probe, previous != null ? previous : "1");
      if (previous === null) storage.removeItem(probe);
    } catch {
      Reflect.defineProperty(window, name, { configurable: true, value: memoryStorage() });
    }
  }
  if (isKioskRoute() && new URLSearchParams(window.location.search).get("alexa") === "1") {
    ensureStorage("localStorage");
    ensureStorage("sessionStorage");
  }

  // apps/web/src/lib/alexa-keepalive.ts
  var FLAG_KEY = "openframe.alexa";
  var ALEXA_SCRIPT = "https://cdn.html.games.alexa.a2z.com/alexa-html/latest/alexa-html.js";
  var HEARTBEAT_MS = 6e4;
  function launchedByAlexa() {
    if (new URLSearchParams(window.location.search).get("alexa") === "1") {
      try {
        sessionStorage.setItem(FLAG_KEY, "1");
      } catch {
      }
      return true;
    }
    try {
      return sessionStorage.getItem(FLAG_KEY) === "1";
    } catch {
      return false;
    }
  }
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }
  async function startAlexaKeepAlive() {
    if (!launchedByAlexa()) return;
    try {
      await loadScript(ALEXA_SCRIPT);
      if (!window.Alexa) return;
      const { alexa } = await window.Alexa.create({ version: "1.1" });
      document.documentElement.classList.add("on-alexa");
      alexa.skill.onMessage((msg) => {
        if ((msg == null ? void 0 : msg.type) === "reload") window.location.reload();
      });
      const ping = () => alexa.skill.sendMessage({ type: "heartbeat" });
      ping();
      setInterval(ping, HEARTBEAT_MS);
    } catch (err) {
      console.warn("[alexa] keep-alive unavailable:", err);
    }
  }

  // <stdin>
  if (isKioskRoute() && new URLSearchParams(location.search).get("alexa") === "1") void startAlexaKeepAlive();
})();

}
const injection = '<script data-openframe-echo="94c82e8">(' + echoStartup.toString() + ')();</script>\n    ';
const stat = fs.lstatSync(entry);
assert.ok(stat.isFile() && fs.lstatSync(jsFile).isFile(), "Expected regular files");
const current = fs.readFileSync(entry,"utf8");
assert.equal(sum(fs.readFileSync(jsFile)),expectedJs,"Unexpected app bundle. No changes made");
const active = current.includes(injection + marker);
const original = active ? current.replace(injection,"") : current;
assert.equal(sum(original),expectedEntry,"This is not the expected OpenFrame index. No changes made");
assert.ok(original.includes(marker), "Missing expected entry script");
const patched = original.replace(marker, () => injection + marker);
if (operation === "check" || (operation === "install") === active) {
  console.log("OpenFrame 94c82e8 verified. Echo hotfix " + (active ? "active" : "inactive") + ".");
} else {
  const desired = operation === "install" ? patched : original;
  const temp = entry + "." + crypto.randomUUID() + ".tmp";
  const fd = fs.openSync(temp,"wx",stat.mode & 0o777);
  try {
    try {
      fs.writeFileSync(fd,desired);
      if(process.platform !== "win32") {
        if(process.getuid()===0) fs.fchownSync(fd,stat.uid,stat.gid);
        fs.fchmodSync(fd,stat.mode & 0o777);
      }
      fs.fsyncSync(fd);
    } finally {fs.closeSync(fd)}
    assert.equal(sum(fs.readFileSync(temp)),sum(desired),"Verification failed");
    assert.equal(sum(fs.readFileSync(entry)),sum(current),"Entry changed while preparing update");
    fs.renameSync(temp,entry);
    assert.equal(sum(fs.readFileSync(entry)),sum(desired),"Check the served index");
  } finally {
    if(fs.existsSync(temp)) fs.unlinkSync(temp);
  }
  console.log(operation === "install" ? "Echo startup installed and verified." : "Original index restored and verified.");
}
