/* VIBES — عامل خدمة بوابة الملّاك: تثبيت كتطبيق + صفحة دون اتصال.
 * لا يخزّن طلبات الـ API أبداً (بيانات حية وخاصة). */
const VERSION = "owner-v1";
const SCOPE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
const OFFLINE = `${SCOPE}/offline.html`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll([OFFLINE, `${SCOPE}/icon-192.png`, `${SCOPE}/logo-mark-gold.png`]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api")) return;

  // ملفات البناء الثابتة (مُبصمة) — من الذاكرة أولاً
  if (url.pathname.includes("/_next/static/")) {
    event.respondWith(
      caches.open(VERSION).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // التنقل — الشبكة أولاً ثم صفحة دون اتصال
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
  }
});
