import { KeySource, SignKeySource } from '../proto/cryptobroker/v1/messages.js';

type KeyMode = 'public' | 'private';

function toPKCS8DER(key: Uint8Array, mode: KeyMode): Uint8Array {
  const keyDescriptions: Record<KeyMode, string> = {
    private: 'an unencrypted PKCS#8 private key (single block)',
    public: 'a SubjectPublicKeyInfo (SPKI) public key (single block)',
  };

  // 1 = prefix (indicates that it's not pkcs8)
  // 2 = type (public/private)
  // 3 = base64-encoded key contents
  const pemPattern =
    /^\s*-----BEGIN ([A-Z0-9 -]*?)(PRIVATE|PUBLIC) KEY-----([A-Za-z0-9+/=\s]*)-----END \1\2 KEY-----\s*$/;

  // If the file indicates PEM format, continue to validation, otherwise the key
  // is assumed to be DER formatted (see also "Raw Key Validation" in the Specification).
  const decodedKey = new TextDecoder().decode(key);
  if (decodedKey.match(/^\s*-----BEGIN(.*)\s*$/s)) {
    const pem = decodedKey.match(pemPattern);
    // check for single block pattern
    if (!pem) {
      throw new TypeError(
        `Unsupported key format: The key must be ${keyDescriptions[mode]}!`,
      );
    }
    // check if the header indicates the unencrypted PKCS#8 variant (via pem[1] match)
    if (pem && pem[1] !== '') {
      throw new TypeError(
        `Unsupported PEM variant: The key must be ${keyDescriptions[mode]}!`,
      );
    }
    if (pem && pem[2].toLowerCase() !== mode) {
      throw new TypeError(
        `Unexpected key type: The key must be ${keyDescriptions[mode]}!`,
      );
    }

    // checks done, extract and return DER part from PEM
    return new Uint8Array(Buffer.from(pem[3], 'base64'));
  } else {
    // assume DER as there is no indication of PEM
    return key;
  }
}

export function formatValidateSignKeySource(
  sks: SignKeySource,
  mode: KeyMode,
): SignKeySource {
  // output format is PKCS#8 for all raw keys
  if (sks.single !== undefined) {
    return {
      ...sks,
      single: {
        ...(sks.single.rawKey !== undefined && {
          rawKey: toPKCS8DER(sks.single.rawKey, mode),
        }),
        ...(sks.single.keyId !== undefined && { keyId: sks.single.keyId }),
      },
    };
  }
  if (sks.componentKeys !== undefined) {
    const newComponentKeyList: KeySource[] = [];
    // do the conversion for each key in the component list
    for (const ks of sks.componentKeys.keys) {
      // either rawKey or keyId must be supplied, which is validated before
      if (ks.rawKey !== undefined) {
        newComponentKeyList.push({
          rawKey: toPKCS8DER(ks.rawKey, mode),
        });
      } else {
        newComponentKeyList.push({
          keyId: ks.keyId,
        });
      }
    }
    return {
      ...sks,
      componentKeys: {
        keys: newComponentKeyList,
      },
    };
  }
  throw new Error('SignKeySource is invalid');
}
