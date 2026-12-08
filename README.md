# Codec-summary-mayk

Evaluating the best codec / compression / algorithm / file type for each use case, with a dashboard per domain showing the trade-offs and the optimum choice for each region.

Five maps, all measured in this repository rather than quoted from vendors. Start at **[docs/index.html](docs/index.html)**.

| Map | The short answer |
|---|---|
| **[Images](docs/image_codec_tradeoff_map.html)** | AVIF below visually lossless, JPEG XL above it. On flat graphics everything inverts and WebP lossless wins outright. |
| **[Video](docs/video_codec_tradeoff_map.html)** | VVC leads everywhere, with AV1 closer behind it than the literature suggests. HEVC is level with H.264 at 540p. |
| **[Audio](docs/audio_codec_tradeoff_map.html)** | Opus first in every listening test since 2011. Above roughly 128 kbps the format stops mattering. |
| **[Data formats](docs/data_format_tradeoff_map.html)** | Parquet to store, Feather for scratch, DuckDB when the question is a query. The real case against CSV is correctness, not speed. |
| **[Compression](docs/compression_tradeoff_map.html)** | zstd owns most of the plane. brotli takes web assets, lz4 takes the hot loop, xz survives only where its dictionary is exercised. |

Every page is a single self-contained file: fonts and data inlined, nothing fetched at runtime, light and dark themes, every chart with a table-view twin.

## Method

The maps agree with each other because they share a discipline. Each of these rules changed a headline number at least once.

1. **Compare at matched quality, not matched settings.** JPEG q80 and AVIF q80 are unrelated numbers, and so are HEVC CRF 23 and AV1 CRF 23. Every codec is swept on its own ladder, scored with a perceptual metric (SSIMULACRA2 for images, VMAF for video), then interpolated to a fixed quality target before anything is compared.
2. **Never let the sweep decide the answer.** If one codec's ladder stops earlier than another's, the comparison at that end measures your sweep rather than the codec. Extending the AVIF ladder moved the images crossover from 83 to 87. xz -6 and -9 emit byte-identical output until the corpus grows past their dictionary. Video CRF ladders are per clip, because two clips eight CRF steps apart would otherwise have made the result an artefact.
3. **Generate every sentence containing a number.** Numeric prose is derived from the measurement files at build time, so re-running a sweep cannot leave the text asserting something the charts no longer show.
4. **Say what could not be measured.** RAR, HE-AAC and bit-exact AVIF lossless have no usable encoder in this environment. They appear as explicitly tagged cited-or-absent entries, never as a plausible-looking number. VVC was in this list until an ffmpeg build with libvvenc turned up, at which point the whole video sweep was re-run on that one binary rather than merging results across toolchains.

## Findings, with the figures

Every figure below is a vector SVG exported straight from the dashboards, in light and dark versions that follow your GitHub theme. Each region map comes first: find your square, read the codec. The charts after it are the measurements that put it there.

### Images

924 encodes, 14 Kodak reference photographs plus a rendered UI, scored with SSIMULACRA2. Full page: [docs/image_codec_tradeoff_map.html](docs/image_codec_tradeoff_map.html).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/image_region_map_dark.svg">
  <img alt="Image codec region map: content type against decoder reach, with the winning codec in each region" src="docs/figures/image_region_map_light.svg">
</picture>

- AVIF and JPEG XL swap places at SSIMULACRA2 87: below it AVIF is smaller, above it JPEG XL is.
- WebP lossless is 67.7% under optimised PNG on a screenshot, pixel-identical, and beats every lossy option at the same size.
- The efficient JPEG quality band is q75 to q85. A quality point costs 0.057 bpp at q75 and 0.611 bpp by q98.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/image_rate_distortion_dark.svg">
  <img alt="SSIMULACRA2 against bits per pixel for five image codecs" src="docs/figures/image_rate_distortion_light.svg">
</picture>

<sub>Perceived quality against bits per pixel, geometric mean over 14 photographs. Up and to the left is better.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/image_savings_vs_jpeg_dark.svg">
  <img alt="Bytes saved against baseline JPEG at matched perceptual quality" src="docs/figures/image_savings_vs_jpeg_light.svg">
</picture>

<sub>Bytes saved against baseline JPEG at the same perceived quality, shown at SSIMULACRA2 80.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/image_jpeg_quality_knee_dark.svg">
  <img alt="JPEG file size and perceptual quality against the quality setting, in two panels" src="docs/figures/image_jpeg_quality_knee_light.svg">
