import {
  authRequest,
  passkeysSupported,
  usePasskey,
} from "./webauthn.js?v=ab69e2d3f96a81bd";

export function createAuthUI({ storage, render, notify }) {
  function gate(checking) {
    return `<section class="auth-shell"><div class="auth-card"><a class="brand" href="/"><img src="/logo-hero.png" alt="">sprach<span>hero</span></a><div class="eyebrow">DEIN PERSÖNLICHER LERNRAUM</div><h1>${checking ? "Einen Moment." : "Schön, dass du da bist."}</h1>${checking ? '<p role="status">Anmeldung wird geprüft …</p>' : `<p class="muted">Melde dich an, um weiterzulernen.</p><form id="access-form"><label>Benutzername<input name="username" required maxlength="64" value="owner" autocomplete="username webauthn" autocapitalize="none" spellcheck="false"></label><label>Passwort<input name="password" type="password" required maxlength="256" autocomplete="current-password"></label><label class="remember-choice"><input name="remember" type="checkbox" checked><span>Angemeldet bleiben <small>30 Tage · nur auf eigenen Geräten</small></span></label><p class="form-error" role="alert"></p><button class="primary" type="submit">Anmelden</button><div class="auth-divider"><span>oder</span></div><button class="secondary" type="button" id="passkey-login" ${passkeysSupported() ? "" : "disabled"}>Mit Passkey anmelden</button></form><p class="auth-hint">${navigator.onLine ? "Deinen ersten Passkey kannst du nach der Anmeldung in den Einstellungen einrichten." : "Zur erneuten Anmeldung brauchst du eine Internetverbindung."}</p>`}</div></section>`;
  }
  function bindGate() {
    const form = document.querySelector("#access-form");
    if (!form) return;
    let busy = false;
    async function submit(passkey) {
      if (busy) return;
      busy = true;
      const error = form.querySelector(".form-error"),
        values = new FormData(form);
      form.querySelectorAll("button").forEach((b) => (b.disabled = true));
      error.textContent = "";
      form.setAttribute("aria-busy", "true");
      try {
        if (passkey) {
          // Finish any queued offline logout before issuing a new session.
          await storage.sync();
          const options = await authRequest(
            "/api/auth/passkeys/login/options",
            { remember: values.has("remember") },
          );
          const credential = await usePasskey(options);
          await authRequest("/api/auth/passkeys/login/verify", credential);
          await storage.passkeyLogin();
        } else {
          await storage.login(
            values.get("username"),
            values.get("password"),
            values.has("remember"),
          );
        }
        form.reset();
        render();
      } catch (e) {
        error.textContent = e.message;
      } finally {
        form.querySelector('[name="password"]').value = "";
        form.querySelectorAll("button").forEach((b) => (b.disabled = false));
        if (!passkeysSupported())
          form.querySelector("#passkey-login").disabled = true;
        form.removeAttribute("aria-busy");
        busy = false;
      }
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      submit(false);
    };
    form.querySelector("#passkey-login").onclick = () => submit(true);
  }
  function settings() {
    return `<section class="settings-card" id="security-settings"><h2>Sicherheit</h2><h3>Passwort \u00e4ndern</h3><form id="password-form"><label>Aktuelles Passwort<input name="currentPassword" type="password" required maxlength="256" autocomplete="current-password"></label><label>Neues Passwort<input name="newPassword" type="password" required minlength="12" maxlength="256" autocomplete="new-password"><span>Mindestens 12 Zeichen.</span></label><label>Neues Passwort wiederholen<input name="confirmPassword" type="password" required minlength="12" maxlength="256" autocomplete="new-password"></label><p class="form-error" role="alert"></p><button class="primary">Passwort speichern</button></form><p class="muted">Andere Ger\u00e4te werden abgemeldet. Deine Passkeys bleiben erhalten.</p><div id="passkey-settings" class="security-subsection"><h3>Passkeys</h3><p class="muted">Mit Fingerabdruck, Gesichtserkennung oder Geräte-PIN anmelden.</p><ul id="passkey-list" class="passkey-list" aria-live="polite"><li>Passkeys werden geladen …</li></ul><form id="passkey-form"><label>Name des Passkeys<input name="label" maxlength="60" required placeholder="Zum Beispiel Handy oder Laptop" autocomplete="off"></label><label>Passwort bestätigen<input name="password" type="password" maxlength="256" required autocomplete="current-password"></label><p class="form-error" role="alert"></p><button class="secondary" type="submit" ${passkeysSupported() ? "" : "disabled"}>Passkey hinzufügen</button></form><p class="muted">Zum Hinzufügen oder Entfernen bitte dein Passwort bestätigen. Nach dem Entfernen werden andere Geräte abgemeldet. Das Passwort bleibt als alternativer Zugang erhalten.</p><p id="passkey-support" class="muted">${passkeysSupported() ? "Die Gerätefreigabe erfolgt direkt über dein Betriebssystem." : "Dieser Browser unterstützt hier keine Passkeys. Bitte einen aktuellen Browser über HTTPS verwenden."}</p></div></section>`;
  }
  async function bindSettings() {
    bindPassword();
    const form = document.querySelector("#passkey-form"),
      list = document.querySelector("#passkey-list");
    if (!form || !list) return;
    let busy = false;
    const error = form.querySelector(".form-error");
    async function refresh() {
      const r = await fetch("/api/auth/passkeys", { cache: "no-store" });
      if (!r.ok)
        throw Error(
          r.status === 401
            ? "Bitte erneut anmelden."
            : "Passkeys konnten nicht geladen werden.",
        );
      const { keys } = await r.json();
      list.replaceChildren();
      if (!keys.length) {
        const li = document.createElement("li");
        li.className = "muted";
        li.textContent = "Noch kein Passkey eingerichtet.";
        list.append(li);
      }
      for (const key of keys) {
        const li = document.createElement("li"),
          info = document.createElement("div"),
          name = document.createElement("strong"),
          date = document.createElement("small"),
          button = document.createElement("button");
        name.textContent = key.label;
        date.textContent = key.lastUsedAt
          ? `Zuletzt verwendet: ${new Date(Number(key.lastUsedAt)).toLocaleDateString("de-DE")}`
          : `Eingerichtet: ${new Date(Number(key.createdAt)).toLocaleDateString("de-DE")}`;
        info.append(name, date);
        button.type = "button";
        button.className = "text-button";
        button.textContent = "Entfernen";
        button.setAttribute("aria-label", `${key.label} entfernen`);
        button.onclick = () =>
          run(async (password) => {
            await authRequest(
              "/api/auth/passkeys",
              { id: key.id, password },
              "DELETE",
            );
            notify("Passkey entfernt. Andere Geräte wurden abgemeldet.");
          });
        li.append(info, button);
        list.append(li);
      }
    }
    async function run(action) {
      if (busy) return;
      const password = form.elements.password.value;
      if (!password) {
        error.textContent = "Bitte zuerst dein Passwort bestätigen.";
        form.elements.password.focus();
        return;
      }
      busy = true;
      error.textContent = "";
      document
        .querySelectorAll("#passkey-settings button")
        .forEach((b) => (b.disabled = true));
      try {
        await action(password);
        await refresh();
      } catch (e) {
        error.textContent = e.message;
      } finally {
        form.elements.password.value = "";
        busy = false;
        document
          .querySelectorAll("#passkey-settings button")
          .forEach((b) => (b.disabled = false));
        if (!passkeysSupported())
          form.querySelector('button[type="submit"]').disabled = true;
      }
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      run(async (password) => {
        const options = await authRequest(
          "/api/auth/passkeys/register/options",
          { password, label: form.elements.label.value },
        );
        // Do not retain the password while the operating system shows its dialog.
        form.elements.password.value = "";
        const credential = await usePasskey(options, true);
        await authRequest("/api/auth/passkeys/register/verify", credential);
        form.elements.label.value = "";
        notify("Passkey eingerichtet.");
      });
    };
    try {
      await refresh();
    } catch (e) {
      list.replaceChildren();
      error.textContent = e.message;
    }
  }
  function bindPassword() {
    const form = document.querySelector("#password-form");
    if (!form) return;
    form.onsubmit = async (event) => {
      event.preventDefault();
      const error = form.querySelector(".form-error"),
        button = form.querySelector("button"),
        values = new FormData(form);
      error.textContent = "";
      if (values.get("newPassword") !== values.get("confirmPassword")) {
        error.textContent = "Die neuen Passwörter stimmen nicht überein.";
        return;
      }
      button.disabled = true;
      try {
        await authRequest("/api/auth/password", Object.fromEntries(values));
        form.reset();
        await storage.sync();
        notify("Passwort geändert. Andere Geräte wurden abgemeldet.");
      } catch (e) {
        error.textContent = e.message;
      } finally {
        form.reset();
        button.disabled = false;
      }
    };
  }
  return { gate, bindGate, settings, bindSettings };
}
