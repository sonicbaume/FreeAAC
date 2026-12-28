module.exports = (api) => ({
  presets: [require.resolve("expo/internal/babel-preset")],
  plugins:
    api.env("test") ?
      [require.resolve("@babel/plugin-transform-dynamic-import")]
    : [],
})
