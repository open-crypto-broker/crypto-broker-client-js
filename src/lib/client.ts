import 'reflect-metadata';
import * as grpc from '@grpc/grpc-js';
import { ClientOptions } from '@grpc/grpc-js';
import { UnaryCallback } from '@grpc/grpc-js/build/src/client.js';
import { defaultServiceConfig } from './conf/service_config.js';
import { formatValidateSignKeySource } from './utils/conversions.js';
import {
  CircuitBreakerConfig,
  circuitBreakerConfigFactory,
} from './conf/circuitbreaker_config.js';
import { randomUUID } from 'crypto';
import {
  // Benchmark
  BenchmarkRequest,
  BenchmarkResponse,
  // GRPC
  CryptoServiceClientImpl,
  CryptoDevServiceClientImpl,
  // Data Hashing
  HashOutputFormat as HashDataOutputFormat,
  HashDataRequest,
  HashDataResponse,
  // Certificate Signing
  SignOutputFormat as SignCertificateOutputFormat,
  SignCertificateRequest,
  SignCertificateResponse,
  // Data en/decryption
  KeySource,
  EncryptMetadata,
  EncryptDataRequest,
  EncryptDataResponse,
  DecryptMetadata,
  DecryptDataRequest,
  DecryptDataResponse,
  // Data Signing
  SignatureFormat as SignatureFormat,
  SignKeySource,
  SignDataRequest,
  SignDataResponse,
  VerifyDataRequest,
  VerifyDataResponse,
  MessageSizeLimit as MessageSizeLimit,
} from './proto/cryptobroker/v1/messages.js';
import {
  HealthCheckRequest,
  HealthCheckResponse,
  HealthClientImpl,
} from './proto/third_party/grpc/health/v1/health.js';
import {
  validateBenchmarkPayload,
  validateHashDataPayload,
  validateSignCertificatePayload,
  validateEncryptDataPayload,
  validateDecryptDataPayload,
  validateSignDataPayload,
  validateVerifyDataPayload,
} from './request_validation.js';
import CircuitBreaker from 'opossum';

export {
  // responses
  DecryptDataResponse,
  EncryptDataResponse,
  HashDataResponse,
  SignCertificateResponse,
  SignDataResponse,
  // formats
  HashDataOutputFormat,
  SignCertificateOutputFormat,
  SignatureFormat,
};

export interface ConnectOptions {
  retryAmount: number;
}

type CreateCryptoBrokerClientParams = {
  grpcOptions?: grpc.ClientOptions;
  circuitBreakerOptions?: CircuitBreakerConfig;
  connectOptions?: ConnectOptions;
};

export interface TraceContext {
  traceId: string;
  spanId: string;
  traceFlags: string;
  traceState: string;
  correlationId: string;
}

export interface Metadata {
  id: string;
  traceContext?: TraceContext;
}

export interface BenchmarkPayload {
  metadata?: Metadata;
}

export interface HashDataPayload {
  profile: string;
  input: Uint8Array;
  metadata?: Metadata;
  outputFormat: HashDataOutputFormat;
  /** SHAKE output length in bytes; omit to use the profile minimum. */
  outputBytes?: number;
}

export interface SignCertificatePayload {
  profile: string;
  csr: string;
  caCert: string;
  keySource: SignKeySource;
  validNotBefore?: bigint;
  validNotAfter?: bigint;
  metadata?: Metadata;
  subject?: string;
  crlDistributionPoints?: string[];
  outputFormat: SignCertificateOutputFormat;
}

export interface EncryptDataPayload {
  profile: string;
  keySource: KeySource;
  plaintext: Uint8Array;
  encryptMetadata: EncryptMetadata;
  metadata?: Metadata;
}
export interface DecryptDataPayload {
  profile: string;
  keySource: KeySource;
  ciphertext: Uint8Array;
  decryptMetadata: DecryptMetadata;
  metadata?: Metadata;
}

export interface SignDataPayload {
  profile: string;
  keySource: SignKeySource;
  input: Uint8Array;
  signatureFormat: SignatureFormat;
  metadata?: Metadata;
}
export interface VerifyDataPayload {
  profile: string;
  keySource: SignKeySource;
  input: Uint8Array;
  signature: Uint8Array;
  signatureFormat: SignatureFormat;
  metadata?: Metadata;
}

const breakers = new WeakMap<object, Map<string, CircuitBreaker>>();

