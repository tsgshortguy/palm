// Palm browser shell: tabs, URL bar, proxy bootstrap. No framework, no build step.
import { BareMuxConnection } from "/baremux/index.mjs";

const PREFIX = "/uv/service/";
const $ = (id) => document.getElementById(id);
const store = {
  get: (k, d) => localStorage.getItem("palm:" + k) ?? d,
  set: (k, v) => localStorage.setItem("palm:" + k, v),
};

// First visit on a weak machine: turn on Lite mode automatically.
if (store.get("lite") == null && ((navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2)) {
  store.set("lite", "1");
  document.documentElement.classList.add("lite");
}

// Ultraviolet's XOR codec (same as Ultraviolet.codec.xor) so the shell doesn't need the 200 KB bundle.
const xor = {
  encode(s) {
    return encodeURIComponent([...s].map((c, i) => (i % 2 ? String.fromCharCode(c.charCodeAt(0) ^ 2) : c)).join(""));
  },
  decode(s) {
    const [input, ...search] = s.split("?");
    return decodeURIComponent(input).split("").map((c, i) => (i % 2 ? String.fromCharCode(c.charCodeAt(0) ^ 2) : c)).join("") +
      (search.length ? "?" + search.join("?") : "");
  },
};

const ENGINES = {
  duckduckgo: "https://duckduckgo.com/?q=%s",
  google: "https://www.google.com/search?q=%s",
  bing: "https://www.bing.com/search?q=%s",
  brave: "https://search.brave.com/search?q=%s",
};
const INTERNAL = { home: "/home.html", games: "/games.html", settings: "/settings.html" };

// ---------- proxy bootstrap ----------
let proxyReady = null;
function startProxy() {
  if (proxyReady) return proxyReady;
  proxyReady = (async () => {
    if (!("serviceWorker" in navigator)) throw new Error("This browser can't run Palm's proxy (no service workers). Try an up-to-date Chrome, Edge or Firefox, and make sure the site is on https.");
    const reg = await navigator.serviceWorker.register("/uv/sw.js", { scope: PREFIX });
    const sw = reg.active || reg.installing || reg.waiting;
    if (sw && sw.state !== "activated") {
      await new Promise((r) => sw.addEventListener("statechange", () => sw.state === "activated" && r()));
    }
    const conn = new BareMuxConnection("/baremux/worker.js");
    const wisp = (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wisp/";
    if ((await conn.getTransport()) !== "/epoxy/index.mjs") await conn.setTransport("/epoxy/index.mjs", [{ wisp }]);
  })();
  proxyReady.catch((e) => { proxyReady = null; toast(e.message || String(e)); });
  return proxyReady;
}

// ---------- url helpers ----------
function toTarget(input) {
  const q = input.trim();
  if (!q) return null;
  if (q.startsWith("palm://")) return q;
  if (/^https?:\/\//i.test(q)) return q;
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(q) && !q.includes(" ")) return "https://" + q;
  if (/^localhost(:\d+)?/.test(q)) return "http://" + q;
  return (ENGINES[store.get("engine", "duckduckgo")] || ENGINES.duckduckgo).replace("%s", encodeURIComponent(q));
}
function srcFor(target) {
  if (target.startsWith("palm://")) {
    const [, page, rest] = target.match(/^palm:\/\/([^/]+)\/?(.*)$/) || [];
    if (page === "game" && rest) return "/games/" + encodeURIComponent(rest) + "/";
    return INTERNAL[page] || INTERNAL.home;
  }
  return PREFIX + xor.encode(target);
}
function displayFor(win) {
  try {
    const { pathname, search, hash } = win.location;
    if (pathname.startsWith(PREFIX)) return xor.decode(pathname.slice(PREFIX.length) + search) + hash;
    if (pathname.startsWith("/games/")) return "palm://game/" + pathname.split("/")[2];
    for (const [k, v] of Object.entries(INTERNAL)) if (pathname === v) return "palm://" + k;
    return "palm://home";
  } catch { return null; }
}

// ---------- tabs ----------
const tabs = [];
let active = null;
let seq = 0;

function makeTab(target, { background = false } = {}) {
  const t = { id: ++seq, url: target, title: "New tab" };
  t.frame = document.createElement("iframe");
  t.frame.setAttribute("allow", "fullscreen; autoplay; clipboard-write; gamepad");
  t.el = document.createElement("div");
  t.el.className = "tab";
  t.el.setAttribute("role", "tab");
  t.el.innerHTML = '<span class="badge"></span><span class="name"></span><button class="x" title="Close tab" aria-label="Close tab">×</button>';
  t.el.addEventListener("mousedown", (e) => { if (e.button === 1) { e.preventDefault(); closeTab(t); } });
  t.el.addEventListener("click", (e) => (e.target.classList.contains("x") ? closeTab(t) : select(t)));
  t.frame.addEventListener("load", () => onLoad(t));
  $("frames").appendChild(t.frame);
  $("tabs").appendChild(t.el);
  tabs.push(t);
  navigate(t, target);
  if (!background || !active) select(t);
  return t;
}

async function navigate(t, target) {
  if (!target) return;
  t.url = target;
  const internal = target.startsWith("palm://");
  setLoading(t, true);
  paint(t);
  if (!internal) {
    try { await startProxy(); } catch { setLoading(t, false); return; }
  }
  t.frame.src = srcFor(target);
}

function onLoad(t) {
  setLoading(t, false);
  const win = t.frame.contentWindow;
  const url = displayFor(win);
  if (url) t.url = url;
  try { t.title = win.document.title || prettyHost(t.url); } catch { t.title = prettyHost(t.url); }
  paint(t);
  hookFrame(t, win);
}

// Keep popups and target=_blank links inside Palm tabs.
function hookFrame(t, win) {
  try {
    if (win.__palmHooked) return;
    win.__palmHooked = true;
    win.document.addEventListener("keydown", shortcuts, true);
    win.document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[target=_blank]");
      if (!a || !a.href) return;
      e.preventDefault();
      const u = new URL(a.href, win.location.href);
      const tab = makeTab("palm://home", { background: false });
      tab.frame.src = u.origin === location.origin ? u.pathname + u.search + u.hash : srcFor(u.href);
    }, true);
    if (!win.location.pathname.startsWith(PREFIX)) return;
    win.open = (u) => {
      if (!u) return null;
      let real = String(u);
      try {
        const abs = new URL(real, win.location.href);
        real = abs.origin === location.origin && abs.pathname.startsWith(PREFIX) ? xor.decode(abs.pathname.slice(PREFIX.length) + abs.search) : new URL(real, displayFor(win)).href;
      } catch {}
      makeTab(real);
      return null;
    };
  } catch {}
}

