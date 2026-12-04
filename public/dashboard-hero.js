function vocabularyArt(language) {
  const chinese = language !== "en";
  return `<div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-card back">${chinese ? "文" : "Aa"}<span>${chinese ? "Chinesisch" : "Englisch"}</span></div><div class="art-card front">${chinese ? "你好<span>nǐ hǎo</span>" : "hello<span>Hallo</span>"}</div><span class="spark one">✳</span><span class="spark two">✦</span></div>`;
}

export function renderDashboardHero({ language, plan, round, roundSize }) {
  const session = round?.session;
  const resume = !!session;
  return `<section class="hero dashboard-hero${resume ? " resume-round" : ""}"><div class="hero-copy"><span class="tag">${resume ? "DEINE LERNRUNDE" : "DEINE TÄGLICHE PORTION"}</span><h2>${resume ? "Deine Lernrunde wartet" : plan.cards.length ? "Ein Wort weiter." : "Für den Moment geschafft."}</h2>
  ${resume ? `<p>${session.ids.length} Karten offen${session.retryIds.length ? ` · davon ${session.retryIds.length} Nochmal-Karten` : ""} · auf diesem Gerät</p><p class="hero-small">Heute bereit: ${plan.due.length} fällige Wiederholungen · ${plan.availableNew.length} neue Karten</p><div class="button-group"><button class="primary light" data-resume>Lernrunde fortsetzen</button><button class="secondary hero-secondary" data-discard-round>Runde verwerfen</button></div>` : `<p>${plan.due.length} fällige Wiederholungen · ${plan.availableNew.length} neue Karten bereit</p><p class="hero-small">${plan.newLimit ? `Heute ${plan.introduced} von ${plan.newLimit} neuen Karten begonnen. ${plan.goalReached ? "Tagesziel erreicht! Du kannst weiterlernen." : ""}` : `Heute ${plan.introduced} neue Karten begonnen. Kein Tagesziel festgelegt.`}</p><button class="primary light" data-start ${!plan.cards.length ? "disabled" : ""}>Lernrunde starten</button><span class="hero-small">Wiederholungen zuerst · bis zu ${roundSize} Karten pro Runde</span>`}
  ${plan.buried ? `<p class="hero-small">${plan.buried} ${plan.buried === 1 ? "umgekehrte Karte ist" : "umgekehrte Karten sind"} frühestens morgen verfügbar.</p>` : ""}</div>${vocabularyArt(language)}</section>`;
}