// circuit breaker decorator
function WithCircuitBreaker(
  _prototype: object,
  name: string,
  descriptor: PropertyDescriptor,
) {
  const original = descriptor.value;

  descriptor.value = function (...args: unknown[]) {
    const self = this as { breakerConfig: CircuitBreakerConfig };

    let byMethod = breakers.get(self);
    if (!byMethod) {
      byMethod = new Map();
      breakers.set(self, byMethod);
    }

    let breaker = byMethod.get(name);
    if (!breaker) {
      breaker = new CircuitBreaker(
        (...args: unknown[]) => original.apply(this, args),
        self.breakerConfig,
      );
      byMethod.set(name, breaker);
    }

    return breaker.fire(...args);
  };

  return descriptor;
}

export class CryptoBrokerClient {
  private client: CryptoServiceClientImpl;
  private healthClient: HealthClientImpl;
  private devClient: CryptoDevServiceClientImpl;
  private address: string;
  private conn: grpc.Client;
  private breakerConfig: CircuitBreakerConfig;

  constructor(opts: CreateCryptoBrokerClientParams = {}) {
    // setup of connection parameters
    this.address = 'unix:/tmp/open-crypto-broker/crypto-broker-server.sock';

    // apply grpc client configuration
    const grpcOptions: ClientOptions = {
      // set retry policy via service config
      ['grpc.service_config']: JSON.stringify(defaultServiceConfig),
      ...opts.grpcOptions,
      // add message limits
      ['grpc.max_send_message_length']:
        MessageSizeLimit.MESSAGE_SIZE_LIMIT_MAX_REQUEST_BYTES,
      ['grpc.max_receive_message_length']:
        MessageSizeLimit.MESSAGE_SIZE_LIMIT_MAX_RESPONSE_BYTES,
    };

    // apply circuit breaker configuration
    this.breakerConfig = circuitBreakerConfigFactory(
      opts.circuitBreakerOptions,
    );

    this.conn = new grpc.Client(
      this.address,
      grpc.credentials.createInsecure(),
      grpcOptions,
    );

    type RpcImpl = (
      service: string,
      method: string,
      data: Uint8Array,
    ) => Promise<Uint8Array>;

    const sendRequest: RpcImpl = (service, method, data) => {
      // Conventionally in gRPC, the request path looks like
      //   "package.names.ServiceName/MethodName",
      // we therefore construct such a string
      const path = `/${service}/${method}`;

      return new Promise((resolve, reject) => {
        // makeUnaryRequest transmits the result (and error) with a callback
        // transform this into a promise!
        const resultCallback: UnaryCallback<unknown> = (err, res) => {
          if (err) {
            return reject(err);
          }
          resolve(res as Uint8Array);
        };

        function passThrough(argument: unknown) {
          return argument;
        }

        // Using passThrough as the deserialize functions
        this.conn.makeUnaryRequest(
          path,
          (d) => Buffer.from(d),
          passThrough,
          data,
          resultCallback,
        );
      });
    };

    const rpc = { request: sendRequest };
    const hcRpc = {
      request: sendRequest,
    };
    this.client = new CryptoServiceClientImpl(rpc);
    this.healthClient = new HealthClientImpl(hcRpc);
    this.devClient = new CryptoDevServiceClientImpl(rpc);
  }

  static async NewLibrary(
    opts?: CreateCryptoBrokerClientParams,
  ): Promise<CryptoBrokerClient> {
    const instance = new CryptoBrokerClient(opts);

    const conn_max_retries: number = opts?.connectOptions?.retryAmount ?? 60;
    const conn_retry_delay_ms: number = 1000;

    for (let attempt = 1; attempt <= conn_max_retries; attempt++) {
      const deadline = Date.now() + conn_retry_delay_ms;

      try {
        await new Promise<void>((resolve, reject) => {
          instance.conn.waitForReady(deadline, (err) =>
            err ? reject(err) : resolve(),
          );
        });
        return instance; // when ready
      } catch {
        console.error(
          `Could not establish connection. Retrying... (${attempt}/${conn_max_retries})`,
        );
      }
    }

    throw new Error('retry limit reached');
  }

  async benchmarkData(payload: BenchmarkPayload): Promise<BenchmarkResponse> {
    validateBenchmarkPayload(payload);
    // Prepare the Request
    const req: BenchmarkRequest = {
      metadata: {
        id: payload.metadata?.id || randomUUID(),
        ...(payload.metadata?.traceContext !== undefined && {
          traceContext: payload.metadata?.traceContext,
        }),
      },
    };
    // Send the Request
    return this.devClient.Benchmark(req).then((res: BenchmarkResponse) => res);
  }

  @WithCircuitBreaker
  async hashData(payload: HashDataPayload): Promise<HashDataResponse> {
    validateHashDataPayload(payload);
    // Prepare the Request
    const req: HashDataRequest = {
      profile: payload.profile,
      input: payload.input,
      outputFormat: payload.outputFormat,
      outputBytes: payload.outputBytes,
      metadata: {
        id: payload.metadata?.id || randomUUID(),
        ...(payload.metadata?.traceContext !== undefined && {
          traceContext: payload.metadata?.traceContext,
        }),
      },
    };
    // Send the Request
    return this.client.HashData(req).then((res: HashDataResponse) => res);
  }