</picture>

<sub>What each JPEG quality step costs (left) and returns (right). Two panels rather than two y-axes. Shaded: q75 to q85.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/image_screenshot_sizes_dark.svg">
  <img alt="File size of one screenshot across lossless, lossy and palette encodings" src="docs/figures/image_screenshot_sizes_light.svg">
</picture>

<sub>One 1440x900 screenshot through every sensible encoding. Anything scoring below 100 has thrown pixels away.</sub>

### Video

267 encodes, six encoders at 540p, 720p and 1080p, scored with VMAF, all from one ffmpeg build. Full page: [docs/video_codec_tradeoff_map.html](docs/video_codec_tradeoff_map.html).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/video_region_map_dark.svg">
  <img alt="Video codec region map: bits per pixel per frame against decoder reach, with the winning codec in each region" src="docs/figures/video_region_map_light.svg">
</picture>

- Against x264 at 1080p: VVC 47.5 to 59.0%, libaom-AV1 41.4 to 50.2%, SVT-AV1 37.2 to 49.6%, VP9 10.4 to 23.5%, HEVC 6.8 to 16.9%.
- VVC beats AV1 everywhere, by 9.5 to 17.6% against libaom. The direction matches the literature but the size does not: published work puts AV1 far further behind VVC than it lands here, and the page names the four reasons rather than presenting either as a correction.
- SVT-AV1 costs 3.6x less than libaom for near-identical efficiency, and at 1.82x x264 it is cheaper to encode than x265 while producing files about 38% smaller than x265's.
- "HEVC is 50% better" does not survive a perceptual metric: 16.9% at best, and level with or behind x264 at 540p.
- Normalising to bits per pixel per frame puts resolutions on one axis but not one curve: more pixels means more redundancy per pixel, so 4K benefits twice.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/video_rate_distortion_dark.svg">
  <img alt="VMAF against bits per pixel per frame for six video encoders at 1080p" src="docs/figures/video_rate_distortion_light.svg">
</picture>

<sub>VMAF against bits per pixel per frame, six encoders, shown at 1080p.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/video_resolution_comparison_dark.svg">
  <img alt="One codec at three resolutions on the normalised bitrate axis" src="docs/figures/video_resolution_comparison_light.svg">
</picture>

<sub>The same codec (libaom AV1 shown) at three resolutions on one normalised axis. One axis, not one curve.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/video_savings_vs_h264_dark.svg">
  <img alt="Bits saved against H.264 at matched VMAF, by codec and resolution" src="docs/figures/video_savings_vs_h264_light.svg">
</picture>

<sub>Bits saved against H.264 for the same VMAF, by resolution, shown at VMAF 90.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/video_encode_cost_dark.svg">
  <img alt="Encoder CPU seconds per 1080p frame at matched quality" src="docs/figures/video_encode_cost_light.svg">
</picture>

<sub>What the smaller file costs to make: encoder CPU seconds per 1080p frame at matched quality.</sub>

### Audio

34 cited listening-test results and 408 encodes measured here. Perceptual quality is a fact about ears, so it is cited, never measured. Full page: [docs/audio_codec_tradeoff_map.html](docs/audio_codec_tradeoff_map.html).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_region_map_dark.svg">
  <img alt="Audio codec region map: bitrate against device support, with the winning codec in each region" src="docs/figures/audio_region_map_light.svg">
</picture>

- Opus leads every multiformat test since 2011 by margins clearing the confidence intervals.
- Measured bandwidth ranks Vorbis above AAC at 64 kbps; listeners ranked it below, twice. Keeping more treble badly loses to keeping less treble cleanly.
- Perceptual quality is never measured here, only cited. This environment has no listening panel and no validated perceptual metric.

**What listeners reported** (cited from public listening tests)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_listening_tests_dark.svg">
  <img alt="Mean opinion scores from four public multiformat listening tests, with confidence intervals" src="docs/figures/audio_listening_tests_light.svg">
</picture>

<sub>Format against format across four public tests. Mean opinion score, 95% confidence interval where the source publishes one.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_encoder_matters_dark.svg">
  <img alt="Mean opinion scores for different encoders of the same format at the same bitrate" src="docs/figures/audio_encoder_matters_light.svg">
</picture>

