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
  for (let attempt = 0; attempt < 12; attempt++) {
    await pause(5000);
    adb('shell', 'uiautomator', 'dump', '/sdcard/duspicci-screen.xml');
    const screen = adb('exec-out', 'cat', '/sdcard/duspicci-screen.xml');
    if (screen.includes('Accedi') && screen.includes('Crea account') && /password/i.test(screen)) {
      console.log('APK installato: schermata di accesso visibile su Android 15, senza Metro o Expo Go.');
      return;
    }
    // Alcune WebView non espongono i controlli HTML a UIAutomator.
    // In quel caso verifichiamo il processo e il contenitore, senza dichiarare verificato il login.
    const appRunning = adb('shell', 'pidof', 'it.duspicci.app').trim().length > 0;
    const webViewPresent = screen.includes('android.webkit.WebView');
    const nativeError = screen.includes('Non riesco a collegarmi');
    const nativeLoading = screen.includes('Un momento');
    if (nativeError) throw new Error('L’app ha mostrato un errore di collegamento.');
    if (attempt >= 3 && appRunning && webViewPresent && !nativeLoading) {
      console.log('APK installato e avviato su Android 15: processo attivo, WebView presente, nessun errore nativo. Controlli HTML non leggibili da UIAutomator: login da verificare manualmente.');
      return;
    }
    const crash = adb('logcat', '-d', '-s', 'AndroidRuntime');
    if (crash.includes('FATAL EXCEPTION')) throw new Error('Arresto anomalo durante l’avvio Android.');
  }
  throw new Error('Avvio dell’interfaccia non confermato entro il controllo iniziale.');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
