import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  sign,
} from "node:crypto";
import { isoCBOR } from "@simplewebauthn/server/helpers";
const hash = (value) => createHash("sha256").update(value).digest();
const b64 = (value) => Buffer.from(value).toString("base64url");

// A software authenticator produces real P-256 public keys, CBOR attestation and signed assertions.
export function authenticator({ origin, userID }) {
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  const jwk = publicKey.export({ format: "jwk" });
  const publicBytes = isoCBOR.encode(
    new Map([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(jwk.x, "base64url")],
      [-3, Buffer.from(jwk.y, "base64url")],
    ]),
  );
  const credentialId = randomBytes(32);
  const id = b64(credentialId);
  const clientData = (challenge, type, extra = {}) =>
    Buffer.from(
      JSON.stringify({ type, challenge, origin, crossOrigin: false, ...extra }),
    );
  const authData = (flags, counter, rp = new URL(origin).hostname) => {
    const count = Buffer.alloc(4);
    count.writeUInt32BE(counter);
    return Buffer.concat([hash(rp), Buffer.from([flags]), count]);
  };
  return {
    id,
    register(challenge, extra = {}, flags = 0x45) {
      const length = Buffer.alloc(2);
      length.writeUInt16BE(credentialId.length);
      const data = Buffer.concat([
        authData(flags, 0),
        Buffer.alloc(16),
        length,
        credentialId,
        publicBytes,
      ]);
      const attestation = isoCBOR.encode(
        new Map([
          ["fmt", "none"],
          ["attStmt", new Map()],
          ["authData", data],
        ]),
      );
      return {
        id,
        rawId: id,
        type: "public-key",
        clientExtensionResults: {},
        response: {
          clientDataJSON: b64(clientData(challenge, "webauthn.create", extra)),
          attestationObject: b64(attestation),
          transports: ["internal"],
        },
      };
    },
    authenticate(
      challenge,
      {
        extra = {},
        flags = 0x05,
        counter = 1,
        rp = new URL(origin).hostname,
        tamper = false,
      } = {},
    ) {
      const client = clientData(challenge, "webauthn.get", extra);
      const data = authData(flags, counter, rp);
      const signature = sign(
        "sha256",
        Buffer.concat([data, hash(client)]),
        privateKey,
      );
      if (tamper) {
        signature[signature.length - 1] ^= 1;
      }
      return {
        id,
        rawId: id,
        type: "public-key",
        clientExtensionResults: {},
        response: {
          clientDataJSON: b64(client),
          authenticatorData: b64(data),
          signature: b64(signature),
          userHandle: Buffer.from(userID).toString("base64url"),
        },
      };
    },
  };
}
