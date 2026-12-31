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

### Semi-Realistic 3D Graphics (v2.1.0 Upgrade)
- **Procedural PBR Textures (`js/textures.js`):** 512×1024 weathered asphalt (tar cracks, repair patches, tire-wear polish, shoulder dust, puddle roughness maps), 512×512 interlocking paver sidewalks (+ bump map), hashed yellow intersection boxes, weathered black/yellow curbs, 512×512 multi-story residential/heritage/glass building facades with **warm night window `emissiveMap` glow**, colorful ground-floor shopfronts with rolling corrugated shutters, rooftop ad hoardings, Indian road signs (`40`, `No Parking`, warning), and soft radial contact shadow.
- **Modular Mumbai Buildings & `THREE.InstancedMesh` (`js/world.js`):** Shared PBR material pool + shopfront plinths, awnings, floor cornices, rooftop parapets, lift penthouses, instanced **blue Sintex water tanks**, **AC condenser units**, **manhole covers**, **storm-drain grates**, and **speed breakers**. Dense sidewalks with curved coconut palms, leafy banyan/rain shade trees, BEST bus shelters, street vendor carts, parked commuter motorcycles, electric poles + overhead `LineSegments` wires, and police barricades.
- **Natural Sky & Lighting (`js/game.js`):** Warm coastal Mumbai daylight (no bright cyan sky), painted cloud wisps, golden-hour sunset, cloudy overcast, dark monsoon rain with glossy wet-road sheen, dusk/night window glow, balanced hemisphere/sun/rim lighting, crisp shadow bias, and live `window.__perfStats` telemetry.

### Vehicle Realism Upgrade V3 — Mumbai Traffic Pack (`js/vehicles.js`)
- **Sculpted Bajaj RE Auto-Rickshaw (`createPlayerAutoV3`):** Beveled `ExtrudeGeometry` sloped front nose, sweeping yellow upper cowl, hollow 4-bar windshield frame with clear glass & slim parked wiper, arched black rexine canopy with white piping and translucent rear window, front telescopic fork & pivoting fender, rounded chrome headlight bezels, amber indicators, raised glowing digital meter console (`METER ₹ 23.0`), chrome passenger grab rails, exhaust muffler, rear reflector strips, `MH 01 AU 2026` plate, lug-cap 3 wheels, and soft contact shadow.
- **3 Distinct Recognisable Mumbai BEST Buses:**
  - **BEST Red-and-White Single-Decker** (rooftop AC pod, BEST livery band, LED destination board, folding doors, mirrors, bumpers, 4 rotating dual-rear wheels, visible red interior seats).
  - **BEST Red-and-White Double-Decker** (hollow open upper & lower window bays with clear sky-tinted glass showing rows of red passenger seats, front/rear glowing `DOUBLE DECKER` LED boards, white divider belt, 6 rotating wheels on 3 axles).
  - **Modern e-BEST Electric City Bus** (aerodynamic red shell, blue/white zero-emission stripe, rooftop battery fairing, hollow panoramic window bay showing blue passenger seats, LED DRL strips, rear LED light bar, 6 rotating wheels).
- **Diverse Traffic Pack:** Mumbai Kaali-Peeli taxi (`TAXI` roof beacon, chrome grille/bumpers, 4 wheels), modern hatchback/sedan, Tata Ace delivery van, Eicher mini goods truck (6 wheels + chrome bullbar), sculpted traffic auto-rickshaws (3 wheels), commuter motorcycles, and delivery scooters with cargo box.
- **Dynamic Animations:** Rotating wheels (`userData.wheels`) and reactive brake lights (`userData.brakeMat`) on all moving traffic vehicles when slowing down or stopped at red signals/behind traffic.

### Sunny Neighborhood Streetscape, Homes & Foliage (v3.1.0 Upgrade)
- **Bright Daylight Road & Curbs (`js/textures.js`):** Cleaner medium-slate asphalt (`#40454b`) with fine grain and subtle branching hairline cracks, bright yellow curb-edge stripes, crisp dashed white lane lines, **high-contrast alternating black-and-white concrete curbs**, and warm light-grey tiled sidewalks.
- **Pitched-Roof Homes, Eateries & Workshops (`js/models.js`, `js/world.js`):** Street-facing low-rise frontages lining every city block right in front of the taller Mumbai apartment towers:
  - **Neighborhood cottages/homes** with sloped terracotta-tiled roofs, closed gable ends, carved wooden double doors with brass handles, shuttered windows, and concrete stoops.
  - **Open-front eateries** (`UDUPI HOTEL`, `VADA PAV & CHAI`, `SHREE BAKERY`) with sloped terracotta roofs, **green-and-yellow striped awnings**, wooden dining benches/counters, and potted plants.
  - **2-story weathered workshops** (`AUTO WORKSHOP`, `TYRE & PUNCTURE`) with half-rolled metal shutters, upper balcony, and pitched roof.
