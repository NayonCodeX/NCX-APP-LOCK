# 🔒 App Lock — PIN & Pattern Security

**App Lock** by [Nayon Ahamed — NayonCodeX](https://github.com/NayonCodeX) is a premium privacy and security app: lock your apps with a **PIN** or a **pattern**, hide private apps in a **vault**, and catch intruders with a built-in **attempt log**. This is the free web / PWA demo version — it works in any modern browser, installs on your phone, and runs fully offline.

## 🌐 Live Demo

**[Try App Lock live](https://nayoncodex.github.io/NCX-APP-LOCK/)** — the app runs directly in your browser via GitHub Pages, no download needed.

## ⬇️ Download

**[⬇️ Download App Lock (ZIP)](https://github.com/NayonCodeX/NCX-APP-LOCK/archive/refs/heads/main.zip)** — one click, the whole app downloads as a ZIP file. Unzip it and open `index.html` — no install, no build step, no account needed.

Or on GitHub: click the green **Code** button → **Download ZIP**.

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

## 👤 Author

Made by Nayon Ahamed — [NayonCodeX](https://github.com/NayonCodeX) — [Facebook](https://facebook.com/NayonAhamedOfficial)

## 📄 License

Free to use and share. Made in Bangladesh 🇧🇩
