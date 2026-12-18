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

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack || failed) return false;
      browser.current?.goBack();
      return true;
    });
    return () => subscription.remove();
  }, [canGoBack, failed]);

  function retry() {
    setFailed(false);
    setLoading(true);
    setReloadKey((value) => value + 1);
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
            onError={() => { setLoading(false); setFailed(true); }}
            onHttpError={({ nativeEvent }) => {
              // Un 401 sulle API prima del login è normale: non oscuriamo la pagina.
              const isMainPage = nativeEvent.url.split('?')[0] === APP_URL + '/' || nativeEvent.url === APP_URL;
              if (isMainPage && nativeEvent.statusCode >= 400) {
                setLoading(false);
                setFailed(true);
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
            applicationNameForUserAgent="DuSpicciAndroid/0.1"
          />
        )}
        {(loading || failed) && (
          <View style={styles.message}>
            <Text style={styles.brand}>DU' SPICCI</Text>
            {failed ? (
              <>
                <Text style={styles.title}>Non riesco a collegarmi</Text>
                <Text style={styles.text}>Controlla la connessione e riprova tra poco.</Text>
                <Pressable accessibilityRole="button" onPress={retry} style={styles.button}>
                  <Text style={styles.buttonText}>Riprova</Text>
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
