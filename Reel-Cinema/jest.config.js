module.exports = {
  preset: "react-native",
  haste: {
    defaultPlatform: "android",
    platforms: ["android", "ios", "native"],
  },
  modulePathIgnorePatterns: ["<rootDir>/android/build/", "<rootDir>/web/"],
};
