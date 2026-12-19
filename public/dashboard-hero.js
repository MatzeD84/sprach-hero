import {icon} from './icons.js?v=769731e7ce533883';
export function roundCategoryText(cards) {
  const categories=[...new Set(cards.map(c=>c.category))];
  if (!categories.length) return '';
  if (categories.length>1) return 'Mehrere Kategorien';
  return `Kategorie: ${categories[0].split('::').join(' › ')}`;
}
const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function vocabularyArt(language, characters) {
  if(characters)return `<div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-card back" lang="zh">字</div><div class="art-card front" lang="zh">山<span lang="zh-Latn">shān</span></div></div>`;
  const chinese = language !== "en";
  return `<div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-card back">${chinese ? "文" : "Aa"}<span>Vokabeln</span></div><div class="art-card front">${chinese ? "词汇<span>cí huì</span>" : "words<span>Vokabeln</span>"}</div><span class="spark one">✳</span><span class="spark two">✦</span></div>`;
}

export function renderDashboardHero({ language, plan, round, roundSize, roundCards = [], roundMix = null, characters = false }) {
  const area=characters?"characters":"vocabulary";
  const session = round?.session;
  const resume = !!session;
  const title = characters ? "DEINE ZEICHENZEIT" : resume ? "DEINE LERNRUNDE" : "DEINE TÄGLICHE PORTION";
  const category=roundCategoryText(roundCards);
  const rocket=plan.availableNew.length ? `<button class="secondary hero-secondary hero-extra-new" data-rocket-round="${area}" title="Bis zu 5 neue Karten aus aktivierten Lernkategorien">${icon('learn')} Rocket-Round<span class="rocket-count">${Math.min(5,plan.availableNew.length)} neue</span></button>` : "";
  const mixNote=roundMix && (roundMix.reviews || roundMix.fresh) ? `<span class="hero-round-mix">${roundMix.reviews} Wiederholungen · ${roundMix.fresh} neue Karten</span>` : "";
  const categoryNote=category ? `<span class="hero-round-category">${escapeText(category)}</span>` : '';
  return `<section class="hero dashboard-hero${characters?" character-hero":""}${resume ? " resume-round" : ""}"><div class="hero-copy"><span class="tag">${title}</span><h2>${resume ? "Deine Lernrunde wartet" : plan.activeCategoryCount === 0 ? "Dein Lernen beginnt hier." : plan.cards.length ? (characters?"Ein Zeichen weiter.":"Ein Wort weiter.") : "Für den Moment geschafft."}</h2>
  ${resume ? `<p>${session.ids.length} Karten offen${session.retryIds.length ? ` · davon ${session.retryIds.length} Nochmal-Karten` : ""} · auf diesem Gerät</p><div class="button-group"><div class="hero-round-action"><div class="vocabulary-hero-actions"><button class="primary light" data-resume>Fortsetzen</button>${rocket}</div>${mixNote}${categoryNote}</div><button class="secondary hero-secondary" data-discard-round>Runde verwerfen</button></div>` : `<p class="hero-small">${plan.newLimit ? `Heute ${plan.introduced} von ${plan.newLimit} neuen Karten begonnen. ${plan.goalReached ? `Tagesziel erreicht!` : ""}` : `Heute ${plan.introduced} neue Karten begonnen. Kein Tagesziel festgelegt.`}</p><div class="hero-round-action"><div class="vocabulary-hero-actions"><button class="primary light" data-start="${area}" ${!plan.cards.length ? "disabled" : ""}>Runde starten</button>${rocket}</div>${mixNote}${categoryNote}</div><span class="hero-small">Wiederholungen zuerst · bis zu ${roundSize} Karten pro Runde</span>`}

  ${!resume && plan.availableNew.length && plan.newLimit > 0 && plan.goalReached ? `<button class="secondary hero-secondary hero-extra-new" data-extra-new="${area}">Mehr neue Karten lernen</button>` : ""}
  ${!resume && !plan.cards.length && !plan.availableNew.length ? `<p class="hero-small">${characters ? "Aktiviere Zeichenkategorien in der Sammlung." : "Die tägliche Portion enthält nur aktivierte Lernkategorien."}</p>` : ""}
  ${plan.buried ? `<p class="hero-small">${plan.buried} ${plan.buried === 1 ? "umgekehrte Karte ist" : "umgekehrte Karten sind"} frühestens morgen verfügbar.</p>` : ""}</div>${vocabularyArt(language,characters)}</section>`;
}
