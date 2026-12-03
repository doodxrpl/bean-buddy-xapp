const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const config = getDefaultConfig(__dirname);
const upstream = config.resolver.resolveRequest;
// Web/xApp build: no push/local-notification code (see src/stubs/notifications.web.ts).
config.resolver.resolveRequest = (ctx, name, platform) => {
  if (platform === 'web' && name === 'expo-notifications') return { type: 'sourceFile', filePath: path.join(__dirname, 'src/stubs/notifications.web.ts') };
  return (upstream || ctx.resolveRequest)(ctx, name, platform);
};
module.exports = config;
