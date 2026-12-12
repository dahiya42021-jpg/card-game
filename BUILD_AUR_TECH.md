# Card Game - Project guide (Hinglish)

## Technology
- Game logic: JavaScript (www/engine.js) - Surri, Callbreak, Dusar, Cott ke saare rules + computer players (AI)
- UI: HTML + CSS + JavaScript (www/index.html), ek hi page, canvas nahi, DOM based
- Android app: Capacitor 6 (WebView wrapper) - Android project build ke time GitHub Actions khud banata hai (`npx cap add android`)
- Build: Gradle (Android project ke andar auto-generated), Java 17, Node 20
- Sound: koi audio file nahi; saari awaazein WebAudio API se code mein banti hain (index.html ke `Snd` object mein)
- Card designs: code se (CSS/SVG) + www/cards folder; Card back/table themes index.html mein
- Online mode (naya, abhi test ho raha hai): Node.js server (server/server.js, server/view.js) + `ws` WebSocket library

## Libraries / dependencies (package.json)
- @capacitor/core, @capacitor/android ^6.1.2
- @capacitor/cli ^6.1.2 (dev)
- ws ^8 (sirf server ke liye)

## AndroidManifest.xml
Alag file nahi hai - Capacitor build ke time banata hai. .github/workflows/android.yml usme Landscape + Vibration permission add karta hai.

## APK banane ke tareeke
### A) GitHub Actions (jaise pehle kiya)
1. Poora folder GitHub repo mein upload karo (node_modules chhodkar).
2. Actions tab -> "Run workflow" -> khatam hone par artifact `colour-bol-debug-apk` download karo (zip ke andar app-debug.apk).

### B) Apne computer par
1. Node 20 + Java 17 + Android Studio (SDK) install karo
2. `npm install`
3. `npx cap add android`
4. icons/res/* ko android/app/src/main/res/ mein copy karo, `mipmap-anydpi-v26` folder hata do
5. `npx cap sync android`
6. `cd android && ./gradlew assembleDebug`
7. APK: android/app/build/outputs/apk/debug/app-debug.apk

## Tests
`node test/sim.js`, `sim_dusar.js`, `sim_cb.js`, `sim_cott.js`, `net_test.js`
