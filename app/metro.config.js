const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Keep function names in release bundles so a crash stack stays readable.
config.transformer = {
  ...config.transformer,
  minifierConfig: { ...(config.transformer?.minifierConfig ?? {}), keep_fnames: true, mangle: { keep_fnames: true } },
};

module.exports = withNativeWind(config, { input: "./global.css" });