<sub>The encoder matters more than the format: same format, same bitrate, same samples, only the encoder changed.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_speech_subset_dark.svg">
  <img alt="Mean opinion scores on the speech subset of the 2014 listening test" src="docs/figures/audio_speech_subset_light.svg">
</picture>

<sub>The speech subset of the 2014 test, where Vorbis finishes last.</sub>

**What this machine can measure** (properties, not perceptual quality)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_bandwidth_dark.svg">
  <img alt="Effective audio bandwidth retained by each codec at each bitrate" src="docs/figures/audio_bandwidth_light.svg">
</picture>

<sub>Effective bandwidth: where each codec stops coding high frequencies.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_achieved_bitrate_dark.svg">
  <img alt="Achieved bitrate against requested bitrate for each audio encoder" src="docs/figures/audio_achieved_bitrate_light.svg">
</picture>

<sub>Achieved bitrate against the one you asked for.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_quality_dials_dark.svg">
  <img alt="Bitrates produced by the quality settings people commonly use" src="docs/figures/audio_quality_dials_light.svg">
</picture>

<sub>The quality dials people actually type, and the bitrate each produces.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_lossless_dark.svg">
  <img alt="Lossless compression ratio against WAV, with bit-exact verification" src="docs/figures/audio_lossless_light.svg">
</picture>

<sub>Lossless: compression against WAV, every clip verified bit-exact.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/audio_speed_dark.svg">
  <img alt="Encode and decode speed for each audio codec" src="docs/figures/audio_speed_light.svg">
</picture>

<sub>Encode and decode speed.</sub>

### Data formats

Electricity price, power flow, weather and register corpora at two scales. Full page: [docs/data_format_tradeoff_map.html](docs/data_format_tradeoff_map.html).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/data_region_map_dark.svg">
  <img alt="Data format region map: access pattern against file lifetime and audience, with the winning format in each region" src="docs/figures/data_region_map_light.svg">
</picture>

- Reading 3 of 41 columns from a 1.200.000 row table: Feather 23 ms, Parquet zstd 63 ms, CSV 5.78 s.
- Round-tripping dtypes, timezones, categoricals and nullable integers: Parquet and Feather lose 0 of 6 properties, CSV / gzipped CSV / JSON / xlsx each lose 5 of 6.
- Memory-mapping 393.7 MB of Arrow IPC took 2.0 ms and grew the process by 3.7 MB. Compressing the file removes the property entirely.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/data_access_pattern_dark.svg">
  <img alt="Time to answer a full read, a three-column read and a filtered query, per format" src="docs/figures/data_access_pattern_light.svg">
</picture>

<sub>Time to answer by access pattern: whole file, 3 of 41 columns, one filtered query. Power flow corpus, large scale.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/data_size_vs_read_dark.svg">
  <img alt="File size against full read time for each data format" src="docs/figures/data_size_vs_read_light.svg">
</picture>

<sub>File size against full read time. Power flow corpus, large scale.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/data_fidelity_dark.svg">
  <img alt="Which properties each format preserves or loses on a round trip" src="docs/figures/data_fidelity_light.svg">
</picture>

<sub>What comes back changed: dtypes, timezones, nulls, categoricals, index and column order after one round trip.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/data_memory_mapping_dark.svg">
  <img alt="Resident memory gained when reading or memory-mapping each format" src="docs/figures/data_memory_mapping_light.svg">
</picture>

<sub>Is Feather really RAM saved to disc? Resident memory the process actually gained.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/data_cold_read_dark.svg">
  <img alt="Read times with the page cache dropped before every read" src="docs/figures/data_cold_read_light.svg">
</picture>

<sub>When the file is not already in memory: cold reads, page cache dropped before every read.</sub>

### Compression

23 codec-and-level settings, 6 corpora, 414 timed round trips, every one verified byte-identical. Full page: [docs/compression_tradeoff_map.html](docs/compression_tradeoff_map.html).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/compression_region_map_dark.svg">
  <img alt="Compression region map: decompression speed needed against value of the last few percent, with the winning tool in each region" src="docs/figures/compression_region_map_light.svg">
</picture>

- zstd holds 5 of 7 frontier points on source code; gzip, xz and bzip2 hold none.
- zstd decompression is flat within 18% across levels 1 to 22 while compression speed falls 189x.
- `--long=27` took zstd -3 from 4.7x to 37.0x and made it 3x faster.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/compression_pareto_decompression_dark.svg">
  <img alt="Compression ratio against decompression throughput, with the Pareto frontier marked" src="docs/figures/compression_pareto_decompression_light.svg">
