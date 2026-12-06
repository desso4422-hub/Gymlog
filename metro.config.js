// https://docs.expo.dev/versions/latest/sdk/sqlite/#web-setup
// expo-sqlite tourne sur wasm côté web. Sans ça, l'aperçu navigateur
// (`npm run web`) ne démarre pas. Sans effet sur Android et iOS.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

// SharedArrayBuffer exige ces en-têtes.
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  return middleware(req, res, next);
};

module.exports = config;