function prettyHost(u) {
  if (u.startsWith("palm://")) {
    const p = u.slice(7).split("/");
    return p[0] === "game" ? "Game" : p[0][0].toUpperCase() + p[0].slice(1);
  }
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
}

function paint(t) {
  const badge = t.el.querySelector(".badge");
  const internal = t.url.startsWith("palm://");
  if (internal) badge.innerHTML = '<img src="/assets/logo.svg" alt="">';
  else badge.textContent = (prettyHost(t.url)[0] || "?").toUpperCase();
  t.el.querySelector(".name").textContent = t.title;
  t.el.title = t.title;
  if (t === active) {
    if (document.activeElement !== $("url")) $("url").value = t.url === "palm://home" ? "" : t.url;
    $("lock").textContent = !internal && t.url.startsWith("https:") ? "🔒" : "";
    document.title = t.title && t.title !== "New tab" ? t.title + " · Palm" : "Palm";
  }
}

function setLoading(t, on) {
  t.el.classList.toggle("loading", on);
  t.loading = on;
  if (t === active) bar(on);
}
function bar(on) {
  const b = $("loadbar");
  b.classList.remove("done");
  if (on) { b.classList.remove("on"); void b.offsetWidth; b.classList.add("on"); }
  else { b.classList.add("done"); b.classList.remove("on"); }
}

function select(t) {
  active = t;
  for (const x of tabs) {
    const on = x === t;
    x.el.classList.toggle("active", on);
    x.el.setAttribute("aria-selected", on);
    x.frame.classList.toggle("active", on);
  }
  t.el.scrollIntoView({ block: "nearest", inline: "nearest" });
  bar(!!t.loading);
  paint(t);
  if (t.url === "palm://home") setTimeout(() => $("url").focus(), 0);
}

function closeTab(t) {
  const i = tabs.indexOf(t);
  tabs.splice(i, 1);
  t.frame.remove();
  t.el.remove();
  if (!tabs.length) return makeTab("palm://home");
  if (t === active) select(tabs[Math.min(i, tabs.length - 1)]);
}

// Track in-page navigations (single-page apps change URL without a load event).
setInterval(() => {
  if (!active) return;
  const u = displayFor(active.frame.contentWindow);
  let title = active.title;
  try { title = active.frame.contentWindow.document.title || title; } catch {}
  if ((u && u !== active.url) || title !== active.title) {
    if (u) active.url = u;
    active.title = title;
    paint(active);
  }
}, 1000);

// ---------- toolbar ----------
const win = () => active && active.frame.contentWindow;
$("omni").addEventListener("submit", (e) => {
  e.preventDefault();
  const target = toTarget($("url").value);
  if (target) { navigate(active, target); $("url").blur(); active.frame.focus(); }
});
$("url").addEventListener("focus", () => $("url").select());
$("back").onclick = () => { try { win().history.back(); } catch {} };
$("fwd").onclick = () => { try { win().history.forward(); } catch {} };
$("reload").onclick = () => { setLoading(active, true); try { win().location.reload(); } catch { navigate(active, active.url); } };
$("home").onclick = () => navigate(active, "palm://home");
$("brand").onclick = () => navigate(active, "palm://home");
$("newtab").onclick = () => makeTab("palm://home");
$("games").onclick = () => openInternal("palm://games");
$("settings").onclick = () => openInternal("palm://settings");
$("full").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $("frames").requestFullscreen?.());

function openInternal(target) {
  const existing = tabs.find((t) => t.url === target);
  if (existing) return select(existing);
  if (active && active.url === "palm://home") navigate(active, target);
  else makeTab(target);
}

function shortcuts(e) {
  if (!e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "t") { e.preventDefault(); makeTab("palm://home"); }
  else if (k === "w") { e.preventDefault(); closeTab(active); }
  else if (k === "l") { e.preventDefault(); $("url").focus(); }
  else if (/^[1-9]$/.test(k) && tabs[k - 1]) { e.preventDefault(); select(tabs[k - 1]); }
}
document.addEventListener("keydown", shortcuts);

let toastTimer;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4500);
}

// API for Palm's own pages (home, games, settings) running in tabs.
window.palm = {
  go(input, newTab = false) {
    const target = toTarget(input);
    if (!target) return;
    newTab ? makeTab(target) : navigate(active, target);
  },
  openGame(id) { const t = "palm://game/" + id; active && active.url === "palm://home" ? navigate(active, t) : makeTab(t); },
  setLite(on) { store.set("lite", on ? "1" : "0"); document.documentElement.classList.toggle("lite", on); },
  toast,
  engines: Object.keys(ENGINES),
};

// Boot: open a tab (or the page given in ?go=) and warm up the proxy in the background.
const start = new URLSearchParams(location.search).get("go");
makeTab(start ? toTarget(start) : "palm://home");
startProxy().catch(() => {});
