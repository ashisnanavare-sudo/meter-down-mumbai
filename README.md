# Meter Down Mumbai — Open-World Auto Driver 3D

A playable, offline-capable **3D Open-World Mumbai Auto-Rickshaw Driving Simulator** built by preserving and upgrading the existing **Three.js + Vanilla HTML/CSS/JS + Web Audio + PWA** stack, packaged with a signed native **Android APK** wrapper.

> **Architecture Note:** Per the upgrade specification, Three.js, Vanilla JavaScript, HTML/CSS, the existing 3D auto model, save compatibility, PWA service worker, and Android APK wrapper were preserved and upgraded rather than rebuilt from scratch in another engine.

## Features (v2.0.0 Upgrade)

### Open-World Mumbai Map (20 Connected Areas — Stylised Grid)
A connected **5×5 arterial road grid** with chunk-based two-tier LOD streaming (`highGroup` detailed blocks nearby, `lowGroup` proxy meshes mid-distance, hidden far away), 25 signalised intersections with zebra crossings, left-hand Indian traffic, bus stops, market stalls, 6 fuel/CNG stations, 3 garages, 6 auto stands, coastal seawall, elevated Metro viaduct, Bandra-Worli Sea Link pylons, CSMT station, and Gateway of India.

- **Original 9 locations (preserved & upgraded):** Ghatkopar, Kurla, Andheri, Bandra, Dadar, CSMT, Marine Drive, Gateway of India, Bandra-Worli Sea Link.
- **Expanded 11 locations:** Powai, Vikhroli, Sion, Chembur, Santacruz, Juhu, Worli, Lower Parel, Fort, Colaba, BKC.

> *Geographic honesty note:* Locations are arranged on an original, stylised 5×5 game grid for smooth mobile driving and BFS road-network GPS pathfinding — not a 1:1 GPS replica of Mumbai street geometry.

### Auto-Rickshaw Driving & Camera
- Detailed black-and-yellow Kaali-Peeli 3-wheel auto with clear hollow 4-bar windshield frame, animated monsoon wiper, pivoting front wheel/handlebar, spinning rear wheels, spring suspension pitch/roll/bump response, headlights (`SpotLight` + halos), brake lights, blinking left/right indicators with relay clicks, fuel consumption, collision damage, and repair.
- Natural steering return, configurable steering sensitivity, and adjustable camera smoothness.
- **3 Camera Views:** Close Chase, Wide Chase, and **Interior Cockpit** (unobstructed forward view through transparent windshield).

### Passenger Missions & Configurable Fare Meter Economy
- **Primary gameplay loop:** Accept rides → drive to pickup beacon → `PICK UP` → meter flag drops down → BFS GPS route to drop-off → `DROP OFF` → fare collected & saved to Mission History.
- **Configurable `FARE_RULES`** in `js/data.js`: base fare (`₹23`), distance rate, waiting charge, night surcharge, monsoon bonus, fuel/repair costs, and 8 ride types (`short`, `long`, `station`, `market`, `airport`, `tourist`, `night`, `rain`).
- **Economy Summary:** Tracks Today's Earnings, Total Earned, Fuel Spent, Repairs, and Garage Spend.

### Traffic AI & Pedestrians
- Object-pooled **BEST buses**, Kaali-Peeli taxis, private cars, **delivery vans**, trucks, motorcycles, scooters, and other auto-rickshaws.
- Indian left-hand lane driving, red/amber/green signals at the nearest intersection (`getNearestIntersection`), safe following distances behind both the player and other lane traffic, and simplified updates for distant vehicles.
- Articulated sidewalk pedestrians with configurable density reduced automatically on `LOW` graphics.

### Garage & Auto Customisation
- Live 3D rotating preview while customising **Auto Colour**, **Canopy Colour**, **Seat Design**, **Wheel Customisation**, **Headlight Colour**, and **Horn Selection**.
- 6 performance upgrades (Engine, Brakes, Handling/Steering, Suspension, Fuel Tank, Armor/Body) plus Fuel/CNG & Repair service buttons.

### Graphics, Languages, Controls & Offline PWA / APK
- **Graphics Presets:** Strictly **`LOW`** and **`MEDIUM`** with automatic FPS monitoring and dynamic resolution scaling (optional `Show FPS` HUD toggle). Any legacy saved `'HIGH'` setting migrates safely to `'MEDIUM'`.
- **Languages:** English (`en`), Marathi (`mr`), and Hindi (`hi`) via `js/i18n.js`.
- **Weather & Day/Night:** Sunny, Cloudy, and Monsoon Rain (wet road roughness, raindrops, wiper animation, streetlights, dynamic headlights) plus toggleable Day/Night cycle.
- **Mobile Landscape Controls:** Multi-touch pointer tracking (`pointerId` sets), adjustable layout (`Compact`, `Standard`, `Wide`), `safe-area-inset` margins, desktop keyboard fallback (`WASD`/Arrows, `Space`, `H`, `C`, `E`, `Q`/`Z`, `L`, `P`/`Esc`).
- **Versioned Save System (`v2`):** Safe migration from `mumbai_auto_driver_3d_save_v1` → `mumbai_auto_driver_3d_save_v2`, clamping/validation, corruption recovery, `CONTINUE / PLAY`, `NEW GAME`, and two-tap `RESET SAVE` confirmation.
- **Offline Support:** Bundled local `vendor/three.module.js`, network-first `sw.js` (`v9`) with offline cache fallback, and signed landscape fullscreen Android APK (`mumbai-auto-driver-3d.apk`) with embedded loopback HTTP server and hardware Back-button integration (`window.__handleAndroidBack`).

## Links
- **Live Web / PWA:** https://ashisnanavare-sudo.github.io/meter-down-mumbai/
- **Direct Android APK (v2.0.0):** https://ashisnanavare-sudo.github.io/meter-down-mumbai/mumbai-auto-driver-3d.apk
- **GitHub Repository:** https://github.com/ashisnanavare-sudo/meter-down-mumbai

## Android APK Build & Install
### Install on Phone
1. Download `mumbai-auto-driver-3d.apk` onto your Android phone.
2. Tap the file and allow **"Install unknown apps"** if prompted.
3. Open **Meter Down Mumbai** (launches in landscape fullscreen, works offline).

### Rebuild Locally (Android SDK 35 + Java 21)
```bash
cd /home/antigravity/mumbai-auto-driver-android
bash build_apk.sh
```
The script compiles resources with `aapt2`, compiles `MainActivity.java`, converts to DEX with `d8`, packs and `zipalign`s, signs to a temporary `mumbai-auto-driver-3d-next.apk`, verifies with `apksigner verify`, and only replaces `mumbai-auto-driver-3d.apk` after verification passes.

## Honest Scope Notes
- Vehicle physics use a custom responsive 3-wheel simulation model with spring suspension rather than a third-party rigid-body engine.
- Textures and landmarks are procedural canvas/Three.js assets optimised for offline mobile WebGL without external CDNs.
- Automated module/DOM/save-migration checks, `apksigner verify`, and headless browser regression testing passed; physical Android device testing is still recommended to validate real-device frame rates, touch ergonomics, and Android Back-button UX.
