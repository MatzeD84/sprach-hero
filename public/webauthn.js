// Only encoding and browser API calls live here; all security decisions are made by the server.
export const passkeysSupported = () =>
  window.isSecureContext && typeof PublicKeyCredential !== "undefined";

const decode = (value) =>
  Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (char) =>
    char.charCodeAt(0),
  );
const encode = (value) =>
  btoa(String.fromCharCode(...new Uint8Array(value)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export async function authRequest(path, body, method = "POST") {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json", "X-Sprach-Hero": "1" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      response.status === 429
        ? "Zu viele Versuche. Bitte später erneut versuchen."
        : error.error || "Anfrage fehlgeschlagen.",
    );
  }
  return response.json();
}

function serialize(key, register) {
  if (!key) {
    throw new Error("Keine Gerätefreigabe erhalten.");
  }
  const response = { clientDataJSON: encode(key.response.clientDataJSON) };
  if (register) {
    response.attestationObject = encode(key.response.attestationObject);
    response.transports = key.response.getTransports?.() || [];
  } else {
    response.authenticatorData = encode(key.response.authenticatorData);
    response.signature = encode(key.response.signature);
    response.userHandle = key.response.userHandle
      ? encode(key.response.userHandle)
      : null;
  }
  return {
    id: key.id,
    rawId: encode(key.rawId),
    type: key.type,
    response,
    clientExtensionResults: key.getClientExtensionResults(),
  };
}

export async function usePasskey(options, register = false) {
  if (!passkeysSupported()) {
    throw new Error(
      "Dieser Browser unterstützt hier keine Passkeys. Bitte das Passwort verwenden.",
    );
  }
  const publicKey = { ...options, challenge: decode(options.challenge) };
  if (register) {
    publicKey.user = { ...options.user, id: decode(options.user.id) };
    publicKey.excludeCredentials = options.excludeCredentials?.map((key) => ({
      ...key,
      id: decode(key.id),
    }));
  } else if (options.allowCredentials) {
    publicKey.allowCredentials = options.allowCredentials.map((key) => ({
      ...key,
      id: decode(key.id),
    }));
  }
  try {
    const key = await navigator.credentials[register ? "create" : "get"]({
      publicKey,
    });
    return serialize(key, register);
  } catch (error) {
    if (error.name === "NotAllowedError" || error.name === "AbortError") {
      throw new Error(
        "Gerätefreigabe abgebrochen oder kein passender Passkey gefunden. Bitte erneut versuchen oder das Passwort verwenden.",
        { cause: error },
      );
    }
    if (error.name === "InvalidStateError") {
      throw new Error(
        "Für diesen Passkey-Anbieter ist bereits ein Passkey eingerichtet.",
        {
          cause: error,
        },
      );
    }
    throw new Error(
      "Passkey konnte nicht verwendet werden. Bitte Browser und Geräteeinstellungen prüfen.",
      { cause: error },
    );
  }
}
