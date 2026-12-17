# Crypto Broker Client

## Usage

The Crypto Broker Client is a Node.js library written in TypeScript that allows users to interact with a Crypto Broker Server running on the same machine. The library is a lightweight wrapper around the communication protocol (gRPC) and the basic structures used to call the server from a JS client.

### Installation

The following command can then be used to install the package to your project:

```bash
npm install @open-crypto-broker/cryptobroker-client # or for a specific version:
npm install @open-crypto-broker/cryptobroker-client@0.3.0
```

Alternatively, you can also reference this git repository (and provide a dedicated version or branch tag if needed):

```bash
npm install github:open-crypto-broker/crypto-broker-client-js#v0.3.0 # or
npm install https://github.com/open-crypto-broker/crypto-broker-client-js#v0.3.0
```

### Library Usage

To use the Crypto Broker Library, simply create a client instance and call the functions with the specified parameters. Code examples for both TypeScript and CommonJS can be found below:

<details open>

<summary>TypeScript Examples</summary>

```ts
import {
  HashDataOutputFormat,
  HashDataResponse,
  SignCertificateOutputFormat,
  SignCertificateResponse,
  EncryptDataResponse,
  DecryptDataResponse,
  SignDataResponse,
  VerifyDataResponse,
  SignatureFormat,
  CryptoBrokerClient
} from "@open-crypto-broker/cryptobroker-client";
import { randomUUID } from 'crypto';

const cryptoLib = await CryptoBrokerClient.NewLibrary();

const hashDataResponse: HashDataResponse = await cryptoLib.hashData({
    profile: profile,
    input: Buffer.from(data),
    outputFormat: HashDataOutputFormat.HASH_OUTPUT_FORMAT_HEX,
    // Optional values
    outputBytes: 128 // note, that this can only be provided if an XOF (like SHAKE) is used
    metadata: {
        id : randomUUID(),
    },
});
console.log(`Hashed Data response: ${hashDataResponse.hashValueHex}`);

const signCertificateResponse: SignCertificateResponse = await cryptoLib.signCertificate({
    profile: profile,
    csr: csr,
    caCert: caCert,
    keySource: {
      single: {
        keyId: myKMSKeyId,
      },
    },
    outputFormat: SignCertificateOutputFormat.SIGN_OUTPUT_FORMAT_PEM,
    // Optional values
    validNotBefore: BigInt(Math.floor(new Date().getTime() / 1000)), // now
    validNotAfter: BigInt(Math.floor(new Date().getTime() / 1000 + 86400 * 30)), // 30 days
    subject: "CN=MyCert,O=SAP,ST=BA,C=DE",
    crlDistributionPoints: [
        'http://example.com/crls/list1.crl',
        'http://example.com/crls/list2.crl',
    ],
    metadata: {
        id: randomUUID(),
    },
});
console.log("Certificate signed by CryptoBroker in PEM format:\n", signCertificateResponse.pem);

const encryptDataResponse: EncryptDataResponse = await cryptoLib.encryptData({
  profile: profile,
  keySource: {
    rawKey: Buffer.from('...', 'hex'),
  },
  plaintext: toEncrypt,
  encryptMetadata: {
    nonce: Buffer.from('this-should-be-random-and-never-be-reused'),
    // Optional values
    aad: Buffer.from('42 is the answer'),
  },
  metadata: {
    id : randomUUID(),
  },
});
console.log(`Encrypted Data by CryptoBroker: ${encryptDataResponse.ciphertext}`);
console.log(`Nonce: ${encryptDataResponse.cipherMetadata.nonce}`);
console.log(`AAD: ${encryptDataResponse.cipherMetadata.aad}`);
console.log(`Tag: ${encryptDataResponse.cipherMetadata.tag}`);

const decryptDataResponse: DecryptDataResponse = await cryptoLib.decryptData({
  profile: profile,
  keySource: {
    keyId: myKMSKeyId, 
  },
  ciphertext: Buffer.from(toDecrypt),
  decryptMetadata: {
    nonce: Buffer.from('...', 'hex'),
    tag: Buffer.from('...', 'hex'),
    // Optional values
    aad: Buffer.from('...'),
  },
  metadata: {
    id : randomUUID(),
  },
});
console.log(`Decrypted Data by CryptoBroker: ${decryptDataResponse.plaintext}`);

const signDataResponse: SignDataResponse = await cryptoLib.signData({
  profile: profile,
  keySource: {
    single: {
      keyId: myKMSKeyId,
    },
  },
  input: Buffer.from(messageToSign),
  signatureFormat: SignatureFormat.SIGNATURE_FORMAT_CMS,
  metadata: {
    id : randomUUID(),
  },
});
console.log(`Signature: ${signDataResponse.signature}`);

const verifyDataResponse: VerifyDataResponse = await cryptoLib.verifyData({
  profile: profile,
  keySource: {
    single: {
      keyId: myKMSKeyId,
    },
  },
  input: Buffer.from(signedMessage),
  signature: Buffer.from(signature),
  signatureFormat: SignatureFormat.SIGNATURE_FORMAT_CMS,
  metadata: {
    id : randomUUID(),
  },
});
console.log(`Signature was ${verifyDataResponse.valid ? 'valid' : 'invalid'}.`);

```

