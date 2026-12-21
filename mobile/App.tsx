import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const APP_URL = 'https://duspicci-api.onrender.com';

// Prima versione Android: interfaccia web, API e cookie sullo stesso dominio.
export default function App() {
  const browser = useRef<WebView<object>>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [errorCode, setErrorCode] = useState('');
  const [retryScheduled, setRetryScheduled] = useState(false);
  const retries = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (retryTimer.current) clearTimeout(retryTimer.current);
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack || failed) return false;
      browser.current?.goBack();
      return true;
    });
    return () => subscription.remove();
  }, [canGoBack, failed]);

  function retry() {
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = null;
    setRetryScheduled(false);
    retries.current = 0;
    setErrorCode('');
    setFailed(false);
    setLoading(true);
    setReloadKey((value) => value + 1);
  }

  function loadingFailed(code: string, temporary: boolean) {
    // Conserviamo solo il codice tecnico, mai URL, cookie o dati dell'account.
    setErrorCode(code);
    if (retryTimer.current) return;
    setLoading(false);
    setFailed(true);
    if (temporary && retries.current < 2) {
      retries.current += 1;
      setRetryScheduled(true);
      retryTimer.current = setTimeout(() => {
        retryTimer.current = null;
        setRetryScheduled(false);
        setFailed(false);
        setLoading(true);
        setReloadKey((value) => value + 1);
      }, 5000);
    }
  }

  function allowNavigation(url: string) {
    if (url === 'about:blank') return true;
    try {
      if (new URL(url).origin === APP_URL) return true;
    } catch {
      return false;
    }
    // I siti esterni si aprono nel browser del telefono.
    if (/^(https:|mailto:|tel:)/i.test(url)) {
      void Linking.openURL(url).catch(() => undefined);
    }
    return false;
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        {!failed && (
          <WebView<object>
            key={reloadKey}
            ref={browser}
            source={{ uri: APP_URL }}
            style={styles.browser}
            originWhitelist={['https://duspicci-api.onrender.com', 'about:blank']}
            onShouldStartLoadWithRequest={(request) => allowNavigation(request.url)}
            onNavigationStateChange={(state) => setCanGoBack(state.canGoBack)}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            onError={({ nativeEvent }) => {
              const reason = nativeEvent.description.match(/\bERR_[A-Z0-9_]+\b/)?.[0];
              loadingFailed(reason ?? `ANDROID_${nativeEvent.code}`, [-2, -6, -7, -8].includes(nativeEvent.code));
            }}
            onHttpError={({ nativeEvent }) => {
              // Un 401 sulle API prima del login è normale: non oscuriamo la pagina.
              const isMainPage = nativeEvent.url.split('?')[0] === APP_URL + '/' || nativeEvent.url === APP_URL;
              if (isMainPage && nativeEvent.statusCode >= 400) {
                loadingFailed(`HTTP_${nativeEvent.statusCode}`, [408, 429, 502, 503, 504].includes(nativeEvent.statusCode));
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
            applicationNameForUserAgent="DuSpicciAndroid/1.0.1"
          />
        )}
        {(loading || failed) && (
          <View style={styles.message}>
            <Text style={styles.brand}>DU' SPICCI</Text>
            {failed ? (
              <>
                <Text style={styles.title}>Non riesco a collegarmi</Text>
                <Text style={styles.text}>Il caricamento nell'app non è riuscito. Puoi riprovare o aprire DU' SPICCI nel browser.</Text>
                <Text selectable style={styles.text}>Versione 1.0.1 · Codice: {errorCode}</Text>
                {retryScheduled && <Text style={styles.text}>Riprovo automaticamente tra pochi secondi…</Text>}
                <Pressable accessibilityRole="button" onPress={retry} style={styles.button}>
                  <Text style={styles.buttonText}>Riprova</Text>
                </Pressable>
                <Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(APP_URL).catch(() => undefined); }} style={styles.button}>
                  <Text style={styles.buttonText}>Apri nel browser</Text>
                </Pressable>
              </>
            ) : (
              <>
                <ActivityIndicator size="large" color="#256553" />
                <Text style={styles.title}>Un momento…</Text>
                <Text style={styles.text}>Il primo accesso può richiedere un po' più tempo.</Text>
              </>
            )}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f6f7f1' },
  browser: { flex: 1, backgroundColor: '#f6f7f1' },
  message: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f6f7f1', padding: 28, gap: 18 },
  brand: { color: '#256553', fontSize: 28, fontWeight: '800', marginBottom: 16 },
  title: { color: '#183a31', fontSize: 20, fontWeight: '600', textAlign: 'center' },
  text: { color: '#526b61', fontSize: 16, textAlign: 'center', lineHeight: 24 },
  button: { backgroundColor: '#256553', paddingHorizontal: 30, paddingVertical: 14, borderRadius: 12 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
