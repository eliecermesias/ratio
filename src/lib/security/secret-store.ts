import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

export type SecretContext = {
  ownerId: string;
  purpose: string;
};

export type EncryptedSecret = {
  ciphertext: Uint8Array;
  iv: Uint8Array;
  authTag: Uint8Array;
  keyVersion: string;
};

export interface SecretStore {
  encrypt(plaintext: string, context: SecretContext): EncryptedSecret;
  decrypt(secret: EncryptedSecret, context: SecretContext): string;
  rotate(secret: EncryptedSecret, context: SecretContext): EncryptedSecret;
}

function associatedData(context: SecretContext) {
  if (!context.ownerId || !context.purpose) {
    throw new Error("El contexto del secreto es obligatorio.");
  }

  return Buffer.from(`${context.ownerId}\u0000${context.purpose}`, "utf8");
}

function normalizeKey(value: Uint8Array) {
  const key = Buffer.from(value);
  if (key.length !== KEY_BYTES) {
    throw new Error("Cada llave del almacén debe tener exactamente 32 bytes.");
  }
  return key;
}

export class AesGcmSecretStore implements SecretStore {
  private readonly keys: ReadonlyMap<string, Buffer>;
  private readonly activeKeyVersion: string;

  constructor(
    keys: Readonly<Record<string, Uint8Array>>,
    activeKeyVersion: string,
  ) {
    this.activeKeyVersion = activeKeyVersion;
    this.keys = new Map(
      Object.entries(keys).map(([version, key]) => [version, normalizeKey(key)]),
    );

    if (!this.keys.has(activeKeyVersion)) {
      throw new Error("La versión activa no existe en el anillo de llaves.");
    }
  }

  encrypt(plaintext: string, context: SecretContext): EncryptedSecret {
    if (!plaintext) {
      throw new Error("No se puede cifrar un secreto vacío.");
    }

    const key = this.keys.get(this.activeKeyVersion)!;
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    cipher.setAAD(associatedData(context));
    const ciphertext = Buffer.concat([
      cipher.update(plaintext, "utf8"),
      cipher.final(),
    ]);

    return {
      ciphertext,
      iv,
      authTag: cipher.getAuthTag(),
      keyVersion: this.activeKeyVersion,
    };
  }

  decrypt(secret: EncryptedSecret, context: SecretContext): string {
    const key = this.keys.get(secret.keyVersion);
    if (!key) {
      throw new Error("La llave requerida para descifrar no está disponible.");
    }

    try {
      const decipher = createDecipheriv(ALGORITHM, key, secret.iv);
      decipher.setAAD(associatedData(context));
      decipher.setAuthTag(Buffer.from(secret.authTag));
      return Buffer.concat([
        decipher.update(secret.ciphertext),
        decipher.final(),
      ]).toString("utf8");
    } catch {
      throw new Error("No fue posible descifrar el secreto.");
    }
  }

  rotate(secret: EncryptedSecret, context: SecretContext): EncryptedSecret {
    if (secret.keyVersion === this.activeKeyVersion) {
      return secret;
    }
    return this.encrypt(this.decrypt(secret, context), context);
  }
}

export function publicSecretMetadata(secret: EncryptedSecret) {
  return {
    configured: true as const,
    keyVersion: secret.keyVersion,
  };
}

export function secretStoreFromEnvironment(environment = process.env) {
  const activeVersion = environment.RATIO_SECRET_ACTIVE_VERSION;
  const encodedKeyring = environment.RATIO_SECRET_KEYRING;
  if (!activeVersion || !encodedKeyring) {
    throw new Error("El anillo de llaves de secretos no está configurado.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(encodedKeyring);
  } catch {
    throw new Error("El anillo de llaves de secretos no es JSON válido.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("El anillo de llaves de secretos no es válido.");
  }

  const keys = Object.fromEntries(
    Object.entries(parsed).map(([version, value]) => {
      if (typeof value !== "string") {
        throw new Error("Las llaves deben estar codificadas en base64.");
      }
      return [version, Buffer.from(value, "base64")];
    }),
  );
  return new AesGcmSecretStore(keys, activeVersion);
}
