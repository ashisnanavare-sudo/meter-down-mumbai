# Mumbai Auto Driver 3D

A playable, offline-capable **3D Open-World Mumbai Auto-Rickshaw Driving Simulator** built by preserving and upgrading the existing Three.js + Vanilla HTML/CSS/JS + Web Audio + PWA stack, packaged with a native **Android APK** wrapper.

> **Architecture Note (Unity vs. Preserved Stack):** Unity is not installed in this environment, and Section 2 of the specification instructs preserving the existing 3D game engine when already present. The existing `Three.js` + `Web Audio` + `PWA` architecture was therefore preserved and upgraded into a full modular open-world simulator, with a reproducible pure-Android-SDK APK build under `mumbai-auto-driver-android/`.

## Implemented Features
- **Connected 3×3 Open-World Mumbai Map** with chunk-based visibility streaming & road-grid GPS pathfinding:
  1. **Ghatkopar** (Metro viaduct corridor & residential towers)
  2. **Kurla** (Railway plaza & market)
  3. **Andheri** (Commercial hub & flyover corridor)
  4. **Bandra** (Station plaza & garage bay)
  5. **Dadar** (TT Circle intersection, central hub & fuel station)
  6. **CST / CSMT** (Gothic domed railway station landmark)
  7. **Marine Drive** (Seawall promenade & coastal road)
  8. **Gateway of India** (Indo-Saracenic monumental arch overlooking the Arabian Sea)
  9. **Bandra-Worli Sea Link** (Cable-stayed suspension pylons along the west coast)
- **Player Auto-Rickshaw (Bajaj RE Kaali-Peeli)**:
  - 3 functional rotating wheels (front wheel pivots with steering handlebar)
  - Acceleration, braking, reverse, handbrake drift, spring suspension pitch/roll/bounce
  - Dynamic headlights (`SpotLight` + additive halos), brake lights, blinking left/right amber turn indicators with relay clicks, animated monsoon windshield wiper, horn (2 styles), fuel consumption, collision damage & repair
  - Exterior Chase, Wide Chase, and **Interior Cockpit** camera views
- **Traffic AI & Pedestrians**:
  - Object-pooled BEST double-decker red buses, Kaali-Peeli taxis, cars, trucks, motorcycles, delivery scooters, and other autos
  - Lane following (Indian left-hand driving), red/amber/green traffic signals at all 9 major intersections, safe player distance stops, and sidewalk pedestrians
- **Passenger Mission System**:
  - Waiting passengers with pulsing pickup beacons, proximity `PICK UP` prompt, seated passenger mesh inside auto, meter flag flips down, GPS route line & distance to drop-off, ₹ fare payout, and saved **Mission History**
- **Open-World Systems & Economy**:
  - Free Roam mode, Passenger Mission mode, Garage & Auto Customisation (paint themes, canopy hoods, headlight tints, horns), 6 performance upgrades, 4 Fuel/CNG & Repair bays, persistent `localStorage` Save & Continue
- **Day/Night Cycle & Weather**:
  - Dynamic 24-hour sun/lighting cycle, Sunny / Cloudy / Monsoon Rain modes, procedural wet-road puddle roughness maps, streetlight glow halos, dynamic PMREM sky reflections
- **Graphics & Audio**:
  - Graphics presets: `LOW`, `MEDIUM`, `HIGH` (auto-detected for Android)
  - Separate `Music`, `Effects`, and `Ambient` volume sliders (2-stroke Bajaj engine idle/accel chatter, horn, indicator clicks, brake screech, city/rain ambience, mission chimes, royalty-free street music)
- **100% Offline Play & Android APK**:
  - Local `vendor/three.module.js` (no CDN dependency required)
  - Service worker (`sw.js`) caches all assets for offline PWA play
  - Landscape-locked fullscreen signed Android APK (`mumbai-auto-driver-3d.apk`) with an embedded loopback HTTP server so ES modules + WebGL + `localStorage` work completely offline

## Controls
- **Desktop**: `WASD` / `Arrow Keys` Drive · `Space` Handbrake · `H` Horn · `C` Camera · `E` Interact (Pick Up / Drop Off / Refuel / Garage) · `Q` / `Z` Left/Right Indicators · `L` Headlights · `P` / `Esc` Pause
- **Android Touch (Landscape)**: `◀` / `▶` Steer · `GAS` · `BRK` · `REV` · `HB` · `HORN` · HUD quick toggles for Indicators, Headlights, Camera, Garage, City Map & Pause

## Android APK Installation
1. Download `mumbai-auto-driver-3d.apk` onto your Android phone.
2. Tap the APK file and allow **"Install unknown apps"** if prompted.
3. Open **Mumbai Auto 3D** — it launches directly in landscape fullscreen and works 100% offline.

## Honest Scope Notes
- Vehicle physics use a custom responsive 3-wheel arcade-sim model with spring suspension, rather than Unity `WheelCollider`.
- Procedural PBR canvas textures (asphalt, bump, wet puddles, facades, AO gradients, tire tread) are used instead of externally licensed photographic textures or Unity HDRI assets.
- All landmarks are stylized original low/mid-poly procedural meshes built for smooth mobile WebGL frame rates.
- An automated headless test confirmed all JS modules compile, the local server renders the game, and the APK passes `apksigner verify`; testing on a physical Android device is recommended to tune touch ergonomics and target-device frame rates.
