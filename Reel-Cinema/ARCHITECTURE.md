# Reel Cinema · Codebase guide

Reel is a test cinema with a shared React Native interface and two ways to store bookings. **Start in [App.tsx](App.tsx) to find the screen, then follow the action into [platform.ts](platform.ts).** The web version sends requests to Python. The installed Android and iOS apps handle the same actions locally.

All paths and commands below are relative to `Reel-Cinema/`. See the [README](README.md) for installation, native build requirements and the signed APK. Payments, cinema inventory and ticket admission are simulated.

## Find the right file

| Task | Start here | Also check |
| --- | --- | --- |
| Change navigation, a form or the booking flow | [App.tsx](App.tsx) | Search for `page ===`, `go(`, `back` and `api(` |
| Change the theme, splash, skeletons or carousel | [ui.tsx](ui.tsx) | `s`, `B`, `T`, `Splash`, `Skeleton`, `Poster`, `Deck` |
| Change movies, dates, venues, prices or snacks | [catalog.ts](catalog.ts) | [server.py](server.py) repeats validation and pricing for web bookings |
| Change the seat preview or camera | [Room.tsx](Room.tsx) and [scene.js](scene.js) | [assets.cjs](assets.cjs) embeds the scene and [panorama](art/orbit.png) |
| Change accounts or ticket storage | [platform.ts](platform.ts) | [auth.py](auth.py), [server.py](server.py), [apple.ts](apple.ts), [ReelApp.java](android/src/main/java/app/reel/mobile/ReelApp.java) |
| Change Android launch or full-screen behavior | [MainActivity.java](android/src/main/java/app/reel/mobile/MainActivity.java) | [Manifest](android/src/main/AndroidManifest.xml), [styles](android/src/main/res/values/styles.xml) and `StatusBar` in App.tsx |
| Change iOS launch or app identity | [AppDelegate.mm](ios/HelloWorld/AppDelegate.mm) | [Info.plist](ios/HelloWorld/Info.plist), [launch storyboard](ios/HelloWorld/LaunchScreen.storyboard) and [Podfile](ios/Podfile) |
| Change installation or offline behavior on the web | [index.web.tsx](index.web.tsx) | [manifest](web/manifest.webmanifest), [worker](worker) and [webbuild.cjs](webbuild.cjs) |

