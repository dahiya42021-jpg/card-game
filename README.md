# Surri

Offline card game (4 players, 2 teams, boli + colour + kaat). Tum + Priya vs Rohan + Amit (computer).

## Chalane ka tarika

Browser mein (turant test): `www/index.html` ko kholo. Auto-save localStorage mein hota hai.

Rules test (AI vs AI, 400 games): `npm test`

## Android APK

Option A, bina Android Studio ke: GitHub par repo daalo, Actions tab mein "Build Android APK" chalao,
`colour-bol-debug-apk` download karke phone mein install karo.

Option B, apne computer par (Node 18+, Java 17, Android SDK):

    npm install
    npx cap add android
    npx cap sync android
    cd android && ./gradlew assembleDebug

APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## Files

- `www/engine.js`  game ke saare rules (bina screen ke, testable)
- `www/index.html` screen aur touch controls
- `test/sim.js`    rules ka automatic test

## Patte (cards)

`www/cards/` mein 52 patte ki images hain (naam: suit + rank, jaise `S14.webp` = Hukum ka Ikka, `H12.webp` = Paan ki Rani;
J=11, Q=12, K=13, A=14; S=Hukum, H=Paan, D=Eent, C=Chidi). Inhe badalne se game ke patte badal jate hain.
Menu ke "Purane" option mein code se bane patte bhi hain.
