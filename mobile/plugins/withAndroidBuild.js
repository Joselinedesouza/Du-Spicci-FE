const { withProjectBuildGradle } = require('expo/config-plugins');

// Usa l'NDK già installato sul runner gratuito evitando un download aggiuntivo.
module.exports = function withAndroidBuild(config) {
  return withProjectBuildGradle(config, (result) => {
    const anchor = 'apply plugin: "expo-root-project"';
    if (!result.modResults.contents.includes(anchor)) {
      throw new Error('Configurazione Gradle Expo non riconosciuta.');
    }
    result.modResults.contents = result.modResults.contents.replace(anchor, `
def runnerNdk = System.getenv("DUSPICCI_NDK_VERSION")
if (runnerNdk) {
    rootProject.ext.ndkVersion = runnerNdk
}
${anchor}`);
    return result;
  });
};
