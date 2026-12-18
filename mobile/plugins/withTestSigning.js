const { withAppBuildGradle } = require('expo/config-plugins');

// Il certificato privato rimane nei segreti GitHub, non nel repository.
module.exports = function withTestSigning(config) {
  return withAppBuildGradle(config, (result) => {
    result.modResults.contents += `
def testKeystore = System.getenv("DUSPICCI_KEYSTORE_FILE")
if (testKeystore) {
    android.signingConfigs {
        colleagueTest {
            storeFile file(testKeystore)
            storePassword System.getenv("DUSPICCI_STORE_PASSWORD")
            keyAlias "duspicci-test"
            keyPassword System.getenv("DUSPICCI_STORE_PASSWORD")
        }
    }
    android.buildTypes.release.signingConfig = android.signingConfigs.colleagueTest
}
`;
    return result;
  });
};
