const APP_CACHE = "wedding-app-shell-v1";
const AUDIO_CACHE = "wedding-songs-offline-v4";

const APP_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.png"
];

// 1. App ဖိုင်များကို Cache ထဲသို့ ကြိုတင်သိမ်းဆည်းခြင်း
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) => {
      return cache.addAll(APP_ASSETS).catch((err) => {
        console.log("Some assets failed to cache during install:", err);
      });
    })
  );
  self.skipWaiting();
});

// 2. ဗားရှင်းအဟောင်း Cache များကို ရှင်းလင်းခြင်း (Audio Cache ကို မဖျက်ပါ)
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== APP_CACHE && cacheName !== AUDIO_CACHE) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 3. Online/Offline တောင်းဆိုမှုများကို စီမံခန့်ခွဲခြင်း
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Supabase API တောင်းဆိုမှုများကို အင်တာနက်မှ တိုက်ရိုက်ယူမည် (index.html က localStorage ဖြင့် Offline ထိန်းထားပြီးသားဖြစ်သည်)
  if (url.hostname.includes("supabase.co")) {
    return;
  }

  // App UI ဖိုင်များအတွက် Network First (Online ဖြစ်လျှင် အသစ်ဆုံးယူမည်၊ Offline ဖြစ်လျှင် Cache မှ ဖွင့်ပေးမည်)
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && url.origin === self.location.origin) {
          const resClone = networkRes.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(req, resClone));
        }
        return networkRes;
      })
      .catch(() => {
        return caches.match(req).then((cachedRes) => {
          if (cachedRes) return cachedRes;
          if (req.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
      })
  );
});
