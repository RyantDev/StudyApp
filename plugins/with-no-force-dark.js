// Evita que Android (o capas como la de Xiaomi) oscurezca la app por su cuenta:
// el tema lo decide el usuario en la app.
const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

module.exports = (config) =>
  withAndroidStyles(config, (mod) => {
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: "android:forceDarkAllowed",
      value: "false",
    });
    return mod;
  });
