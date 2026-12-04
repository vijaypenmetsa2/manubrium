// electron-builder afterPack hook (macOS only).
//
// Without an Apple Developer ID the app isn't code-signed, and Apple Silicon Macs refuse to
// run unsigned code at all. An ad-hoc signature ("-") is free, needs no certificate, and is
// enough for the app to launch (the first launch still needs right-click → Open, since it
// isn't notarized). This runs after the .app is assembled and before the .dmg is built.
const { execFileSync } = require('child_process');
const path = require('path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  console.log(`  • ad-hoc signing  ${app}`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', app], { stdio: 'inherit' });
};
