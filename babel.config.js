module.exports = (api) => ({
  presets: [require.resolve("babel-preset-expo")],
  plugins:
    api.env("test") ?
      [require.resolve("@babel/plugin-transform-dynamic-import")]
    : [],
})
