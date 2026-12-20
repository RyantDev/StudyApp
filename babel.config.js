module.exports = (api) => ({
  presets: ["babel-preset-expo"],
  // Jest no admite import() tal cual; la app sí, y no usa este complemento.
  plugins: api.env("test") ? ["@babel/plugin-transform-dynamic-import"] : [],
});
