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
  adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP');
  adb('shell', 'wm', 'dismiss-keyguard');
  for (const setting of ['window_animation_scale', 'transition_animation_scale', 'animator_duration_scale']) {
    adb('shell', 'settings', 'put', 'global', setting, '0');
  }
  adb('install', '-r', 'DU-Spicci.apk');
  adb('logcat', '-c');
  adb('shell', 'wm', 'dismiss-keyguard');
  adb('shell', 'am', 'start', '-W', '-n', 'it.duspicci.app/.MainActivity');
  const interfaceDeadline = Date.now() + 360000;
  let previousState = '';
  while (Date.now() < interfaceDeadline) {
    await pause(5000);
    const crash = adb('logcat', '-d', '-s', 'AndroidRuntime');
    if (crash.includes('FATAL EXCEPTION') && /Process: it\.duspicci\.app(?:,|\s)/.test(crash)) {
      throw new Error('Arresto anomalo dell’app durante l’avvio Android.');
    }
    let screen = '';
    try {
      adb('shell', 'uiautomator', 'dump', '--compressed', '/sdcard/duspicci-screen.xml');
      screen = adb('exec-out', 'cat', '/sdcard/duspicci-screen.xml');
    } catch {
      // Una lettura durante il disegno della WebView può fallire: riproviamo.
    }
    let appRunning = false;
    try { appRunning = adb('shell', 'pidof', 'it.duspicci.app').trim().length > 0; } catch {}
    const activity = adb('shell', 'dumpsys', 'activity', 'activities');
    const foreground = activity.split('\n').some((line) =>
      /(?:mResumedActivity|topResumedActivity)/.test(line) && line.includes('it.duspicci.app/'));
    const webViewPresent = /(?:android\.webkit\.WebView|RNCWebView)/.test(screen);
    const nativeError = screen.includes('Non riesco a collegarmi') || screen.includes('Il servizio non è ancora disponibile');
    const failureCode = screen.match(/\b(?:HTTP_\d{3}|NETWORK_(?:TIMEOUT|UNREACHABLE)|SERVER_START(?:ING|_TIMEOUT)|ERR_[A-Z0-9_]+|ANDROID_-?\d+)\b/)?.[0] || '';
    const nativeLoading = screen.includes('Un momento');
    const loginVisible = screen.includes('Accedi') && screen.includes('Crea account') && /password/i.test(screen);
    // Solo indicatori tecnici: niente testi della schermata, indirizzi o immagini nei log pubblici.
    const state = JSON.stringify({ appRunning, foreground, hierarchyAvailable: !!screen, webViewPresent, nativeError, nativeLoading, loginVisible, failureCode });
    if (state !== previousState) { console.log('Stato avvio Android: ' + state); previousState = state; }
    if (appRunning && foreground && loginVisible) {
      console.log('APK installato: schermata di accesso visibile su Android 15, senza Metro o Expo Go.');
      return;
    }
    if (nativeError) throw new Error('L’app ha mostrato un errore di collegamento.');
  }
  throw new Error('Avvio dell’interfaccia non confermato. Ultimo stato tecnico: ' + previousState);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