</details>

<details>

<summary>CommonJS Example</summary>

```js
const client = require("@open-crypto-broker/cryptobroker-client");
const crypto = require('crypto');

client.CryptoBrokerClient.NewLibrary()
  .then((cryptoLib) => cryptoLib.hashData({
    profile: "Default",
    input: Buffer.from("Hello world"),
    outputFormat: client.HashDataOutputFormat.HASH_OUTPUT_FORMAT_HEX,
    // Optional values
    metadata: {
      id: randomUUID(),
    }
  })
    .then((hashDataResponse) => console.log(`Response: ${JSON.stringify(hashDataResponse, 0, 2)}`)));
```

</details>

Further, it is also possible to check the health status of the server:

```ts
enum ServingStatus {
  UNKNOWN = 0,
  SERVING = 1,
  NOT_SERVING = 2,
  /** SERVICE_UNKNOWN - Used only by the Watch method. */
  SERVICE_UNKNOWN = 3,
  UNRECOGNIZED = -1,
}

const healthResponse = await cryptoLib.healthData();
console.log(`Status: ${ServingStatus[healthResponse.status]}`);
```

Note, that the possible status values are described in the [specification](https://github.com/open-crypto-broker/crypto-broker-documentation).

## Additional CryptoBrokerClient Configurations

The library provides further configuration options for operational flexibility.

### Retry Mechanisms

If an initial connection to the crypto broker server could not be established, the library attempts to connect every second for a specified amount of time. This amount can be configured via `retryAmount` using `connectOptions`, for example:

<details>

<summary>Example</summary>

```ts
const options = {
  connectOptions: {
    retryAmount: 60,
  }
}
const cryptoLib = await CryptoBrokerClient.NewLibrary(options);
```

</details>

NOTE: We do not recommend using values that are too low, as this can lead to undesirable connection behavior and early program restarts. It is recommended to use health checks to probe for the connection readiness of the server.

To change the gRPC retry policy (which handles each request), the `grpc.service_config` can be configured using `grpcOptions`, for example:

<details>

<summary>Example</summary>

```ts
const options = {
  grpcOptions: {
    'grpc.service_config': JSON.stringify({
      methodConfig: [
        {
          name: [{}],
          retryPolicy: {
            maxAttempts: 5,
            initialBackoff: '0.5s',
            maxBackoff: '5s',
            backoffMultiplier: 2.0,
            retryableStatusCodes: ['UNAVAILABLE', 'RESOURCE_EXHAUSTED', 'ABORTED'],
          },
        },
      ],
    }),
  }
}
const cryptoLib = await CryptoBrokerClient.NewLibrary(options);
```

</details>

### Circuit Breaker Configuration

The Circuit Breaker can be configured via the CircuitBreakerConfig using `circuitBreakerOptions`, for example:

<details>

<summary>Example</summary>

```ts
const options = {
  circuitBreakerOptions: {
    enabled: true,
    name: 'crypto-grpc',
    rollingCountTimeout: 120000,
    timeout: 30000,
    errorThresholdPercentage: 25,
    resetTimeout: 5000,
    failureStatusCodes: [
      14, // UNAVAILABLE
      8,  // RESOURCE_EXHAUSTED
      10, // ABORTED
    ],
    errorFilter: (error) => { /* ... */ }
  },
}
const cryptoLib = await CryptoBrokerClient.NewLibrary(options);
```

</details>

## Development

This section covers how to contribute to the project and develop it further.

### Pre-requisites

In order to develop, build and test the project locally, you need Node.js installed and run the installation with `npm install`.

For running commands using the `Taskfile` tool, you need to have Taskfile installed. Please check the documentation on [how to install Taskfile](https://taskfile.dev/installation/). If you don't have Taskfile support, you can directly use the commands specified in the Taskfile on your local terminal, provided you meet the requirements.

If you want to update the protobuf files you need to install the [protoc](https://protobuf.dev/installation/) tool and run the proto task:

```bash
task tools && task proto
```

Note: The task assumes that "apt" is your package manager.

Please note, that the generated files are supposed to be committed to the repository.

Additionally, this repository uses husky as a pre-commit hook for the project.
Make sure to run `npm install` at least once before committing to this repository.

The [server repository](https://github.com/open-crypto-broker/crypto-broker-server/), is recommended in order to perform end-to-end testing.

### Building

The source code is under the `/src` folder. This code is compiled and the output saved in the `/dist` folder.
To compile the binaries you can use `npm run build`, or simply use the Taskfile:

```bash
task build
```

### Testing

The client uses `jest` as a testing framework. The only logic tested is the one of the client itself. For this, the gRPC server functions are mocked, and their responses hard-coded. The purpose of this testing is thus to ensure compliance project-wide and that the client follows the general [library's specification](https://github.com/open-crypto-broker/crypto-broker-documentation/blob/main/spec/0003-library.md). For a full end-to-end testing, please check the [deployment repository](https://github.com/open-crypto-broker/crypto-broker-deployment).

To start the tests you can use `npm run test`, or simply use the Taskfile:

```bash
task unit-test
```

If you want to additionally invoke the local pipeline for code formatting, testing and vulnerability checks,
you can run all of these commands with:

```bash
task ci
```

The same pipeline will run in GitHub Actions when submitting a Pull Request, so it is recommended to also clone and run the testing of the deployment repository.

## Deployment

For an example deployment and end-to-end tests you can use the [deployment repository](https://github.com/open-crypto-broker/crypto-broker-deployment).

## Support, Feedback, Contributing

This project is open to feature requests/suggestions, bug reports etc. via [GitHub issues](https://github.com/open-crypto-broker/crypto-broker-client-js/issues). Contribution and feedback are encouraged and always welcome. For more information about how to contribute, the project structure, as well as additional contribution information, see our [Contribution Guidelines](CONTRIBUTING.md).

## Security / Disclosure

If you find any bug that may be a security problem, please follow our instructions at [in our security policy](https://github.com/open-crypto-broker/crypto-broker-client-js/security/policy) on how to report it. Please do not create GitHub issues for security-related doubts or problems.

## Code of Conduct

We as members, contributors, and leaders pledge to make participation in our community a harassment-free experience for everyone. By participating in this project, you agree to abide by its [Code of Conduct](https://github.com/open-crypto-broker/.github/blob/main/CODE_OF_CONDUCT.md) at all times.

## Licensing

Copyright 2025 SAP SE or an SAP affiliate company and Open Crypto Broker contributors. Please see our [LICENSE](LICENSE) for copyright and license information. Detailed information including third-party components and their licensing/copyright information is available [via the REUSE tool](https://api.reuse.software/info/github.com/open-crypto-broker/crypto-broker-client-js).
