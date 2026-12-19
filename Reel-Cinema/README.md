# Reel Cinema 2

**[Start here for the codebase guide](ARCHITECTURE.md)** · Architecture diagram, screen and file map, booking walkthrough, storage, API actions and testing guidance for developers and AI assistants.

[Download the signed Android APK](web/Reel.apk?raw=true) · [SHA-256 checksum](SHA256SUMS) · [Launch animation](web/Launch.gif)

The APK targets Android 8.0 or newer. Its signature was verified. Emulator system failures prevented a full launch test. The native iOS project requires a signed build on macOS.

Reel is a test cinema. No actual payment, account verification emails, admissions or live film inventory are involved.

## Editions

* Android is a standalone React Native app with Hermes. The application identifier is app.reel.mobile so the previous WebView app can coexist with it. It has a separate local database. Removing the application deletes its accounts and reservations.
* The React Native iOS project requires Xcode, CocoaPods, a Mac and Apple signing. The iPhone version accessible through Safari is the web edition. Use Share → Add to Home Screen and enable Open as Web App.
* The web edition uses React Native Web with a Python and SQLite backend. Web accounts work on other devices connected to the same server. Sign in with the same test email and password. Install from Chrome or Safari for a standalone display. System controls and safe areas follow the operating system.
* Native editions save accounts and tickets on each installation. All users of a single installation share its test cinema inventory. Guest and signed-in wallets are separate. Store only test data. Native profiles are local convenience profiles, not security boundaries. Test passwords are salted and hashed using PBKDF2-HMAC-SHA256. No password recovery is provided.

## Try it

Choose Profile and Sign up. Save a film using its bookmark, choose a date, pick a seat and open 3D view. Drag to look around, change seats with the arrow buttons and confirm the seat. Review snacks and confirm your booking. Checkout holds seats for at most five minutes. Past reservations cannot be cancelled. Sign out and sign back in to find your account's reservations under Tickets. All times are New York local time.

## Run from source

Use Node 22+, npm and Python 3.10+ with a system timezone database. From this directory run

    npm ci
    node assets.cjs
    node webbuild.cjs
    python3 server.py

Visit http://localhost:3000. The server binds on all interfaces. Use a private HTTPS origin for phone testing and cookie support. This is a private development server. Keep cinema.db outside web/ and restrict access to the test environment. A web session is valid for 30 days. Live reservations and sign-in require connectivity. The service worker caches the interface and the app caches tickets locally for offline reference.

Run npx tsc to check TypeScript. Use python3 verify.py against a fresh local test database with Playwright for Python and Chromium at /usr/bin/chromium. The script creates a test profile and books and cancels a ticket.

## Build Android

Use JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Set ANDROID_HOME and JAVA_HOME. After npm ci and node assets.cjs run bash bundle.sh on Linux. The release APK under android/build/outputs/apk/release is unsigned. Sign with your own key using Android apksigner. The supplied APK is already signed. A different signing identity requires a new application ID or removing the existing install first.

## Build iOS

On macOS after npm ci and node assets.cjs, run bundle install, then cd ios and bundle exec pod install. Open HelloWorld.xcworkspace in Xcode. Select the HelloWorld target, set a unique bundle identifier and team, and run on a simulator or signed device. Use npx react-native start for Debug. Release builds embed the JavaScript bundle. The internal project name is retained from the React Native template. The display name is Reel Cinema.

## Structure

App.tsx handles navigation, reservations and account screens. ui.tsx holds the animated splash, skeletons, poster stack and controls. platform.ts implements account and booking operations. auth.py and server.py provide the web API. Room.tsx hosts the isolated local Three.js renderer from scene.js, the only native screen using a web surface. assets.cjs embeds it and the artwork into theater.ts. Re-run that script after any scene edits. web/Launch.gif records the animated launch sequence. The app renders it with React Native Animated rather than decoding a GIF at startup.

Graphics include an original generated space panorama, Lucide icons, Manrope and Anton, and theatrical poster images linked from each movie's English Wikipedia page for this private demo. Obtain distribution rights or substitute cleared artwork before redistribution. The dependency licenses and notices remain applicable.

## Component tests

Run npx jest native.test.js --runInBand to exercise the Android React Native screens with an in-memory stand-in for the device storage module. It covers registration, sign-out, login, name editing, seat selection, preview navigation, checkout, ticket retrieval and cancellation. This test does not render the actual Android WebGL surface.
