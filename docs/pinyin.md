# Pinyin for example sentences

Chinese example sentences show Pinyin below the original sentence after the card
is revealed, in both learning directions. The front-side word hint remains
optional and never exposes the example or the answer before reveal.

A manually entered `examplePinyin` always takes priority. If the field is empty,
the UI derives tone-marked Pinyin using the locally hosted pinyin-pro 3.29.5
dictionary. This also covers existing/imported cards without rewriting their
stored content, progress, or backup files. Corrections can be saved through the
existing example-Pinyin field in the card editor. Automatic readings can be
ambiguous, particularly for names and characters with multiple pronunciations.

No external API or paid AI service is involved. Both the dictionary and renderer
are included in the offline shell. To reproduce the vendored module, run
`npm ci`, `npm run vendor:pinyin`, and `npm run assets:version`.
The upstream MIT license is embedded in `public/pinyin-pro.js`.

Upstream: https://github.com/zh-lx/pinyin-pro
API: https://pinyin-pro.cn/en/use/pinyin.html
