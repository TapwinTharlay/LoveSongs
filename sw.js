const CACHE_NAME = "wedding-app-shell-v5";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => {});
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== "wedding-songs-offline-v4" && key !== "wedding-offline-audio-v1") {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Supabase API နှင့် Audio ဖိုင်များကို Cache ထဲ မထည့်ဘဲ Network မှ တိုက်ရိုက်ယူမည်
  if (url.hostname.includes("supabase.co")) {
    return;
  }

  // App ဖိုင်များ (HTML, CSS, JS, Icon) ကို Cache ထဲမှ ချက်ချင်းထုတ်ပြပြီး နောက်ကွယ်မှ Update လုပ်မည်
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cachedResponse) => {
      const fetchPromise = fetch(req).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return networkResponse;
      }).catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
