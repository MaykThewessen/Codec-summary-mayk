// Conservative settings for cairo output. Keep the viewBox so figures scale, and keep
// ids because every glyph is defined once and placed by <use> references to its id.
module.exports = {
  multipass: true,
  floatPrecision: 2,
  plugins: [
    { name: 'preset-default', params: { overrides: { removeViewBox: false, cleanupIds: false } } },
  ],
};