  @WithCircuitBreaker
  async signCertificate(
    payload: SignCertificatePayload,
  ): Promise<SignCertificateResponse> {
    validateSignCertificatePayload(payload);
    // re-format key source input
    const keySource = formatValidateSignKeySource(payload.keySource, 'private');
    // Prepare the Request
    const req: SignCertificateRequest = {
      profile: payload.profile,
      csr: payload.csr,
      caCert: payload.caCert,
      keySource: keySource,
      outputFormat: payload.outputFormat,
      metadata: {
        id: payload.metadata?.id || randomUUID(),
        ...(payload.metadata?.traceContext !== undefined && {
          traceContext: payload.metadata?.traceContext,
        }),
      },
      validNotBefore: payload.validNotBefore,
      validNotAfter: payload.validNotAfter,
      subject: payload.subject,
      crlDistributionPoints: payload.crlDistributionPoints || [],
    };
    // Send the Request
    return this.client
      .SignCertificate(req)
      .then((res: SignCertificateResponse) => res);
  }

  @WithCircuitBreaker
  async encryptData(payload: EncryptDataPayload): Promise<EncryptDataResponse> {
    validateEncryptDataPayload(payload);
    // Prepare the Request
    const req: EncryptDataRequest = {
      profile: payload.profile,
      keySource: payload.keySource,
      plaintext: payload.plaintext,
      encryptMetadata: payload.encryptMetadata,
      metadata: {
        id: payload.metadata?.id || randomUUID(),
        ...(payload.metadata?.traceContext !== undefined && {
          traceContext: payload.metadata?.traceContext,
        }),
      },
    };
    // Send the Request
    return this.client.EncryptData(req).then((res: EncryptDataResponse) => res);
  }

  @WithCircuitBreaker
  async decryptData(payload: DecryptDataPayload): Promise<DecryptDataResponse> {
    validateDecryptDataPayload(payload);
    // Prepare the Request
    const req: DecryptDataRequest = {
      profile: payload.profile,
      keySource: payload.keySource,
      ciphertext: payload.ciphertext,
      decryptMetadata: payload.decryptMetadata,
      metadata: {
        id: payload.metadata?.id || randomUUID(),
        ...(payload.metadata?.traceContext !== undefined && {
          traceContext: payload.metadata?.traceContext,
        }),
      },
    };
    // Send the Request
    return this.client.DecryptData(req).then((res: DecryptDataResponse) => res);
  }

  @WithCircuitBreaker
  async signData(payload: SignDataPayload): Promise<SignDataResponse> {
    validateSignDataPayload(payload);
    // re-format key source input
    const keySource = formatValidateSignKeySource(payload.keySource, 'private');
    // Prepare the Request
    const req: SignDataRequest = {
      profile: payload.profile,
      keySource: keySource,
      input: payload.input,
      signatureFormat: payload.signatureFormat,
      metadata: {
        id: payload.metadata?.id || randomUUID(),
        ...(payload.metadata?.traceContext !== undefined && {
          traceContext: payload.metadata?.traceContext,
        }),
      },
    };
    // Send the Request
    return this.client.SignData(req).then((res: SignDataResponse) => res);
  }

  @WithCircuitBreaker
  async verifyData(payload: VerifyDataPayload): Promise<VerifyDataResponse> {
    validateVerifyDataPayload(payload);
    // re-format key source input
    const keySource = formatValidateSignKeySource(payload.keySource, 'public');
    // Prepare the Request
    const req: VerifyDataRequest = {
      profile: payload.profile,
      keySource: keySource,
      input: payload.input,
      signature: payload.signature,
      signatureFormat: payload.signatureFormat,
      metadata: {
        id: payload.metadata?.id || randomUUID(),
        ...(payload.metadata?.traceContext !== undefined && {
          traceContext: payload.metadata?.traceContext,
        }),
      },
    };
    // Send the Request
    return this.client.VerifyData(req).then((res: VerifyDataResponse) => res);
  }

  @WithCircuitBreaker
  async healthData(): Promise<HealthCheckResponse> {
    const req: HealthCheckRequest = {
      service: '',
    };
    // setting the UNKNOWN service status in the case the server is not reachable
    const status_unknown: HealthCheckResponse = {
      status: 0,
    };

    return this.healthClient
      .Check(req)
      .then((res: HealthCheckResponse) => res)
      .catch(() => status_unknown);
  }
}

export const VERSION = __VERSION__;
export const GIT_HASH = __GIT_HASH__;
