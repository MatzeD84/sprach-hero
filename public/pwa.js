export function setupPWA({ notify, canUpdate, flush }) {
  if (!("serviceWorker" in navigator)) return;
  let registration, prompt, updating = false;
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
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt = e; });
  document.addEventListener("click", async e => {
    if (e.target.closest("[data-install-app]")) {
      if (matchMedia("(display-mode: standalone)").matches) return notify("Die App ist bereits als Anwendung geöffnet.");
      if (prompt) { await prompt.prompt(); prompt = null; }
      else notify("Im Browsermenü „App installieren“ wählen. Auf iPhone/iPad: Teilen → Zum Home-Bildschirm.");
    }
    if (e.target.closest("[data-check-update]")) {
      try {
        await registration?.update();
        if (registration?.waiting) showUpdate();
        else notify("Update-Prüfung abgeschlossen. Eine neue Version wird angezeigt, sobald sie bereit ist.");
      } catch { notify("Updates können gerade nicht geprüft werden. Bitte die Internetverbindung prüfen."); }
    }
  });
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