- **Lush Foliage & Heritage Lamps:** Textured bark spreading sunlit avenue trees, ringed-trunk curved coconut palms, **heritage dark-green & gold lantern lamp posts**, and **concrete planter boxes bursting with pink bougainvillea flowers** lining the curbs.
- **Bright Morning Default & Sky (`js/save.js`, `js/game.js`):** New games start at **09:30 AM** (`timeOfDay: 9.5`) under a crisp blue sky (`#4f8ed6 → #eef5fb`) with multi-puff white cumulus clouds and warm crisp daylight sunlight.

### Graphics & Racing Mode Upgrade (v4.0.0)
- **South Mumbai Reference Streetscape (`js/textures.js`, `js/models.js`):** Iconic **black-and-yellow striped curbs**, **warm sunlit sandstone sidewalks**, coarse sunlit asphalt with hairline cracks, and upgraded **Marathi + English street carts** (`भेळ पुरी · Bhel`, green `नारळ पाणी` tender-coconut cart with stacked coconuts, and `वडा पाव · Chai`).
- **Auto & Traffic Polish (`js/vehicles.js`, `js/game.js`):** Added functional **white reverse lights** (`revLensMat`) and live **gear indicator** (`R` / `N` / `1`–`4`) on the HUD, plus animated wheel spin and reactive brake lights across traffic vehicles.
- **New Racing Mode (`js/racing.js`):** Accessible via the **RACING MODE** button on the Main Menu, reusing the connected 5×5 Mumbai road grid (zero extra map download!) with 4 closed-loop circuits (`Dadar Circuit`, `Coastal Sea Link Run`, `Suburban Express`, `South Mumbai Heritage GP`):
  - **Quick Race:** Player vs 3–5 AI auto-rickshaws in distinct liveries with `3-2-1-GO!` countdown, live position, lap counter, Start/Finish arch, results screen & `₹` rewards.
  - **Time Trial:** Solo sprint against the clock with saved personal best times per circuit.
  - **Checkpoint Race:** Glowing 3D checkpoint gates with countdown bonus timer.
  - **Championship:** 3-round points series (`Dadar Circuit` → `Coastal Sea Link Run` → `South Mumbai Heritage GP`) with standings, bonus payout, and unlockable Gold Trophy badge.
- **Racing AI & Audio:** 3–5 AI auto-rickshaws with `Easy` / `Normal` / `Hard` difficulty, smooth steering, corner slowdowns, lateral collision avoidance, rotating wheels, brake lights, plus Web Audio countdown beeps, checkpoint chimes, and race finish fanfare.

### Graphics, Languages, Controls & Offline PWA / APK
- **Graphics Presets:** Three presets — **`LOW`**, **`MEDIUM`**, and **`HIGH`** — with automatic device-capability recommendation (`Recommended: LOW/MEDIUM/HIGH` in Settings), live FPS monitoring, and dynamic resolution scaling. `LOW` disables bump maps and secondary chunk detail groups for entry-level phones; `MEDIUM` balances shadows and road detail; `HIGH` enables 2048px shadows, longer view distance, denser traffic/pedestrians, and full reflections.
- **Languages:** English (`en`), Marathi (`mr`), and Hindi (`hi`) via `js/i18n.js`.
- **Weather & Day/Night:** Sunny, Cloudy, and Monsoon Rain (wet road roughness, raindrops, wiper animation, streetlights, dynamic headlights) plus toggleable Day/Night cycle.
- **Mobile Landscape Controls:** Multi-touch pointer tracking (`pointerId` sets), adjustable layout (`Compact`, `Standard`, `Wide`), `safe-area-inset` margins, desktop keyboard fallback (`WASD`/Arrows, `Space`, `H`, `C`, `E`, `Q`/`Z`, `L`, `P`/`Esc`).
- **Versioned Save System (`v2`):** Safe migration from `mumbai_auto_driver_3d_save_v1` → `mumbai_auto_driver_3d_save_v2`, clamping/validation, corruption recovery, persistent racing best times/wins/championship progress, `CONTINUE / PLAY`, `NEW GAME`, and two-tap `RESET SAVE` confirmation.
- **Offline Support:** Bundled local `vendor/three.module.js`, network-first `sw.js` (`v15`) with offline cache fallback, and signed landscape fullscreen Android APK (`mumbai-auto-driver-3d.apk`, **v4.0.0**, `versionCode="6"`) with embedded loopback HTTP server and hardware Back-button integration (`window.__handleAndroidBack`).

## Links
- **Live Web / PWA:** https://ashisnanavare-sudo.github.io/meter-down-mumbai/
- **Direct Android APK (v4.0.0):** https://ashisnanavare-sudo.github.io/meter-down-mumbai/mumbai-auto-driver-3d.apk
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
- Automated module/DOM/save-migration/racing checks, `apksigner verify`, and headless browser regression testing passed; physical Android device testing is still recommended to validate real-device frame rates on `LOW`/`MEDIUM`/`HIGH`, touch ergonomics, and Android Back-button UX.
