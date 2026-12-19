set -e
export NODE_OPTIONS=--max-old-space-size=4096
mkdir -p android/src/main/assets
npx react-native bundle --platform android --entry-file index.js --dev false --bundle-output raw.bundle --assets-dest android/src/main/res --max-workers 3
node_modules/react-native/sdks/hermesc/linux64-bin/hermesc -O -emit-binary -out android/src/main/assets/index.android.bundle raw.bundle 2>hermes.log
cd android
./gradlew assembleRelease
