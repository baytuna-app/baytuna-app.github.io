// يحفظ واجهة التطبيق في الجهاز ليعمل بلا إنترنت. المصحف والترجمات والتلاوات تُحفظ عند أول استخدام.
const CACHE = "baytuna-shell-v10", RT = "baytuna-data";
const FILES = ["./", "./index.html", "./config.js", "./i18n.js", "./platform.js", "./content.js", "./app.js", "./translate.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of FILES) { try { const r = await fetch(new Request(f, { cache: "reload" })); if (r.ok) await c.put(f, r); } catch {} }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== RT).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // Firebase وGoogle Fonts من الشبكة
  if (e.request.headers.has("range")) return; // تشغيل الصوت بالمقاطع
  const data = /\.(json|mp3)$/.test(url.pathname) && !url.pathname.endsWith("manifest.webmanifest");
  if (data) { // البيانات الكبيرة: من الحفظ أولاً، وإلا من الشبكة ثم تُحفظ
    e.respondWith(caches.open(RT).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // الواجهة: الشبكة أولاً لتصل التحديثات، والحفظ عند انقطاع الإنترنت
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) caches.open(CACHE).then((c) => c.put(e.request.mode === "navigate" ? "./index.html" : e.request, r.clone())); return r; })
    .catch(async () => (await caches.match(e.request)) || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error())));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const tabs = ["today", "pray", "quran", "ibada", "tasks", "home", "lang", "mem", "more"];
  const tab = e.notification.data && tabs.includes(e.notification.data.tab) ? e.notification.data.tab : "today";
  const url = "./#" + tab;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (cs) => {
    if (!cs.length) return self.clients.openWindow(url);
    const c = cs[0];
    await c.focus();
    if ("navigate" in c) { try { await c.navigate(url); } catch {} }
  }));
});
