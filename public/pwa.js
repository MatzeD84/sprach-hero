export function setupPWA({ notify, canUpdate, flush }) {
  if (!("serviceWorker" in navigator)) return;
  let registration, updating = false;
  let hadController = !!navigator.serviceWorker.controller;
  const panel = document.createElement("aside");
  panel.className = "pwa-notice";
  panel.hidden = true;
  document.body.append(panel);
  function showUpdate() {
    panel.hidden = false;
    panel.innerHTML = '<span>Neue Version verfügbar</span><button class="primary">Jetzt aktualisieren</button><button class="secondary">Später</button>';
    panel.querySelector(".secondary").onclick = () => { panel.hidden = true; };
    panel.querySelector(".primary").onclick = async () => {
      if (!canUpdate()) return notify("Bitte zuerst die Lernrunde oder das geöffnete Formular schließen.");
      try { await flush(); } catch { return notify("Lokales Speichern fehlgeschlagen. Bitte zuerst eine Sicherung herunterladen."); }
      updating = true;
      if (registration.waiting) registration.waiting.postMessage({ type: "SKIP_WAITING" });
      else location.reload();
    };
  }
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (updating) location.reload();
    else if (registration && hadController) showUpdate();
    hadController = true;
  });
  navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then(reg => {
    registration = reg;
    if (reg.waiting) showUpdate();
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) showUpdate();
      });
    });
  }).catch(() => notify("Offline-Speicher konnte nicht eingerichtet werden."));
}