</picture>

<sub>Compression ratio against decompression throughput, Pareto frontier marked. Source-code corpus.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/compression_pareto_compression_dark.svg">
  <img alt="Compression ratio against compression throughput" src="docs/figures/compression_pareto_compression_light.svg">
</picture>

<sub>Compression ratio against compression throughput. Source-code corpus.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/compression_ratio_by_corpus_dark.svg">
  <img alt="Compression ratio by corpus for each codec at its typical level" src="docs/figures/compression_ratio_by_corpus_light.svg">
</picture>

<sub>The data decides more than the codec does: ratio by corpus, each codec at the level you would pick for it.</sub>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/figures/compression_zstd_levels_dark.svg">
  <img alt="zstd compression and decompression speed across levels 1 to 22" src="docs/figures/compression_zstd_levels_light.svg">
</picture>

<sub>zstd across its full level ladder, 1 to 22: read speed stays flat while write speed falls. Source-code corpus.</sub>

## Reproducing

Python 3.11+ and network access for the corpora. Full sweeps take several hours; raw results are committed under `data/`, so any page rebuilds without re-running them.

```bash
pip install pillow pillow-heif pillow-avif-plugin pillow-jxl-plugin ssimulacra2 \
            imageio-ffmpeg pyarrow duckdb polars pandas \
            zstandard brotli lz4 py7zr xlsxwriter openpyxl python-calamine

# rebuild any page from committed data
python3 scripts/build_page.py scripts/<domain>/page_template.html \
        docs/<domain>_map.html data/<domain>/page_data.json
```

The README figures are exported from the built pages, so regenerate them after rebuilding any page. This needs node with Playwright, `pdftocairo` from poppler, and `npx` for svgo:

```bash
node scripts/figures/export_figures.js   # writes docs/figures/*_light.svg and *_dark.svg
```

Each domain's measurement scripts live in `scripts/<domain>/` and run in the order `make_corpora` or `fetch_*`, then `measure_*`, then `analyse`, then `make_prose`, then `build_page`. The images page predates the shared pipeline and assembles its data inside `build_page.py`.

### Layout

| Path | Contents |
|---|---|
| `docs/` | Built pages, self-contained. `index.html` is the hub. |
| `docs/figures/` | Every chart and region map as vector SVG, light and dark, for this README. |
| `scripts/figures/` | Exports those figures from the built pages: Chromium to vector PDF to SVG, then svgo. |
| `scripts/<domain>/` | Measurement, analysis, prose generation, and the page template. |
| `data/<domain>/` | Raw sweep output and derived analysis, as JSON. |
| `assets/fonts/` | Tektur, Instrument Sans, Geist Mono. SIL Open Font License, texts included. |
| `testdata/` | Corpora, fetched or generated by scripts. Gitignored. |

`CONTRIBUTING.md` documents the method rules, the validated colour palette, the mark specs and the verification steps for adding a sixth domain.

## Caveats

Stated on each page, repeated here because they bound what the numbers mean.

- **Encoders are not always the best available.** Image JPEG figures use stock libjpeg-turbo, not mozjpeg or jpegli. Audio AAC uses ffmpeg's native encoder, not Apple's or fdk. Both understate their format, and the direction is stated on the page. Video now measures six encoders including SVT-AV1 and libvvenc, so that gap is closed there.
- **Encoder builds matter more than expected.** Re-running the video sweep on a newer ffmpeg left x264 byte-identical, x265 within 1.1% and VP9 within 0.2%, but made libaom-AV1 24.6% smaller for the same picture. AV1's headline moved from 22.8-37.7% to 41.4-50.2% at 1080p almost entirely for that reason. Treat any codec comparison assembled from more than one toolchain with suspicion, including earlier versions of this one.
- **Corpora are small.** Reference photographs are 768x512; video clips are 3 seconds at up to 1080p, with no 4K source available and no upscaling done.
- **Timings are noisy.** The data-format and compression benchmarks ran on a shared container under load from sibling jobs. Both report medians with repeat counts, and both tell readers what size of difference to treat as noise.
- **Some formats have no encoder here at all.** RAR, HE-AAC, xHE-AAC and bit-exact AVIF lossless are cited or absent, never estimated. Hardware video encoders (NVENC, QSV, AMF) and any 4K source are also untested.
