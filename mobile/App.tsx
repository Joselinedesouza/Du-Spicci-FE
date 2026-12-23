import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { APP_URL, ServerUnavailable, STARTUP_TIMEOUT_MS, waitForServer } from './server-readiness';

type Phase = 'waiting' | 'opening' | 'ready' | 'error';

export default function App() {
  const browser = useRef<WebView<object>>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [phase, setPhase] = useState<Phase>('waiting');
  const [cycle, setCycle] = useState(0);
  const [errorCode, setErrorCode] = useState('');
  const generation = useRef(0);
  const deadline = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    if (!deadline.current) deadline.current = Date.now() + STARTUP_TIMEOUT_MS;
    void waitForServer({
      signal: controller.signal,
      timeoutMs: Math.max(0, deadline.current - Date.now()),
      initialDelayMs: cycle ? 5000 : 0,
    }).then(() => {
      if (!controller.signal.aborted) setPhase('opening');
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      setErrorCode(error instanceof ServerUnavailable ? error.code : 'NETWORK_UNREACHABLE');
      setPhase('error');
    });
    return () => controller.abort();
  }, [cycle]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack || phase !== 'ready') return false;
      browser.current?.goBack();
      return true;
    });
    return () => subscription.remove();
  }, [canGoBack, phase]);

  function restart(manual: boolean) {
    if (manual) deadline.current = 0;
    setCanGoBack(false);
    setPhase('waiting');
    generation.current += 1;
    setCycle(generation.current);
  }

  function loadingFailed(code: string, temporary: boolean) {
    if (generation.current !== cycle) return;
    setErrorCode(code);
    if (temporary && (!deadline.current || Date.now() < deadline.current)) restart(false);
    else {
      generation.current += 1;
      setPhase('error');
    }
  }

  function allowNavigation(url: string) {
    if (url === 'about:blank') return true;
    try { if (new URL(url).origin === APP_URL) return true; } catch { return false; }
    if (/^(https:|mailto:|tel:)/i.test(url)) void Linking.openURL(url).catch(() => undefined);
    return false;
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        {(phase === 'opening' || phase === 'ready') && (
          <WebView<object>
            key={cycle}
            ref={browser}
            source={{ uri: APP_URL + '/' }}
            style={styles.browser}
            originWhitelist={[APP_URL, 'about:blank']}
            onShouldStartLoadWithRequest={(request) => allowNavigation(request.url)}
            onNavigationStateChange={(state) => setCanGoBack(state.canGoBack)}
            onLoad={() => {
              if (generation.current !== cycle) return;
              setErrorCode('');
              setPhase('ready');
            }}
            onError={({ nativeEvent }) => {
              const reason = nativeEvent.description.match(/\bERR_[A-Z0-9_]+\b/)?.[0];
              loadingFailed(reason ?? `ANDROID_${nativeEvent.code}`, [-2, -6, -7, -8].includes(nativeEvent.code));
            }}
            onHttpError={({ nativeEvent }) => {
              const page = nativeEvent.url.split(/[?#]/)[0];
              if ((page === APP_URL || page === APP_URL + '/') && nativeEvent.statusCode >= 400) {
                loadingFailed(`HTTP_${nativeEvent.statusCode}`, [408, 429, 500, 502, 503, 504].includes(nativeEvent.statusCode));
              }
            }}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled={false}
            mixedContentMode="never"
            allowFileAccess={false}
            setSupportMultipleWindows={false}
            webviewDebuggingEnabled={__DEV__}
            applicationNameForUserAgent="DuSpicciAndroid/1.0.2"
          />
        )}
        {phase !== 'ready' && (
          <ScrollView style={styles.overlay} contentContainerStyle={styles.message}>
            <Text style={styles.brand}>DU' SPICCI</Text>
            {phase === 'error' ? (
              <>
                <Text style={styles.title}>Il servizio non è ancora disponibile</Text>
                <Text style={styles.text}>Il collegamento non è riuscito dopo l'attesa. Puoi riprovare o aprire l'app nel browser.</Text>
                <Text selectable style={styles.text}>Versione 1.0.2 · Codice: {errorCode}</Text>
                <Pressable accessibilityRole="button" onPress={() => restart(true)} style={styles.button}>
                  <Text style={styles.buttonText}>Riprova</Text>
                </Pressable>
              </>
            ) : (
              <>
                <ActivityIndicator size="large" color="#256553" />
                <Text style={styles.title}>Un momento…</Text>
                <Text style={styles.text}>{phase === 'waiting'
                  ? "Attendiamo che il server sia pronto. Al primo accesso possono servire alcuni minuti; l'app continua automaticamente."
                  : 'Stiamo aprendo il tuo spazio…'}</Text>
              </>
            )}
            <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(APP_URL).catch(() => undefined); }} style={styles.button}>
              <Text style={styles.buttonText}>Apri nel browser</Text>
            </Pressable>
          </ScrollView>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f6f7f1' },
  browser: { flex: 1, backgroundColor: '#f6f7f1' },
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#f6f7f1' },
  message: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 },
  brand: { color: '#256553', fontSize: 28, fontWeight: '800', marginBottom: 16 },
  title: { color: '#183a31', fontSize: 20, fontWeight: '600', textAlign: 'center' },
  text: { color: '#526b61', fontSize: 16, textAlign: 'center', lineHeight: 24 },
  button: { backgroundColor: '#256553', paddingHorizontal: 30, paddingVertical: 14, borderRadius: 12 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
