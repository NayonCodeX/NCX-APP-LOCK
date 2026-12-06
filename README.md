<div align="center">

# 🔒 App Lock

### PIN & Pattern Security — lock your apps, hide private apps in a vault, and catch intruders.

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-Try_it_now-00C853?style=for-the-badge)](https://nayoncodex.github.io/NCX-APP-LOCK/)
[![Download ZIP](https://img.shields.io/badge/⬇️_Download-ZIP-2962FF?style=for-the-badge)](https://github.com/NayonCodeX/NCX-APP-LOCK/archive/refs/heads/main.zip)
[![PWA](https://img.shields.io/badge/PWA-Installable-7F52FF?style=for-the-badge)](https://nayoncodex.github.io/NCX-APP-LOCK/)
[![Offline](https://img.shields.io/badge/Offline-100%25-00C853?style=for-the-badge)](https://nayoncodex.github.io/NCX-APP-LOCK/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Platform: Web](https://img.shields.io/badge/Platform-Web-181717?style=for-the-badge)](https://nayoncodex.github.io/NCX-APP-LOCK/)

**[🌐 Try App Lock live](https://nayoncodex.github.io/NCX-APP-LOCK/)** &nbsp;·&nbsp; **[⬇️ Download App Lock (ZIP)](https://github.com/NayonCodeX/NCX-APP-LOCK/archive/refs/heads/main.zip)**

</div>

**App Lock** by [Nayon Ahamed — NayonCodeX](https://github.com/NayonCodeX) is a premium privacy and security app: lock your apps with a **PIN** or a **pattern**, hide private apps in a **vault**, and catch intruders with a built-in **attempt log**. This is the free web / PWA demo version — it works in any modern browser, installs on your phone, and runs fully offline.

---

## 📥 Download

**[⬇️ Download App Lock (ZIP)](https://github.com/NayonCodeX/NCX-APP-LOCK/archive/refs/heads/main.zip)** — one click, the whole app downloads as a ZIP file. Unzip it and open `index.html` — no install, no build step, no account needed.

Or on GitHub: click the green **Code** button → **Download ZIP**.

## 📲 Install on your phone (PWA)

1. Open the **[live app](https://nayoncodex.github.io/NCX-APP-LOCK/)** in Chrome on your phone.
2. Menu → **Add to Home screen** — App Lock installs like a real app.
3. It works **offline** via the service worker — no internet needed after the first load.

## 🖼️ Screenshot

![App Lock — PIN & Pattern Security by Nayon Ahamed](og-image.png)

*Real app preview — the live app at [nayoncodex.github.io/NCX-APP-LOCK](https://nayoncodex.github.io/NCX-APP-LOCK/).*

## ✨ Features

- **PIN lock (4–6 digits)** — on-screen keypad with a shake animation on a wrong entry.
- **Pattern lock (3×3 grid)** — draw your pattern with touch or mouse; the connecting line is drawn live.
- **App locker** — 8 demo apps (Gallery, Messages, Photos, Banking, WhatsApp, Files, Settings, Notes). Switch the lock on per app; tapping a locked app opens the lock screen, and the correct PIN/pattern opens it.
- **App Hider / Vault** — hide any app and it disappears from the main list. Only your PIN or pattern can open the vault.
- **Intruder log** — every failed unlock attempt is recorded with its time and method.
- **5-attempt lockout** — 5 wrong attempts lock the app for 30 seconds, with a live countdown.
- **Change PIN / change pattern** — both require your current PIN/pattern first. Switch between PIN and pattern mode any time, or turn the lock off entirely (also requires your current PIN/pattern).
- **Biometric unlock (real WebAuthn)** — fingerprint / face unlock through your device's platform authenticator when supported. If the device does not support it, the app says so honestly — there is no fake fingerprint button.
- **Offline PWA** — installable, works offline via a service worker, mobile-first design.
- **Bangla + English** — key screens explain themselves in both languages.

## 🚀 How to use

1. **First run:** choose PIN or Pattern, enter it twice to confirm. Your lock is now on.
2. **Lock apps:** on the main screen, use the Lock switch next to each app. Gallery, Banking and WhatsApp start locked.
3. **Open a locked app:** tap Open — the lock screen appears. Enter your PIN/pattern (or biometrics) and the app opens.
4. **Hide an app:** tap Hide. It vanishes from the list — tap **Open vault** and unlock to see it again, then Unhide it.
5. **Settings:** change your PIN or pattern, switch lock type, set up biometrics, or turn the lock off. Everything that changes security asks for your current PIN/pattern first.
6. **Intruder log:** tap **Intruder log** to see every failed attempt with its time.
7. **Forgot your PIN/pattern?** There is no recovery by design — use **Reset everything** in Settings to start over.

## 🔐 Security note

- Your PIN or pattern is **never stored in plain text**. Only a **salted SHA-256 hash** (Web Crypto API, with a pure-JavaScript SHA-256 fallback) is kept in `localStorage`.
- Everything — your hash, locked apps, hidden apps, intruder log — stays **on your device**. Nothing is sent to any server.
- This web version is a demo: the "apps" are demo screens. The Android version locks your real apps. A web page cannot lock other apps on your phone, and this app does not pretend otherwise.

## 🛠️ Tech

Plain HTML, CSS and JavaScript — no framework, no build step, no dependencies, no secrets or API keys.

| File | What it is |
| --- | --- |
| `index.html` | Lock screen, apps list, vault, settings, intruder log |
| `app.js` | The whole locker: hashing, keypad, pattern drawing, lockout, vault, WebAuthn |
| `styles.css` | Mobile-first dark theme, phone-like lock screen |
| `manifest.json` | PWA manifest |
| `sw.js` | Service worker — offline caching of the app shell |
| `icon.svg` | Padlock icon |
| `sitemap.xml` / `robots.txt` | Search-engine discoverability |

---

## 👤 Credit

**Made by Nayon Ahamed · NayonCodeX**

- GitHub: https://github.com/NayonCodeX
- Facebook: [Nayon Ahamed](https://facebook.com/NayonAhamedOfficial)

## 📄 License

Free to use and share. Made in Bangladesh 🇧🇩
