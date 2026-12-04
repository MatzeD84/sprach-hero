import { pinyin } from './pinyin-pro.js?v=6edf45e75edbb065';

const cache = new Map();
export function examplePinyin(card) {
  if (card.lang !== 'zh' || !card.example) return '';
  if (card.examplePinyin?.trim()) return card.examplePinyin;
  if (!/\p{Script=Han}/u.test(card.example)) return '';
  if (!cache.has(card.example)) {
    if (cache.size >= 500) cache.clear();
    cache.set(card.example, pinyin(card.example, { toneType: 'symbol', nonZh: 'consecutive' })
      .replace(/\s+([，。！？、；：,.!?;:])/gu, '$1').trim());
  }
  return cache.get(card.example);
}
