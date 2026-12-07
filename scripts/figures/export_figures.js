// Export the dashboard charts and region maps as static SVG figures for the README.
//
// Each figure is one dashboard card rendered on its own in Chromium, printed to a
// vector PDF and converted with pdftocairo, so fonts become glyph outlines and the
// file looks identical wherever it is shown. Light and dark variants are produced
// for GitHub's <picture> theme switching. Output goes to docs/figures/.
//
// Requires: node with playwright, pdftocairo (poppler), and npx for svgo.
// Usage:    node scripts/figures/export_figures.js

const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const DOCS = path.join(ROOT, 'docs');
const OUT = path.join(DOCS, 'figures');

// page -> [card index on that page, figure name]. Region maps first, then charts.
const JOBS = {
  image_codec_tradeoff_map: [[0, 'image_region_map'], [2, 'image_rate_distortion'],
    [3, 'image_savings_vs_jpeg'], [4, 'image_jpeg_quality_knee'], [6, 'image_screenshot_sizes']],
  video_codec_tradeoff_map: [[0, 'video_region_map'], [2, 'video_rate_distortion'],
    [3, 'video_resolution_comparison'], [4, 'video_savings_vs_h264'], [5, 'video_encode_cost']],
  audio_codec_tradeoff_map: [[0, 'audio_region_map'], [1, 'audio_listening_tests'],
    [2, 'audio_encoder_matters'], [3, 'audio_speech_subset'], [5, 'audio_bandwidth'],
    [6, 'audio_achieved_bitrate'], [7, 'audio_quality_dials'], [8, 'audio_lossless'], [9, 'audio_speed']],
  data_format_tradeoff_map: [[0, 'data_region_map'], [1, 'data_access_pattern'],
    [2, 'data_size_vs_read'], [4, 'data_fidelity'], [5, 'data_memory_mapping'], [6, 'data_cold_read']],
  compression_tradeoff_map: [[0, 'compression_region_map'], [1, 'compression_pareto_decompression'],
    [2, 'compression_pareto_compression'], [3, 'compression_ratio_by_corpus'], [4, 'compression_zstd_levels']],
};

// Runs inside the page: leave only card `idx` visible and return the print size.
function isolateCard(idx) {
  const st = document.createElement('style');
  st.textContent =
    // shadows rasterise when printed; drop them so the output stays pure vector
    '*{box-shadow:none!important;transition:none!important;' +
    // every overflow container makes Chromium clip each glyph run separately,
    // which multiplies file size; all content is already verified to fit
    'overflow:visible!important}' +
    '.tip{display:none!important}' +
    // table-view twins are interactive only; in a static figure they are a dead control
    'details.tbl{display:none!important}';
  document.body.appendChild(st);

  const card = document.querySelectorAll('.card')[idx];
  // Flat washes are written as linear-gradient over a colour, which print rasterises.
  // Composite each into one solid colour instead.
  const rgba = (s) => (s.match(/rgba?\(([^)]+)\)/) || [, ''])[1].split(',').map(Number);
  for (const el of card.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (!cs.backgroundImage.startsWith('linear-gradient')) continue;
    const [r, g, b, a = 1] = rgba(cs.backgroundImage);
    const [R, G, B] = rgba(cs.backgroundColor);
    const mix = (top, base) => Math.round(top * a + base * (1 - a));
    el.style.backgroundImage = 'none';
    el.style.backgroundColor = `rgb(${mix(r, R)},${mix(g, G)},${mix(b, B)})`;
  }

  const w = card.getBoundingClientRect().width;
  for (let n = card; n && n !== document.body; n = n.parentElement)
    for (const s of n.parentElement.children)
      if (s !== n && s.tagName !== 'STYLE' && s.tagName !== 'SCRIPT') s.style.display = 'none';
  Object.assign(document.querySelector('.wrap').style,
    { margin: '0', padding: '16px', maxWidth: 'none', width: (w + 32) + 'px', gap: '0' });
  const r = card.getBoundingClientRect();
  return { w: Math.ceil(r.width + 32), h: Math.ceil(r.bottom + 16) };
}

// cairo writes six decimals. Trim inside path data only: two decimals is sub-pixel
// there, but the same cut on transform matrices shifts whole groups by many pixels,
// because those coefficients are scale factors.
const trimPaths = (svg) => svg.replace(/ d="([^"]*)"/g,
  (m, d) => ' d="' + d.replace(/(-?\d+\.\d{2})\d+/g, '$1') + '"');

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'codec_figures_'));
  const raw = path.join(tmp, 'raw');
  fs.mkdirSync(raw);
  fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch();
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, colorScheme: theme });
    for (const [page, cards] of Object.entries(JOBS)) {
      // the built pages are fragments; wrap one so it parses as a full document
      const doc = path.join(tmp, page + '.html');
      fs.writeFileSync(doc, '<!doctype html><html><head><meta charset="utf-8"></head><body>' +
        fs.readFileSync(path.join(DOCS, page + '.html'), 'utf8') + '</body></html>');
      for (const [idx, name] of cards) {
        const pg = await ctx.newPage();
        await pg.emulateMedia({ media: 'screen', colorScheme: theme });
        await pg.goto('file://' + doc);
        await pg.waitForTimeout(1400);  // charts draw from script after load
        const box = await pg.evaluate(isolateCard, idx);
        const pdf = path.join(tmp, `${name}_${theme}.pdf`);
        await pg.pdf({ path: pdf, width: box.w + 'px', height: box.h + 'px', printBackground: true,
                       margin: { top: 0, right: 0, bottom: 0, left: 0 }, pageRanges: '1' });
        await pg.close();
        const svg = path.join(raw, `${name}_${theme}.svg`);
        execFileSync('pdftocairo', ['-svg', pdf, svg]);
        fs.writeFileSync(svg, trimPaths(fs.readFileSync(svg, 'utf8')));
        console.log(`${name}_${theme}  ${box.w}x${box.h}`);
      }
    }
    await ctx.close();
  }
  await browser.close();

  execFileSync('npx', ['-y', 'svgo@3.3.2', '--config', path.join(__dirname, 'svgo.config.cjs'),
                       '-f', raw, '-o', OUT], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`wrote ${fs.readdirSync(OUT).filter((f) => f.endsWith('.svg')).length} figures to ${OUT}`);
})();