For a first pass, skip `theater.ts`, `art.ts`, the lockfile and binary assets. The two TypeScript files are generated. The section on [rebuilding assets](#rebuilding-assets) explains how to change them.

## How the pieces connect

```mermaid
flowchart TD
  Native["Android and iOS · index.js"] --> App["App.tsx · screens and state"]
  Web["Browser · index.web.tsx"] --> App
  App --> UI["ui.tsx · controls and animations"]
  App --> Catalog["catalog.ts · movies, scheduling and totals"]
  App --> Room["Room.tsx · preview controls"]
  Room --> Scene["Three.js scene embedded in theater.ts"]
  App --> API["platform.ts · api(action, data)"]
  API --> Android["Android · ReelStore and SharedPreferences"]
  API --> iOS["iOS · apple.ts and AsyncStorage"]
  API --> HTTP["Web · POST /api"]
  HTTP --> Auth["auth.py · account and session"]
  Auth --> Booking["server.py · reservations"]
  Auth --> DB[("cinema.db")]
  Booking --> DB
```

The native entry point [index.js](index.js) registers `HelloWorld`. Both native projects look up that name. The web entry registers `Reel` and mounts it in [web/index.html](web/index.html). Changing the public display name does not require renaming the internal registration.

### Screens and state

[App.tsx](App.tsx) owns screen state. To locate a screen, search for its quoted name. Several screens share a render branch.

| Area | Screen names |
| --- | --- |
| Bottom tabs | `home`, `search`, `saved`, `tickets`, `profile` |
| Booking | `film` → `shows` → `seats` → `checkout` → `pass` |
| Optional 3D preview | `seats` → `room` → `seats` |
| Account | `login`, `signup`, `edit` |

`go()` saves the previous page and movie index on a stack. `go(page, true)` clears it. `back()` also handles the cancellation prompt, checkout release and the return from a ticket to the wallet. Android's back button and browser history call this handler.

The component uses short setter names. These pairs help when searching for writes.

| State | Setter | Meaning |
| --- | --- | --- |
| `page`, `idx` | `P`, `I` | Screen and carousel position. The stable movie ID is `ids[idx]` |
| `show`, `date` | `H`, `D` | Screening identifier and selected New York date |
| `seats`, `taken`, `seat` | `A`, `K`, `V` | Chosen seats, unavailable seats and the single preview viewpoint |
| `snacks`, `expiry`, `clock` | `X`, `Y`, `Z` | Quantities, hold deadline and current time in Unix seconds |
| `user`, `fav`, `orders`, `ticket` | `U`, `F`, `O`, `J` | Active profile, bookmarks, wallet list and open ticket |

## Follow one reservation

Consider the example payload below. Replace the date with a future date offered in the app when testing.

```json
{
  "show": "1/0/2030-06-12/0",
  "seats": ["D4", "F5"],
  "snacks": [0, 0, 1]
}
```

The four parts of `show` are **movie ID / venue index / New York calendar date / slot index**. This example selects F1 at Riverside at 11 AM. The total is **$31** for a $10 standard seat, a $13 VIP seat and $8 nachos.

1. **Select a screening.** The `shows` branch builds the identifier. `details()` resolves the venue, time and base price. The UI offers seven calendar dates. The server independently checks the future start time.
2. **Select seats.** The `seats` and `room` screens call `map` immediately and every nine seconds. If a selected seat becomes unavailable, the UI removes it. A selection alone does not reserve inventory.
3. **Preview the view.** `Room.tsx` moves the camera to the last selected seat or D4. Changing the viewpoint only changes `seat`. Confirming an available seat adds it to `seats` if needed.
4. **Hold at checkout.** The app sends `hold` for up to eight unique seats. The deadline is the earlier of showtime and five minutes from now. Going back requests `release`. The checkout timer counts down once per second.
5. **Confirm.** `book` checks the hold, including the seat order, saves the reservation and clears the hold. The web server calculates the total itself. The app caches the ticket and opens `pass`. Its QR code contains `REEL-TEST-` followed by the booking ID.
6. **Reopen or cancel.** `wallet` returns the current owner's bookings. `cancel` marks a future booking cancelled and frees its seats. Cancelled tickets remain in history. `stateOf()` derives the displayed status.

## Data and account boundaries

| | Web | Installed Android and iOS |
| --- | --- | --- |
| Identity | A guest key in local storage or an HttpOnly `reel_id` session cookie for a signed-in user | Active email stored on the device. The guest owner is the empty string |
| Booking inventory | SQLite shared by clients of one server | `all-orders` shared by profiles on one installation |
| Holds | One per owner. Other owners see held seats as unavailable | One local `hold` record for the installation |
| Offline access | Cached interface and previously loaded tickets. Booking and account requests require the server | Account and booking flows run locally |
| Bookmarks and ticket cache | Local to the browser and profile | Local to the installation and profile |

`session()` calls `identify()`, clears prior wallet state and reloads bookmarks. The local keys `fav:<scope>` and `orders:<scope>` use the email or `guest`. Signing in switches wallets. It does not transfer guest reservations. The same email on the web and in an installed app represents separate accounts.

### Web API

[platform.ts](platform.ts) sends JSON to `POST /api` with `action`, `key`, `member` and action-specific fields. [auth.py](auth.py) handles accounts and resolves ownership before [server.py](server.py) runs booking operations. The server verifies a claimed member against the session cookie. A guest key grants access to its guest wallet and should stay private.

| Action | Fields beyond the common envelope | Result |
| --- | --- | --- |
| `signup`, `login` | `email`, `password`, plus `name` for signup | Profile and session cookie |
| `me`, `edit`, `logout` | `name` for edit | Profile or empty object |
| `map` | `show` | Array of unavailable seat IDs |
| `hold`, `release` | `show` and `seats` for hold | Expiry in seconds or empty object |
| `book` | `show`, `seats`, `snacks` | Saved order with ID, start time and total |
| `wallet`, `cancel` | `id` for cancel | Orders newest first or empty object |

Account errors return HTTP 403. Validation and booking conflicts return HTTP 409. Both use an `error` message. The SQLite tables are `profiles`, `sessions`, `attempts`, `bookings` and `holds`. Keep the availability check and booking write inside the same `BEGIN IMMEDIATE` transaction to prevent double booking. Keep `cinema.db` outside the publicly served `web/` directory.

## Rebuilding assets

- Edit [scene.js](scene.js) for geometry, lighting, textures and camera motion. `seatPos()` maps seats into the room. `window.move()` changes the camera target. All films currently share the same projected image.
- [Room.tsx](Room.tsx) displays the bundled scene in a browser iframe, an Android `ReelTheater` view or an iOS WebView. Check all three when changing how a seat ID reaches the renderer.
- Run `node assets.cjs` to regenerate icon PNGs, the `art.ts` asset map and the embedded `theater.ts`. Then rebuild the target. The web and Android npm build scripts already run this step.
- [webbuild.cjs](webbuild.cjs) bundles `web/app.js`, copies images and generates `web/sw.js` from [worker](worker). If an old interface persists, check the active service worker and reload after the new worker activates.
- [bundle.sh](bundle.sh) packages React Native assets, compiles the Hermes bundle and invokes Gradle. The tracked `web/Reel.apk` is a signed release artifact. Rebuilding source does not replace it. Update [SHA256SUMS](SHA256SUMS) whenever you replace the signed APK. Keep signing keys and credentials out of Git.

## Common changes and what to check

| Change | Files and checks |
| --- | --- |
| Add a film | Add a stable film ID to `movies` and `ids`, its poster in `art/`, the poster ID in `assets.cjs` and the server allowlist. Check the hard-coded count and wraparound of 10 in App.tsx, plus the genre filters. |
| Change a price or snack | Update `catalog.ts` and `server.py` together. Check price labels in App.tsx, the three-element snack array, and test totals. Existing tickets store their original total. |
| Change seat layout | Align the App.tsx grid and VIP rows, Room.tsx controls, scene coordinates, Android seat validation and server seat pattern. The current format supports A1 through G8. |
| Change showtimes | Keep venue and slot indexes stable for stored tickets. Compare `details()` with Python's `America/New_York` conversion around daylight saving changes. |
| Change account or wallet behavior | Exercise guest → sign up → sign out → sign in. Check that one profile cannot see or cancel another's ticket. Test two browser sessions against the same server. |

### Verification

After `npm ci`, choose the checks relevant to the change.

| Command | What it covers |
| --- | --- |
| `npm run check` | TypeScript checks |
| `npx jest native.test.js --runInBand` | [Android component flow](native.test.js) with an in-memory storage substitute. Device storage, system UI and actual WebGL rendering require a device or emulator. |
| `npm run build:web` then `python3 server.py` | Build and serve the web app on port 3000 by default |
| `python3 verify.py` in another terminal | [Browser booking test](verify.py) with Python Playwright and Chromium. Use a fresh test database. It creates an account, takes screenshots, books and cancels. |
| `sha256sum -c SHA256SUMS` | Verify the shipped APK matches the recorded checksum |

For a booking change, also try holding the same seat in two browser profiles, letting the first hold expire and retrying in the second. A successful single-user checkout cannot establish that competing reservations are handled correctly.
