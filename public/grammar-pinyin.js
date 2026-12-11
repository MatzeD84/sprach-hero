import {pinyin} from './pinyin-pro.js?v=6edf45e75edbb065';

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const readings={'的':'de','吗':'ma','呢':'ne','了':'le','过':'guo','得':'de','地':'de','个':'ge'};
const cache=new Map();
export function grammarReading(text){
  if(readings[text])return readings[text];
  if(!cache.has(text)){
    if(cache.size>500)cache.clear();
    cache.set(text,pinyin(text,{toneType:'symbol',nonZh:'consecutive'}));
  }
  return cache.get(text);
}
export function grammarLabel(value){
  return String(value??'').replace(/(\p{Script=Han}+)(?:\s*\(([a-zA-ZüÜ\u00c0-\u024f\s]+)\))?/gu,(_,han,reading)=>`${han} (${reading||grammarReading(han)})`);
}
// Text only: escape both the surrounding prose and the annotation, including custom titles.
export function grammarText(value,{stacked=false}={}){
  const text=String(value??''),pattern=/(\p{Script=Han}+)(?:\s*\(([a-zA-ZüÜ\u00c0-\u024f\s]+)\))?/gu;
  let html='',end=0;
  for(const match of text.matchAll(pattern)){
    html+=escape(text.slice(end,match.index));
    const reading=escape(match[2]||grammarReading(match[1]));
    html+=`<span class="grammar-reading${stacked?' grammar-reading-stacked':''}"><span lang="zh">${escape(match[1])}</span> <span class="grammar-reading-pinyin" lang="zh-Latn">${stacked?reading:`(${reading})`}</span></span>`;
    end=match.index+match[0].length;
  }
  return html+escape(text.slice(end));
}
