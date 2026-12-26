const CACHE_NAME = "wedding-app-shell-v5";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.png"
];

// Install: ဖိုင်အသစ်များကို ချက်ချင်း အသက်သွင်းမည်
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

// Activate: ယခင် Cache အဟောင်းများကို အလိုအလျောက် ဖျက်ပစ်မည်
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== "wedding-songs-offline-v4")
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: အင်တာနက်ရှိလျှင် GitHub မှ ကုဒ်အသစ်ကို အရင်ယူပြီး Offline ဖြစ်မှ Cache ကို သုံးမည်
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  // Supabase API နှင့် Audio ဖိုင်များကို Service Worker မှ ကြားဖြတ်မထိန်းချုပ်ဘဲ ပုံမှန်အတိုင်း လွှတ်ပေးမည်
  if (url.hostname.includes("supabase.co")) {
    return;
  }

  // App UI ဖိုင်များ (index.html, manifest.json စသည်) အတွက် Network-First စနစ်
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match(event.request);
        })
    );
  }
});
