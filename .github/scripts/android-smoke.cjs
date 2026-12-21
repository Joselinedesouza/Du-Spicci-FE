const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', timeout: 30000 });
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function main() {
  let ready = false;
  const bootDeadline = Date.now() + 300000;
  while (Date.now() < bootDeadline) {
    const log = fs.existsSync('emulator.log') ? fs.readFileSync('emulator.log', 'utf8') : '';
    if (/PANIC|Unknown AVD name|Could not find required/i.test(log)) {
      throw new Error('Emulatore non disponibile: ' + log.trim().split('\n').slice(-3).join(' '));
    }
    try { ready = adb('shell', 'getprop', 'sys.boot_completed').trim() === '1'; } catch {}
    if (ready) break;
    await pause(5000);
  }
  if (!ready) throw new Error('Emulatore Android non avviato entro cinque minuti.');
  adb('shell', 'input', 'keyevent', '82');
  adb('install', '-r', 'DU-Spicci.apk');
  adb('logcat', '-c');
  adb('shell', 'am', 'start', '-n', 'it.duspicci.app/.MainActivity');
  for (let attempt = 0; attempt < 18; attempt++) {
    await pause(5000);
    adb('shell', 'uiautomator', 'dump', '/sdcard/duspicci-screen.xml');
    const screen = adb('exec-out', 'cat', '/sdcard/duspicci-screen.xml');
    if (screen.includes('Accedi') && screen.includes('Crea account') && /password/i.test(screen)) {
      const screenshot = execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 20000000 });
      fs.writeFileSync('DU-Spicci-android.png', screenshot);
      console.log('APK installato: schermata di accesso visibile su Android 15, senza Metro o Expo Go.');
      return;
    }
    const crash = adb('logcat', '-d', '-s', 'AndroidRuntime');
    if (crash.includes('FATAL EXCEPTION')) throw new Error('Arresto anomalo durante l’avvio Android.');
  }
  throw new Error('La schermata di accesso non è comparsa entro il controllo iniziale.');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
