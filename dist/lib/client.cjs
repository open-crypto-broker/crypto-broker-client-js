Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
			desc = __getOwnPropDesc(from, key);
			__defProp(to, key, {
				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
				enumerable: !desc || desc.enumerable
			});
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
require("reflect-metadata");
let _grpc_grpc_js = require("@grpc/grpc-js");
let crypto = require("crypto");
let opossum = require("opossum");
_grpc_grpc_js = __toESM(_grpc_grpc_js, 1);
opossum = __toESM(opossum, 1);
// src/lib/conf/service_config.ts
const defaultServiceConfig = { methodConfig: [{
	name: [{}],
	retryPolicy: {
		maxAttempts: 5,
		initialBackoff: "0.5s",
		maxBackoff: "5s",
		backoffMultiplier: 2,
		retryableStatusCodes: [
			"UNAVAILABLE",
			"RESOURCE_EXHAUSTED",
			"ABORTED"
		]
	}
}] };
// src/lib/utils/conversions.ts
function toPKCS8DER(key, mode) {
	const keyDescriptions = {
		private: "an unencrypted PKCS#8 private key (single block)",
		public: "a SubjectPublicKeyInfo (SPKI) public key (single block)"
	};
	const pemPattern = /^\s*-----BEGIN ([A-Z0-9 -]*?)(PRIVATE|PUBLIC) KEY-----([A-Za-z0-9+/=\s]*)-----END \1\2 KEY-----\s*$/;
	const decodedKey = new TextDecoder().decode(key);
	if (decodedKey.match(/^\s*-----BEGIN(.*)\s*$/s)) {
		const pem = decodedKey.match(pemPattern);
		if (!pem) throw new TypeError(`Unsupported key format: The key must be ${keyDescriptions[mode]}!`);
		if (pem && pem[1] !== "") throw new TypeError(`Unsupported PEM variant: The key must be ${keyDescriptions[mode]}!`);
		if (pem && pem[2].toLowerCase() !== mode) throw new TypeError(`Unexpected key type: The key must be ${keyDescriptions[mode]}!`);
		return new Uint8Array(Buffer.from(pem[3], "base64"));
	} else return key;
}
function formatValidateSignKeySource(sks, mode) {
	if (sks.single !== void 0) return {
		...sks,
		single: {
			...sks.single.rawKey !== void 0 && { rawKey: toPKCS8DER(sks.single.rawKey, mode) },
			...sks.single.keyId !== void 0 && { keyId: sks.single.keyId }
		}
	};
	if (sks.componentKeys !== void 0) {
		const newComponentKeyList = [];
		for (const ks of sks.componentKeys.keys) if (ks.rawKey !== void 0) newComponentKeyList.push({ rawKey: toPKCS8DER(ks.rawKey, mode) });
		else newComponentKeyList.push({ keyId: ks.keyId });
		return {
			...sks,
			componentKeys: { keys: newComponentKeyList }
		};
	}
	throw new Error("SignKeySource is invalid");
}
// src/lib/conf/circuitbreaker_config.ts
const circuitBreakerConfigFactory = (override) => {
	const defaultConfig = {
		enabled: true,
		name: "crypto-grpc",
		rollingCountTimeout: 12e4,
		timeout: 3e4,
		errorThresholdPercentage: 25,
		resetTimeout: 5e3,
		failureStatusCodes: [
			14,
			8,
			10
		]
	};
	const failureStatusCodes = override?.failureStatusCodes ?? defaultConfig.failureStatusCodes ?? [];
	return {
		...defaultConfig,
		...override,
		errorFilter: (err) => {
			return typeof err === "object" && "code" in err && typeof err.code === "number" && !failureStatusCodes.includes(err.code);
		}
	};
};
// node_modules/@bufbuild/protobuf/dist/esm/wire/varint.js
/**
* Read a 64 bit varint as two JS numbers.
*
* Stores the low and high words on the reader.
*
* Copyright 2008 Google Inc.  All rights reserved.
*
* See https://github.com/protocolbuffers/protobuf/blob/8a71927d74a4ce34efe2d8769fda198f52d20d12/js/experimental/runtime/kernel/buffer_decoder.js#L175
*/
function varint64read() {
	const buf = this.buf;
	let pos = this.pos;
	let lo = 0;
	let hi = 0;
	for (let shift = 0; shift < 28; shift += 7) {
		const b = buf[pos++];
		lo |= (b & 127) << shift;
		if ((b & 128) == 0) {
			this.pos = pos;
			this.assertBounds();
			this.varint64Lo = lo;
			this.varint64Hi = hi;
			return;
		}
	}
	const middleByte = buf[pos++];
	lo |= (middleByte & 15) << 28;
	hi = (middleByte & 112) >> 4;
	if ((middleByte & 128) == 0) {
		this.pos = pos;
		this.assertBounds();
		this.varint64Lo = lo;
		this.varint64Hi = hi;
		return;
	}
	for (let shift = 3; shift <= 31; shift += 7) {
		const b = buf[pos++];
		hi |= (b & 127) << shift;
		if ((b & 128) == 0) {
			this.pos = pos;
			this.assertBounds();
			this.varint64Lo = lo;
			this.varint64Hi = hi;
			return;
		}
	}
	throw new Error("invalid varint");
}
const TWO_PWR_32_DBL = 4294967296;
/**
* Parse decimal string of 64 bit integer value as two JS numbers.
*
* Copyright 2008 Google Inc.  All rights reserved.
*
* See https://github.com/protocolbuffers/protobuf-javascript/blob/a428c58273abad07c66071d9753bc4d1289de426/experimental/runtime/int64.js#L10
*/
function int64FromString(dec) {
	const minus = dec[0] === "-";
	if (minus) dec = dec.slice(1);
	const base = 1e6;
	let lowBits = 0;
	let highBits = 0;
	function add1e6digit(begin, end) {
		const digit1e6 = Number(dec.slice(begin, end));
		highBits *= base;
		lowBits = lowBits * base + digit1e6;
		if (lowBits >= TWO_PWR_32_DBL) {
			highBits = highBits + (lowBits / TWO_PWR_32_DBL | 0);
			lowBits = lowBits % TWO_PWR_32_DBL;
		}
	}
	add1e6digit(-24, -18);
	add1e6digit(-18, -12);
	add1e6digit(-12, -6);
	add1e6digit(-6);
	return minus ? negate(lowBits, highBits) : newBits(lowBits, highBits);
}
/**
* Losslessly converts a 64-bit signed integer in 32:32 split representation
* into a decimal string.
*
* Copyright 2008 Google Inc.  All rights reserved.
*
* See https://github.com/protocolbuffers/protobuf-javascript/blob/a428c58273abad07c66071d9753bc4d1289de426/experimental/runtime/int64.js#L10
*/
function int64ToString(lo, hi) {
	let bits = newBits(lo, hi);
	const negative = bits.hi & 0x80000000;
	if (negative) bits = negate(bits.lo, bits.hi);
	const result = uInt64ToString(bits.lo, bits.hi);
	return negative ? "-" + result : result;
}
/**
* Losslessly converts a 64-bit unsigned integer in 32:32 split representation
* into a decimal string.
*
* Copyright 2008 Google Inc.  All rights reserved.
*
* See https://github.com/protocolbuffers/protobuf-javascript/blob/a428c58273abad07c66071d9753bc4d1289de426/experimental/runtime/int64.js#L10
*/
function uInt64ToString(lo, hi) {
	({lo, hi} = toUnsigned(lo, hi));
	if (hi <= 2097151) return String(TWO_PWR_32_DBL * hi + lo);
	const low = lo & 0xffffff;
	const mid = (lo >>> 24 | hi << 8) & 0xffffff;
	const high = hi >> 16 & 65535;
	let digitA = low + mid * 6777216 + high * 6710656;
	let digitB = mid + high * 8147497;
	let digitC = high * 2;
	const base = 1e7;
	if (digitA >= base) {
		digitB += Math.floor(digitA / base);
		digitA %= base;
	}
	if (digitB >= base) {
		digitC += Math.floor(digitB / base);
		digitB %= base;
	}
	return digitC.toString() + decimalFrom1e7WithLeadingZeros(digitB) + decimalFrom1e7WithLeadingZeros(digitA);
}
function toUnsigned(lo, hi) {
	return {
		lo: lo >>> 0,
		hi: hi >>> 0
	};
}
function newBits(lo, hi) {
	return {
		lo: lo | 0,
		hi: hi | 0
	};
}
/**
* Returns two's compliment negation of input.
* @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Bitwise_Operators#Signed_32-bit_integers
*/
function negate(lowBits, highBits) {
	highBits = ~highBits;
	if (lowBits) lowBits = ~lowBits + 1;
	else highBits += 1;
	return newBits(lowBits, highBits);
}
/**
* Returns decimal representation of digit1e7 with leading zeros.
*/
const decimalFrom1e7WithLeadingZeros = (digit1e7) => {
	const partial = String(digit1e7);
	return "0000000".slice(partial.length) + partial;
};
/**
* Read an unsigned 32 bit varint.
*
* See https://github.com/protocolbuffers/protobuf/blob/8a71927d74a4ce34efe2d8769fda198f52d20d12/js/experimental/runtime/kernel/buffer_decoder.js#L220
*/
function varint32read() {
	let b = this.buf[this.pos++];
	if ((b & 128) === 0) {
		this.assertBounds();
		return b;
	}
	let result = b & 127;
	b = this.buf[this.pos++];
	result |= (b & 127) << 7;
	if ((b & 128) === 0) {
		this.assertBounds();
		return result;
	}
	b = this.buf[this.pos++];
	result |= (b & 127) << 14;
	if ((b & 128) === 0) {
		this.assertBounds();
		return result;
	}
	b = this.buf[this.pos++];
	result |= (b & 127) << 21;
	if ((b & 128) === 0) {
		this.assertBounds();
		return result;
	}
	b = this.buf[this.pos++];
	result |= (b & 15) << 28;
	for (let readBytes = 5; (b & 128) !== 0 && readBytes < 10; readBytes++) b = this.buf[this.pos++];
	if ((b & 128) !== 0) throw new Error("invalid varint");
	this.assertBounds();
	return result >>> 0;
}
// node_modules/@bufbuild/protobuf/dist/esm/proto-int64.js
/**
* Int64Support for the current environment.
*/
const protoInt64 = /*@__PURE__*/ makeInt64Support();
function makeInt64Support() {
	const dv = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
	if (typeof BigInt === "function" && typeof dv.getBigInt64 === "function" && typeof dv.getBigUint64 === "function" && typeof dv.setBigInt64 === "function" && typeof dv.setBigUint64 === "function" && (!!globalThis.Deno || !!globalThis.Bun || typeof process != "object" || typeof process.env != "object" || process.env.BUF_BIGINT_DISABLE !== "1")) {
		const MIN = BigInt("-9223372036854775808");
		const MAX = BigInt("9223372036854775807");
		const UMIN = BigInt("0");
		const UMAX = BigInt("18446744073709551615");
		return {
			zero: BigInt(0),
			supported: true,
			parse(value) {
				const bi = typeof value == "bigint" ? value : BigInt(value);
				if (bi > MAX || bi < MIN) throw new Error(`invalid int64: ${value}`);
				return bi;
			},
			uParse(value) {
				const bi = typeof value == "bigint" ? value : BigInt(value);
				if (bi > UMAX || bi < UMIN) throw new Error(`invalid uint64: ${value}`);
				return bi;
			},
			enc(value) {
				dv.setBigInt64(0, this.parse(value), true);
				return {
					lo: dv.getInt32(0, true),
					hi: dv.getInt32(4, true)
				};
			},
			uEnc(value) {
				dv.setBigInt64(0, this.uParse(value), true);
				return {
					lo: dv.getInt32(0, true),
					hi: dv.getInt32(4, true)
				};
			},
			dec(lo, hi) {
				dv.setInt32(0, lo, true);
				dv.setInt32(4, hi, true);
				return dv.getBigInt64(0, true);
			},
			uDec(lo, hi) {
				dv.setInt32(0, lo, true);
				dv.setInt32(4, hi, true);
				return dv.getBigUint64(0, true);
			}
		};
	}
	return {
		zero: "0",
		supported: false,
		parse(value) {
			if (typeof value != "string") value = value.toString();
			assertInt64String(value);
			return value;
		},
		uParse(value) {
			if (typeof value != "string") value = value.toString();
			assertUInt64String(value);
			return value;
		},
		enc(value) {
			if (typeof value != "string") value = value.toString();
			assertInt64String(value);
			return int64FromString(value);
		},
		uEnc(value) {
			if (typeof value != "string") value = value.toString();
			assertUInt64String(value);
			return int64FromString(value);
		},
		dec(lo, hi) {
			return int64ToString(lo, hi);
		},
		uDec(lo, hi) {
			return uInt64ToString(lo, hi);
		}
	};
}
function assertInt64String(value) {
	if (!/^-?[0-9]+$/.test(value)) throw new Error("invalid int64: " + value);
}
function assertUInt64String(value) {
	if (!/^[0-9]+$/.test(value)) throw new Error("invalid uint64: " + value);
}
// node_modules/@bufbuild/protobuf/dist/esm/wire/text-encoding.js
let te;
/**
* Protobuf-ES requires the Text Encoding API to convert UTF-8 from and to
* binary. This WHATWG API is widely available, but it is not part of the
* ECMAScript standard. This function used to be the way to supply an
* implementation on runtimes that do not provide one.
*
* It only configures the copy of the library it is imported from. To provide
* the encoding API for every copy of Protobuf-ES in an isolate, install
* `TextEncoder` (with the methods `encode` and optionally `encodeInto`) and
* `TextDecoder` (with the `fatal: true` and `ignoreBOM: true` constructor
* arguments and the `decode` method) on `globalThis`.
*
* Providing `encodeUtf8Into` is optional for backwards compatibility. If it
* is omitted, we emulate it with a wrapper that calls `encodeUtf8`.
*
* Note that the Text Encoding API does not provide a way to validate UTF-8.
* Our implementation uses String.prototype.isWellFormed, and falls back
* to use encodeURIComponent().
*
* @deprecated Install `TextEncoder` and `TextDecoder` on `globalThis` instead.
*/
function configureTextEncoding(textEncoding) {
	var _a;
	te = Object.assign(Object.assign({}, textEncoding), { encodeUtf8Into: (_a = textEncoding.encodeUtf8Into) !== null && _a !== void 0 ? _a : emulateEncodeInto(textEncoding.encodeUtf8.bind(textEncoding)) });
}
function getTextEncoding() {
	if (!te) {
		const globals = globalThis;
		if (!globals.TextEncoder || !globals.TextDecoder) throw new Error("encoding API missing: install TextEncoder and TextDecoder on globalThis");
		const textEncoder = new globals.TextEncoder();
		const textDecoder = new globals.TextDecoder("utf-8", { ignoreBOM: true });
		let textDecoderStrict;
		const config = {
			encodeUtf8(text) {
				return textEncoder.encode(text);
			},
			decodeUtf8(bytes, strict) {
				if (strict) {
					if (!textDecoderStrict) textDecoderStrict = new globals.TextDecoder("utf-8", {
						fatal: true,
						ignoreBOM: true
					});
					return textDecoderStrict.decode(bytes);
				}
				return textDecoder.decode(bytes);
			},
			checkUtf8(text) {
				try {
					encodeURIComponent(text);
					return true;
				} catch (_) {
					return false;
				}
			}
		};
		if (textEncoder.encodeInto) config.encodeUtf8Into = textEncoder.encodeInto.bind(textEncoder);
		const nativeStringIsWellFormed = String.prototype.isWellFormed;
		if (nativeStringIsWellFormed) config.checkUtf8 = (text) => {
			return nativeStringIsWellFormed.call(text);
		};
		configureTextEncoding(config);
	}
	return te;
}
/**
* Simplistic polyfill for encodeUtf8Into.
*
* @private
*/
function emulateEncodeInto(encodeUtf8) {
	return (text, dest) => {
		const bytes = encodeUtf8(text);
		dest.set(bytes);
		return { written: bytes.byteLength };
	};
}
// node_modules/@bufbuild/protobuf/dist/esm/wire/binary-encoding.js
/**
* Protobuf binary format wire types.
*
* A wire type provides just enough information to find the length of the
* following value.
*
* See https://developers.google.com/protocol-buffers/docs/encoding#structure
*/
var WireType;
(function(WireType) {
	/**
	* Used for int32, int64, uint32, uint64, sint32, sint64, bool, enum
	*/
	WireType[WireType["Varint"] = 0] = "Varint";
	/**
	* Used for fixed64, sfixed64, double.
	* Always 8 bytes with little-endian byte order.
	*/
	WireType[WireType["Bit64"] = 1] = "Bit64";
	/**
	* Used for string, bytes, embedded messages, packed repeated fields
	*
	* Only repeated numeric types (types which use the varint, 32-bit,
	* or 64-bit wire types) can be packed. In proto3, such fields are
	* packed by default.
	*/
	WireType[WireType["LengthDelimited"] = 2] = "LengthDelimited";
	/**
	* Start of a tag-delimited aggregate, such as a proto2 group, or a message
	* in editions with message_encoding = DELIMITED.
	*/
	WireType[WireType["StartGroup"] = 3] = "StartGroup";
	/**
	* End of a tag-delimited aggregate.
	*/
	WireType[WireType["EndGroup"] = 4] = "EndGroup";
	/**
	* Used for fixed32, sfixed32, float.
	* Always 4 bytes with little-endian byte order.
	*/
	WireType[WireType["Bit32"] = 5] = "Bit32";
})(WireType || (WireType = {}));
var BinaryWriter = class {
	constructor(encodeUtf8) {
		/**
		* Previous fork positions (the write position at the time
		* `fork()` was called).
		*/
		this.stackPos = [];
		this.encodeUtf8Into = encodeUtf8 ? emulateEncodeInto(encodeUtf8) : getTextEncoding().encodeUtf8Into;
		this.buffer = EMPTY_BUFFER;
		this.viewCache = EMPTY_VIEW;
		this.pos = 0;
	}
	ensureCapacity(size) {
		const required = this.pos + size;
		if (required > this.buffer.length) {
			let newLen = this.buffer.length || INITIAL_SIZE;
			while (newLen < required) newLen *= 2;
			const newBuf = new Uint8Array(newLen);
			if (this.pos > 0) newBuf.set(this.buffer);
			this.buffer = newBuf;
		}
	}
	/**
	* The DataView over `buffer`, rebuilt only if the buffer has grown since it
	* was last used.
	*/
	view() {
		const bytes = this.buffer;
		const view = this.viewCache;
		if (view.byteLength === bytes.byteLength) return view;
		const newView = new DataView(bytes.buffer);
		this.viewCache = newView;
		return newView;
	}
	/**
	* Return all bytes written and reset this writer.
	*/
	finish() {
		const result = this.buffer.slice(0, this.pos);
		this.pos = 0;
		this.stackPos = [];
		return result;
	}
	/**
	* Start a new fork for length-delimited data like a message
	* or a packed repeated field.
	*
	* Must be joined later with `join()`.
	*/
	fork() {
		this.stackPos.push(this.pos);
		this.ensureCapacity(DEFAULT_LEN_PREFIX_SIZE);
		this.buffer[this.pos++] = 0;
		return this;
	}
	/**
	* Join the last fork. Write its length and bytes, then
	* return to the previous state.
	*/
	join() {
		const forkPos = this.stackPos.pop();
		if (forkPos === void 0) throw new Error("invalid state, fork stack empty");
		const len = this.pos - forkPos - DEFAULT_LEN_PREFIX_SIZE;
		const lenPrefixSize = varint32Size(len);
		if (lenPrefixSize > DEFAULT_LEN_PREFIX_SIZE) {
			this.ensureCapacity(lenPrefixSize - DEFAULT_LEN_PREFIX_SIZE);
			this.buffer.copyWithin(forkPos + lenPrefixSize, forkPos + DEFAULT_LEN_PREFIX_SIZE, this.pos);
		}
		this.pos = forkPos;
		this.uint32(len);
		this.pos += len;
		return this;
	}
	/**
	* Writes a tag (field number and wire type).
	*
	* Equivalent to `uint32( (fieldNo << 3 | type) >>> 0 )`.
	*
	* Generated code should compute the tag ahead of time and call `uint32()`.
	*/
	tag(fieldNo, type) {
		return this.uint32((fieldNo << 3 | type) >>> 0);
	}
	/**
	* Write a chunk of raw bytes.
	*/
	raw(chunk) {
		this.ensureCapacity(chunk.length);
		this.buffer.set(chunk, this.pos);
		this.pos += chunk.length;
		return this;
	}
	/**
	* Write a `uint32` value, an unsigned 32 bit varint.
	*/
	uint32(value) {
		assertUInt32(value);
		this.ensureCapacity(5);
		if (value < 128) {
			this.buffer[this.pos++] = value;
			return this;
		}
		while (value > 127) {
			this.buffer[this.pos++] = value & 127 | 128;
			value >>>= 7;
		}
		this.buffer[this.pos++] = value;
		return this;
	}
	/**
	* Write a `int32` value, a signed 32 bit varint.
	*/
	int32(value) {
		assertInt32(value);
		if (value >= 0) return this.uint32(value);
		this.ensureCapacity(10);
		for (let i = 0; i < 9; i++) {
			this.buffer[this.pos++] = value & 127 | 128;
			value >>= 7;
		}
		this.buffer[this.pos++] = 1;
		return this;
	}
	/**
	* Write a `bool` value, a varint.
	*/
	bool(value) {
		this.ensureCapacity(1);
		this.buffer[this.pos++] = value ? 1 : 0;
		return this;
	}
	/**
	* Write a `bytes` value, length-delimited arbitrary data.
	*/
	bytes(value) {
		this.uint32(value.byteLength);
		return this.raw(value);
	}
	/**
	* Write a `string` value, length-delimited data converted to UTF-8 text.
	*/
	string(value) {
		if (typeof value !== "string") value = String(value);
		const len = value.length;
		if (len <= ASCII_MAX_LENGTH) {
			this.ensureCapacity(len + 1);
			const ascii = this.buffer;
			let pos = this.pos;
			ascii[pos++] = len;
			let i = 0;
			for (; i < len; i++) {
				const code = value.charCodeAt(i);
				if (code > 127) break;
				ascii[pos++] = code;
			}
			if (i == len) {
				this.pos = pos;
				return this;
			}
		}
		this.ensureCapacity(len * 3 + 5);
		const lenPrefixSizeGuess = varint32Size(len);
		const buf = this.buffer;
		const start = this.pos;
		const { written } = this.encodeUtf8Into(value, buf.subarray(start + lenPrefixSizeGuess));
		const lenPrefixSize = varint32Size(written);
		if (lenPrefixSize != lenPrefixSizeGuess) buf.copyWithin(start + lenPrefixSize, start + lenPrefixSizeGuess, start + lenPrefixSizeGuess + written);
		this.uint32(written);
		this.pos += written;
		return this;
	}
	/**
	* Write a `float` value, 32-bit floating point number.
	*/
	float(value) {
		assertFloat32(value);
		this.ensureCapacity(4);
		this.view().setFloat32(this.pos, value, true);
		this.pos += 4;
		return this;
	}
	/**
	* Write a `double` value, a 64-bit floating point number.
	*/
	double(value) {
		this.ensureCapacity(8);
		this.view().setFloat64(this.pos, value, true);
		this.pos += 8;
		return this;
	}
	/**
	* Write a `fixed32` value, an unsigned, fixed-length 32-bit integer.
	*/
	fixed32(value) {
		assertUInt32(value);
		this.ensureCapacity(4);
		this.view().setUint32(this.pos, value, true);
		this.pos += 4;
		return this;
	}
	/**
	* Write a `sfixed32` value, a signed, fixed-length 32-bit integer.
	*/
	sfixed32(value) {
		assertInt32(value);
		this.ensureCapacity(4);
		this.view().setInt32(this.pos, value, true);
		this.pos += 4;
		return this;
	}
	/**
	* Write a `sint32` value, a signed, zigzag-encoded 32-bit varint.
	*/
	sint32(value) {
		assertInt32(value);
		return this.uint32((value << 1 ^ value >> 31) >>> 0);
	}
	/**
	* Write a `sfixed64` value, a signed, fixed-length 64-bit integer.
	*/
	sfixed64(value) {
		const tc = protoInt64.enc(value);
		this.ensureCapacity(8);
		const view = this.view();
		view.setInt32(this.pos, tc.lo, true);
		view.setInt32(this.pos + 4, tc.hi, true);
		this.pos += 8;
		return this;
	}
	/**
	* Write a `fixed64` value, an unsigned, fixed-length 64 bit integer.
	*/
	fixed64(value) {
		const tc = protoInt64.uEnc(value);
		this.ensureCapacity(8);
		const view = this.view();
		view.setInt32(this.pos, tc.lo, true);
		view.setInt32(this.pos + 4, tc.hi, true);
		this.pos += 8;
		return this;
	}
	/**
	* Write a `int64` value, a signed 64-bit varint.
	*/
	int64(value) {
		const tc = protoInt64.enc(value);
		return this.writeVarint64(tc.lo, tc.hi);
	}
	/**
	* Write a `sint64` value, a signed, zig-zag-encoded 64-bit varint.
	*/
	sint64(value) {
		const tc = protoInt64.enc(value), sign = tc.hi >> 31, lo = tc.lo << 1 ^ sign, hi = (tc.hi << 1 | tc.lo >>> 31) ^ sign;
		return this.writeVarint64(lo, hi);
	}
	/**
	* Write a `uint64` value, an unsigned 64-bit varint.
	*/
	uint64(value) {
		const tc = protoInt64.uEnc(value);
		return this.writeVarint64(tc.lo, tc.hi);
	}
	/**
	* Write a 64-bit varint directly into the buffer. Accepts the value as
	* split low/high 32-bit words.
	*
	* Ported from varint64write() to avoid the intermediate number[] buffer.
	* See https://github.com/protocolbuffers/protobuf/blob/8a71927d74a4ce34efe2d8769fda198f52d20d12/js/experimental/runtime/kernel/writer.js#L344
	*/
	writeVarint64(lo, hi) {
		this.ensureCapacity(10);
		const buf = this.buffer;
		let pos = this.pos;
		for (let i = 0; i < 28; i = i + 7) {
			const shift = lo >>> i;
			const hasNext = !(shift >>> 7 == 0 && hi == 0);
			buf[pos++] = (hasNext ? shift | 128 : shift) & 255;
			if (!hasNext) {
				this.pos = pos;
				return this;
			}
		}
		const splitBits = lo >>> 28 & 15 | (hi & 7) << 4;
		const hasMoreBits = !(hi >> 3 == 0);
		buf[pos++] = (hasMoreBits ? splitBits | 128 : splitBits) & 255;
		if (!hasMoreBits) {
			this.pos = pos;
			return this;
		}
		for (let i = 3; i < 31; i = i + 7) {
			const shift = hi >>> i;
			const hasNext = !(shift >>> 7 == 0);
			buf[pos++] = (hasNext ? shift | 128 : shift) & 255;
			if (!hasNext) {
				this.pos = pos;
				return this;
			}
		}
		buf[pos++] = hi >>> 31 & 1;
		this.pos = pos;
		return this;
	}
};
/**
* Capacity of the buffer allocated by the first write..
*/
const INITIAL_SIZE = 128;
/**
* Bytes `fork()` reserves for the length prefix, betting that the payload will
* be under 128 bytes. `join()` fills them in, and widens them if the bet was
* wrong.
*/
const DEFAULT_LEN_PREFIX_SIZE = 1;
/**
* Shared empty buffer used as the initial value before the first write.
* Avoids allocating and zeroing `INITIAL_SIZE` bytes per BinaryWriter when a
* writer is only used for a tiny message (or not used at all).
*/
const EMPTY_BUFFER = /* @__PURE__ */ new Uint8Array(0);
/**
* Shared empty view, paired with `EMPTY_BUFFER`. Never written to: any
* fixed-width write first grows the buffer, which replaces this view.
*/
const EMPTY_VIEW = new DataView(EMPTY_BUFFER.buffer);
/**
* Longest string on the ASCII fast paths. Must stay below 0x80, so
* that the writer's length prefix always fits a single varint byte.
*/
const ASCII_MAX_LENGTH = 32;
/**
* Number of bytes needed to encode `value` as an unsigned 32-bit varint.
*/
function varint32Size(value) {
	if (value < 128) return 1;
	if (value < 16384) return 2;
	if (value < 2097152) return 3;
	if (value < 268435456) return 4;
	return 5;
}
var BinaryReader = class {
	constructor(buf, decodeUtf8 = getTextEncoding().decodeUtf8) {
		this.decodeUtf8 = decodeUtf8;
		this.varint64Lo = 0;
		this.varint64Hi = 0;
		this.varint64 = varint64read;
		/**
		* Read a `uint32` field, an unsigned 32 bit varint.
		*/
		this.uint32 = varint32read;
		this.buf = buf;
		this.len = buf.length;
		this.pos = 0;
		this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
	}
	/**
	* Reads a tag - field number and wire type. Tags are uint32 varints; values
	* that do not fit in uint32 are rejected.
	*/
	tag() {
		const start = this.pos;
		const tag = this.uint32();
		const bytesRead = this.pos - start;
		if (bytesRead > 5 || bytesRead == 5 && this.buf[this.pos - 1] > 15) throw new Error("illegal tag: varint overflows uint32");
		const fieldNo = tag >>> 3;
		const wireType = tag & 7;
		if (fieldNo <= 0 || wireType > 5) throw new Error("illegal tag: field no " + fieldNo + " wire type " + wireType);
		return [fieldNo, wireType];
	}
	/**
	* Skip one element and return the skipped data.
	*
	* When skipping StartGroup, provide the tags field number to check for
	* matching field number in the EndGroup tag. Recursion into nested groups
	* is guarded by the `recursionLimit` argument: When the limit is reached,
	* this method throws.
	*/
	skip(wireType, fieldNo, recursionLimit = 100) {
		let start = this.pos;
		switch (wireType) {
			case WireType.Varint:
				while (this.buf[this.pos++] & 128);
				break;
			case WireType.Bit64: this.pos += 4;
			case WireType.Bit32:
				this.pos += 4;
				break;
			case WireType.LengthDelimited:
				let len = this.uint32();
				this.pos += len;
				break;
			case WireType.StartGroup:
				if (recursionLimit <= 0) throw new Error("maximum recursion depth reached");
				for (;;) {
					const [fn, wt] = this.tag();
					if (wt === WireType.EndGroup) {
						if (fieldNo !== void 0 && fn !== fieldNo) throw new Error("invalid end group tag");
						break;
					}
					this.skip(wt, fn, recursionLimit - 1);
				}
				break;
			default: throw new Error("cant skip wire type " + wireType);
		}
		this.assertBounds();
		return this.buf.subarray(start, this.pos);
	}
	/**
	* Throws error if position in byte array is out of range.
	*/
	assertBounds() {
		if (this.pos > this.len) throw new RangeError("premature EOF");
	}
	/**
	* Read a `int32` field, a signed 32 bit varint.
	*/
	int32() {
		return this.uint32() | 0;
	}
	/**
	* Read a `sint32` field, a signed, zigzag-encoded 32-bit varint.
	*/
	sint32() {
		let zze = this.uint32();
		return zze >>> 1 ^ -(zze & 1);
	}
	/**
	* Read a `int64` field, a signed 64-bit varint.
	*/
	int64() {
		this.varint64();
		return protoInt64.dec(this.varint64Lo, this.varint64Hi);
	}
	/**
	* Read a `uint64` field, an unsigned 64-bit varint.
	*/
	uint64() {
		this.varint64();
		return protoInt64.uDec(this.varint64Lo, this.varint64Hi);
	}
	/**
	* Read a `sint64` field, a signed, zig-zag-encoded 64-bit varint.
	*/
	sint64() {
		this.varint64();
		let lo = this.varint64Lo;
		let hi = this.varint64Hi;
		let s = -(lo & 1);
		lo = (lo >>> 1 | (hi & 1) << 31) ^ s;
		hi = hi >>> 1 ^ s;
		return protoInt64.dec(lo, hi);
	}
	/**
	* Read a `bool` field, a variant.
	*/
	bool() {
		const b = this.buf[this.pos];
		if (b < 128) {
			this.pos++;
			return b !== 0;
		}
		this.varint64();
		return this.varint64Lo !== 0 || this.varint64Hi !== 0;
	}
	/**
	* Read a `fixed32` field, an unsigned, fixed-length 32-bit integer.
	*/
	fixed32() {
		return this.view.getUint32((this.pos += 4) - 4, true);
	}
	/**
	* Read a `sfixed32` field, a signed, fixed-length 32-bit integer.
	*/
	sfixed32() {
		return this.view.getInt32((this.pos += 4) - 4, true);
	}
	/**
	* Read a `fixed64` field, an unsigned, fixed-length 64 bit integer.
	*/
	fixed64() {
		return protoInt64.uDec(this.sfixed32(), this.sfixed32());
	}
	/**
	* Read a `fixed64` field, a signed, fixed-length 64-bit integer.
	*/
	sfixed64() {
		return protoInt64.dec(this.sfixed32(), this.sfixed32());
	}
	/**
	* Read a `float` field, 32-bit floating point number.
	*/
	float() {
		return this.view.getFloat32((this.pos += 4) - 4, true);
	}
	/**
	* Read a `double` field, a 64-bit floating point number.
	*/
	double() {
		return this.view.getFloat64((this.pos += 8) - 8, true);
	}
	/**
	* Read a `bytes` field, length-delimited arbitrary data.
	*/
	bytes() {
		let len = this.uint32(), start = this.pos;
		this.pos += len;
		this.assertBounds();
		return this.buf.subarray(start, start + len);
	}
	/**
	* Read a `string` field, length-delimited data converted to UTF-8 text. If
	* `strict` is true, throw on invalid UTF-8 instead of substituting U+FFFD.
	*/
	string(strict) {
		const len = this.uint32();
		const start = this.pos;
		this.pos += len;
		this.assertBounds();
		const buf = this.buf;
		if (len <= ASCII_MAX_LENGTH) {
			const codes = new Array(len);
			for (let i = 0; i < len; i++) {
				const byte = buf[start + i];
				if (byte > 127) return this.decodeUtf8(buf.subarray(start, this.pos), strict);
				codes[i] = byte;
			}
			return String.fromCharCode.apply(String, codes);
		}
		return this.decodeUtf8(buf.subarray(start, this.pos), strict);
	}
};
/**
* Assert a valid signed protobuf 32-bit integer as a number or string.
*/
function assertInt32(arg) {
	if (typeof arg == "string") arg = Number(arg);
	else if (typeof arg != "number") throw new Error("invalid int32: " + typeof arg);
	if (!Number.isInteger(arg) || arg > 0x7fffffff || arg < -0x80000000) throw new Error("invalid int32: " + arg);
}
/**
* Assert a valid unsigned protobuf 32-bit integer as a number or string.
*/
function assertUInt32(arg) {
	if (typeof arg == "string") arg = Number(arg);
	else if (typeof arg != "number") throw new Error("invalid uint32: " + typeof arg);
	if (!Number.isInteger(arg) || arg > 0xffffffff || arg < 0) throw new Error("invalid uint32: " + arg);
}
/**
* Assert a valid protobuf float32 value as a number or string.
*/
function assertFloat32(arg) {
	if (typeof arg == "string") {
		const o = arg;
		arg = Number(arg);
		if (Number.isNaN(arg) && o !== "NaN") throw new Error("invalid float32: " + o);
	} else if (typeof arg != "number") throw new Error("invalid float32: " + typeof arg);
	if (!Number.isFinite(Math.fround(arg)) && Number.isFinite(arg)) throw new Error("invalid float32: " + arg);
}
// src/lib/proto/cryptobroker/v1/messages.ts
/** Output formats */
let HashOutputFormat = /* @__PURE__ */ function(HashOutputFormat) {
	HashOutputFormat[HashOutputFormat["HASH_OUTPUT_FORMAT_UNSPECIFIED"] = 0] = "HASH_OUTPUT_FORMAT_UNSPECIFIED";
	HashOutputFormat[HashOutputFormat["HASH_OUTPUT_FORMAT_HEX"] = 1] = "HASH_OUTPUT_FORMAT_HEX";
	HashOutputFormat[HashOutputFormat["HASH_OUTPUT_FORMAT_RAW"] = 2] = "HASH_OUTPUT_FORMAT_RAW";
	HashOutputFormat[HashOutputFormat["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
	return HashOutputFormat;
}({});
function hashOutputFormatFromJSON(object) {
	switch (object) {
		case 0:
		case "HASH_OUTPUT_FORMAT_UNSPECIFIED": return 0;
		case 1:
		case "HASH_OUTPUT_FORMAT_HEX": return 1;
		case 2:
		case "HASH_OUTPUT_FORMAT_RAW": return 2;
		default: return -1;
	}
}
function hashOutputFormatToJSON(object) {
	switch (object) {
		case 0: return "HASH_OUTPUT_FORMAT_UNSPECIFIED";
		case 1: return "HASH_OUTPUT_FORMAT_HEX";
		case 2: return "HASH_OUTPUT_FORMAT_RAW";
		default: return "UNRECOGNIZED";
	}
}
let SignOutputFormat = /* @__PURE__ */ function(SignOutputFormat) {
	SignOutputFormat[SignOutputFormat["SIGN_OUTPUT_FORMAT_UNSPECIFIED"] = 0] = "SIGN_OUTPUT_FORMAT_UNSPECIFIED";
	SignOutputFormat[SignOutputFormat["SIGN_OUTPUT_FORMAT_DER"] = 1] = "SIGN_OUTPUT_FORMAT_DER";
	SignOutputFormat[SignOutputFormat["SIGN_OUTPUT_FORMAT_PEM"] = 2] = "SIGN_OUTPUT_FORMAT_PEM";
	SignOutputFormat[SignOutputFormat["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
	return SignOutputFormat;
}({});
function signOutputFormatFromJSON(object) {
	switch (object) {
		case 0:
		case "SIGN_OUTPUT_FORMAT_UNSPECIFIED": return 0;
		case 1:
		case "SIGN_OUTPUT_FORMAT_DER": return 1;
		case 2:
		case "SIGN_OUTPUT_FORMAT_PEM": return 2;
		default: return -1;
	}
}
function signOutputFormatToJSON(object) {
	switch (object) {
		case 0: return "SIGN_OUTPUT_FORMAT_UNSPECIFIED";
		case 1: return "SIGN_OUTPUT_FORMAT_DER";
		case 2: return "SIGN_OUTPUT_FORMAT_PEM";
		default: return "UNRECOGNIZED";
	}
}
/**
* Output format for signatures produced by SignData and accepted by VerifyData.
* SIGNATURE_FORMAT_CMS wraps the signature in an RFC 5652 CMS SignedData structure;
* the other formats carry the bare signature value in the requested encoding.
*/
let SignatureFormat = /* @__PURE__ */ function(SignatureFormat) {
	SignatureFormat[SignatureFormat["SIGNATURE_FORMAT_UNSPECIFIED"] = 0] = "SIGNATURE_FORMAT_UNSPECIFIED";
	SignatureFormat[SignatureFormat["SIGNATURE_FORMAT_RAW"] = 1] = "SIGNATURE_FORMAT_RAW";
	SignatureFormat[SignatureFormat["SIGNATURE_FORMAT_DER"] = 2] = "SIGNATURE_FORMAT_DER";
	SignatureFormat[SignatureFormat["SIGNATURE_FORMAT_PEM"] = 3] = "SIGNATURE_FORMAT_PEM";
	SignatureFormat[SignatureFormat["SIGNATURE_FORMAT_CMS"] = 4] = "SIGNATURE_FORMAT_CMS";
	SignatureFormat[SignatureFormat["UNRECOGNIZED"] = -1] = "UNRECOGNIZED";
	return SignatureFormat;
}({});
function signatureFormatFromJSON(object) {
	switch (object) {
		case 0:
		case "SIGNATURE_FORMAT_UNSPECIFIED": return 0;
		case 1:
		case "SIGNATURE_FORMAT_RAW": return 1;
		case 2:
		case "SIGNATURE_FORMAT_DER": return 2;
		case 3:
		case "SIGNATURE_FORMAT_PEM": return 3;
		case 4:
		case "SIGNATURE_FORMAT_CMS": return 4;
		default: return -1;
	}
}
function signatureFormatToJSON(object) {
	switch (object) {
		case 0: return "SIGNATURE_FORMAT_UNSPECIFIED";
		case 1: return "SIGNATURE_FORMAT_RAW";
		case 2: return "SIGNATURE_FORMAT_DER";
		case 3: return "SIGNATURE_FORMAT_PEM";
		case 4: return "SIGNATURE_FORMAT_CMS";
		default: return "UNRECOGNIZED";
	}
}
function createBaseMetadata() {
	return {
		id: "",
		deprecation: void 0,
		traceContext: void 0
	};
}
const Metadata = {
	encode(message, writer = new BinaryWriter()) {
		if (message.id !== "") writer.uint32(10).string(message.id);
		if (message.deprecation !== void 0) DeprecationWarning.encode(message.deprecation, writer.uint32(18).fork()).join();
		if (message.traceContext !== void 0) TraceContext.encode(message.traceContext, writer.uint32(26).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseMetadata();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.id = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.deprecation = DeprecationWarning.decode(reader, reader.uint32());
						continue;
					case 3:
						if (tag !== 26) break;
						message.traceContext = TraceContext.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			id: isSet$1(object.id) ? globalThis.String(object.id) : "",
			deprecation: isSet$1(object.deprecation) ? DeprecationWarning.fromJSON(object.deprecation) : void 0,
			traceContext: isSet$1(object.traceContext) ? TraceContext.fromJSON(object.traceContext) : isSet$1(object.trace_context) ? TraceContext.fromJSON(object.trace_context) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.id !== "") obj.id = message.id;
		if (message.deprecation !== void 0) obj.deprecation = DeprecationWarning.toJSON(message.deprecation);
		if (message.traceContext !== void 0) obj.traceContext = TraceContext.toJSON(message.traceContext);
		return obj;
	},
	create(base) {
		return Metadata.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseMetadata();
		message.id = object.id ?? "";
		message.deprecation = object.deprecation !== void 0 && object.deprecation !== null ? DeprecationWarning.fromPartial(object.deprecation) : void 0;
		message.traceContext = object.traceContext !== void 0 && object.traceContext !== null ? TraceContext.fromPartial(object.traceContext) : void 0;
		return message;
	}
};
function createBaseCryptoDescriptor() {
	return {
		profile: "",
		operation: "",
		algorithm: ""
	};
}
const CryptoDescriptor = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.operation !== "") writer.uint32(18).string(message.operation);
		if (message.algorithm !== "") writer.uint32(26).string(message.algorithm);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseCryptoDescriptor();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.operation = reader.string();
						continue;
					case 3:
						if (tag !== 26) break;
						message.algorithm = reader.string();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			operation: isSet$1(object.operation) ? globalThis.String(object.operation) : "",
			algorithm: isSet$1(object.algorithm) ? globalThis.String(object.algorithm) : ""
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.operation !== "") obj.operation = message.operation;
		if (message.algorithm !== "") obj.algorithm = message.algorithm;
		return obj;
	},
	create(base) {
		return CryptoDescriptor.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseCryptoDescriptor();
		message.profile = object.profile ?? "";
		message.operation = object.operation ?? "";
		message.algorithm = object.algorithm ?? "";
		return message;
	}
};
function createBaseDeprecationWarning() {
	return {
		profile: "",
		replacedBy: void 0,
		deprecatedSince: void 0,
		removeAfter: void 0,
		reason: void 0
	};
}
const DeprecationWarning = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.replacedBy !== void 0) writer.uint32(18).string(message.replacedBy);
		if (message.deprecatedSince !== void 0) writer.uint32(26).string(message.deprecatedSince);
		if (message.removeAfter !== void 0) writer.uint32(34).string(message.removeAfter);
		if (message.reason !== void 0) writer.uint32(42).string(message.reason);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseDeprecationWarning();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.replacedBy = reader.string();
						continue;
					case 3:
						if (tag !== 26) break;
						message.deprecatedSince = reader.string();
						continue;
					case 4:
						if (tag !== 34) break;
						message.removeAfter = reader.string();
						continue;
					case 5:
						if (tag !== 42) break;
						message.reason = reader.string();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			replacedBy: isSet$1(object.replacedBy) ? globalThis.String(object.replacedBy) : isSet$1(object.replaced_by) ? globalThis.String(object.replaced_by) : void 0,
			deprecatedSince: isSet$1(object.deprecatedSince) ? globalThis.String(object.deprecatedSince) : isSet$1(object.deprecated_since) ? globalThis.String(object.deprecated_since) : void 0,
			removeAfter: isSet$1(object.removeAfter) ? globalThis.String(object.removeAfter) : isSet$1(object.remove_after) ? globalThis.String(object.remove_after) : void 0,
			reason: isSet$1(object.reason) ? globalThis.String(object.reason) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.replacedBy !== void 0) obj.replacedBy = message.replacedBy;
		if (message.deprecatedSince !== void 0) obj.deprecatedSince = message.deprecatedSince;
		if (message.removeAfter !== void 0) obj.removeAfter = message.removeAfter;
		if (message.reason !== void 0) obj.reason = message.reason;
		return obj;
	},
	create(base) {
		return DeprecationWarning.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseDeprecationWarning();
		message.profile = object.profile ?? "";
		message.replacedBy = object.replacedBy ?? void 0;
		message.deprecatedSince = object.deprecatedSince ?? void 0;
		message.removeAfter = object.removeAfter ?? void 0;
		message.reason = object.reason ?? void 0;
		return message;
	}
};
function createBaseTraceContext() {
	return {
		traceId: "",
		spanId: "",
		traceFlags: "",
		traceState: "",
		correlationId: ""
	};
}
const TraceContext = {
	encode(message, writer = new BinaryWriter()) {
		if (message.traceId !== "") writer.uint32(10).string(message.traceId);
		if (message.spanId !== "") writer.uint32(18).string(message.spanId);
		if (message.traceFlags !== "") writer.uint32(26).string(message.traceFlags);
		if (message.traceState !== "") writer.uint32(34).string(message.traceState);
		if (message.correlationId !== "") writer.uint32(42).string(message.correlationId);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseTraceContext();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.traceId = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.spanId = reader.string();
						continue;
					case 3:
						if (tag !== 26) break;
						message.traceFlags = reader.string();
						continue;
					case 4:
						if (tag !== 34) break;
						message.traceState = reader.string();
						continue;
					case 5:
						if (tag !== 42) break;
						message.correlationId = reader.string();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			traceId: isSet$1(object.traceId) ? globalThis.String(object.traceId) : isSet$1(object.trace_id) ? globalThis.String(object.trace_id) : "",
			spanId: isSet$1(object.spanId) ? globalThis.String(object.spanId) : isSet$1(object.span_id) ? globalThis.String(object.span_id) : "",
			traceFlags: isSet$1(object.traceFlags) ? globalThis.String(object.traceFlags) : isSet$1(object.trace_flags) ? globalThis.String(object.trace_flags) : "",
			traceState: isSet$1(object.traceState) ? globalThis.String(object.traceState) : isSet$1(object.trace_state) ? globalThis.String(object.trace_state) : "",
			correlationId: isSet$1(object.correlationId) ? globalThis.String(object.correlationId) : isSet$1(object.correlation_id) ? globalThis.String(object.correlation_id) : ""
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.traceId !== "") obj.traceId = message.traceId;
		if (message.spanId !== "") obj.spanId = message.spanId;
		if (message.traceFlags !== "") obj.traceFlags = message.traceFlags;
		if (message.traceState !== "") obj.traceState = message.traceState;
		if (message.correlationId !== "") obj.correlationId = message.correlationId;
		return obj;
	},
	create(base) {
		return TraceContext.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseTraceContext();
		message.traceId = object.traceId ?? "";
		message.spanId = object.spanId ?? "";
		message.traceFlags = object.traceFlags ?? "";
		message.traceState = object.traceState ?? "";
		message.correlationId = object.correlationId ?? "";
		return message;
	}
};
function createBaseKeySource() {
	return {
		keyId: void 0,
		rawKey: void 0
	};
}
const KeySource = {
	encode(message, writer = new BinaryWriter()) {
		if (message.keyId !== void 0) writer.uint32(10).string(message.keyId);
		if (message.rawKey !== void 0) writer.uint32(18).bytes(message.rawKey);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseKeySource();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.keyId = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.rawKey = reader.bytes();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			keyId: isSet$1(object.keyId) ? globalThis.String(object.keyId) : isSet$1(object.key_id) ? globalThis.String(object.key_id) : void 0,
			rawKey: isSet$1(object.rawKey) ? bytesFromBase64(object.rawKey) : isSet$1(object.raw_key) ? bytesFromBase64(object.raw_key) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.keyId !== void 0) obj.keyId = message.keyId;
		if (message.rawKey !== void 0) obj.rawKey = base64FromBytes(message.rawKey);
		return obj;
	},
	create(base) {
		return KeySource.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseKeySource();
		message.keyId = object.keyId ?? void 0;
		message.rawKey = object.rawKey ?? void 0;
		return message;
	}
};
function createBaseSignKeySource() {
	return {
		single: void 0,
		componentKeys: void 0
	};
}
const SignKeySource = {
	encode(message, writer = new BinaryWriter()) {
		if (message.single !== void 0) KeySource.encode(message.single, writer.uint32(10).fork()).join();
		if (message.componentKeys !== void 0) ComponentKeys.encode(message.componentKeys, writer.uint32(18).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseSignKeySource();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.single = KeySource.decode(reader, reader.uint32());
						continue;
					case 2:
						if (tag !== 18) break;
						message.componentKeys = ComponentKeys.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			single: isSet$1(object.single) ? KeySource.fromJSON(object.single) : void 0,
			componentKeys: isSet$1(object.componentKeys) ? ComponentKeys.fromJSON(object.componentKeys) : isSet$1(object.component_keys) ? ComponentKeys.fromJSON(object.component_keys) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.single !== void 0) obj.single = KeySource.toJSON(message.single);
		if (message.componentKeys !== void 0) obj.componentKeys = ComponentKeys.toJSON(message.componentKeys);
		return obj;
	},
	create(base) {
		return SignKeySource.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseSignKeySource();
		message.single = object.single !== void 0 && object.single !== null ? KeySource.fromPartial(object.single) : void 0;
		message.componentKeys = object.componentKeys !== void 0 && object.componentKeys !== null ? ComponentKeys.fromPartial(object.componentKeys) : void 0;
		return message;
	}
};
function createBaseComponentKeys() {
	return { keys: [] };
}
const ComponentKeys = {
	encode(message, writer = new BinaryWriter()) {
		for (const v of message.keys) KeySource.encode(v, writer.uint32(10).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseComponentKeys();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.keys.push(KeySource.decode(reader, reader.uint32()));
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return { keys: globalThis.Array.isArray(object?.keys) ? object.keys.map((e) => KeySource.fromJSON(e)) : [] };
	},
	toJSON(message) {
		const obj = {};
		if (message.keys?.length) obj.keys = message.keys.map((e) => KeySource.toJSON(e));
		return obj;
	},
	create(base) {
		return ComponentKeys.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseComponentKeys();
		message.keys = object.keys?.map((e) => KeySource.fromPartial(e)) || [];
		return message;
	}
};
function createBaseEncryptMetadata() {
	return {
		nonce: /* @__PURE__ */ new Uint8Array(0),
		aad: void 0
	};
}
const EncryptMetadata = {
	encode(message, writer = new BinaryWriter()) {
		if (message.nonce.length !== 0) writer.uint32(10).bytes(message.nonce);
		if (message.aad !== void 0) writer.uint32(18).bytes(message.aad);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseEncryptMetadata();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.nonce = reader.bytes();
						continue;
					case 2:
						if (tag !== 18) break;
						message.aad = reader.bytes();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			nonce: isSet$1(object.nonce) ? bytesFromBase64(object.nonce) : /* @__PURE__ */ new Uint8Array(0),
			aad: isSet$1(object.aad) ? bytesFromBase64(object.aad) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.nonce.length !== 0) obj.nonce = base64FromBytes(message.nonce);
		if (message.aad !== void 0) obj.aad = base64FromBytes(message.aad);
		return obj;
	},
	create(base) {
		return EncryptMetadata.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseEncryptMetadata();
		message.nonce = object.nonce ?? /* @__PURE__ */ new Uint8Array(0);
		message.aad = object.aad ?? void 0;
		return message;
	}
};
function createBaseCipherMetadata() {
	return {
		keyId: void 0,
		nonce: /* @__PURE__ */ new Uint8Array(0),
		aad: void 0,
		tag: void 0
	};
}
const CipherMetadata = {
	encode(message, writer = new BinaryWriter()) {
		if (message.keyId !== void 0) writer.uint32(10).string(message.keyId);
		if (message.nonce.length !== 0) writer.uint32(18).bytes(message.nonce);
		if (message.aad !== void 0) writer.uint32(26).bytes(message.aad);
		if (message.tag !== void 0) writer.uint32(34).bytes(message.tag);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseCipherMetadata();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.keyId = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.nonce = reader.bytes();
						continue;
					case 3:
						if (tag !== 26) break;
						message.aad = reader.bytes();
						continue;
					case 4:
						if (tag !== 34) break;
						message.tag = reader.bytes();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			keyId: isSet$1(object.keyId) ? globalThis.String(object.keyId) : isSet$1(object.key_id) ? globalThis.String(object.key_id) : void 0,
			nonce: isSet$1(object.nonce) ? bytesFromBase64(object.nonce) : /* @__PURE__ */ new Uint8Array(0),
			aad: isSet$1(object.aad) ? bytesFromBase64(object.aad) : void 0,
			tag: isSet$1(object.tag) ? bytesFromBase64(object.tag) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.keyId !== void 0) obj.keyId = message.keyId;
		if (message.nonce.length !== 0) obj.nonce = base64FromBytes(message.nonce);
		if (message.aad !== void 0) obj.aad = base64FromBytes(message.aad);
		if (message.tag !== void 0) obj.tag = base64FromBytes(message.tag);
		return obj;
	},
	create(base) {
		return CipherMetadata.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseCipherMetadata();
		message.keyId = object.keyId ?? void 0;
		message.nonce = object.nonce ?? /* @__PURE__ */ new Uint8Array(0);
		message.aad = object.aad ?? void 0;
		message.tag = object.tag ?? void 0;
		return message;
	}
};
function createBaseDecryptMetadata() {
	return {
		nonce: /* @__PURE__ */ new Uint8Array(0),
		aad: void 0,
		tag: void 0
	};
}
const DecryptMetadata = {
	encode(message, writer = new BinaryWriter()) {
		if (message.nonce.length !== 0) writer.uint32(10).bytes(message.nonce);
		if (message.aad !== void 0) writer.uint32(18).bytes(message.aad);
		if (message.tag !== void 0) writer.uint32(26).bytes(message.tag);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseDecryptMetadata();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.nonce = reader.bytes();
						continue;
					case 2:
						if (tag !== 18) break;
						message.aad = reader.bytes();
						continue;
					case 3:
						if (tag !== 26) break;
						message.tag = reader.bytes();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			nonce: isSet$1(object.nonce) ? bytesFromBase64(object.nonce) : /* @__PURE__ */ new Uint8Array(0),
			aad: isSet$1(object.aad) ? bytesFromBase64(object.aad) : void 0,
			tag: isSet$1(object.tag) ? bytesFromBase64(object.tag) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.nonce.length !== 0) obj.nonce = base64FromBytes(message.nonce);
		if (message.aad !== void 0) obj.aad = base64FromBytes(message.aad);
		if (message.tag !== void 0) obj.tag = base64FromBytes(message.tag);
		return obj;
	},
	create(base) {
		return DecryptMetadata.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseDecryptMetadata();
		message.nonce = object.nonce ?? /* @__PURE__ */ new Uint8Array(0);
		message.aad = object.aad ?? void 0;
		message.tag = object.tag ?? void 0;
		return message;
	}
};
function createBaseHashDataRequest() {
	return {
		profile: "",
		input: /* @__PURE__ */ new Uint8Array(0),
		outputFormat: 0,
		outputBytes: void 0,
		metadata: void 0
	};
}
const HashDataRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.input.length !== 0) writer.uint32(18).bytes(message.input);
		if (message.outputFormat !== 0) writer.uint32(32).int32(message.outputFormat);
		if (message.outputBytes !== void 0) writer.uint32(40).uint32(message.outputBytes);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(26).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseHashDataRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.input = reader.bytes();
						continue;
					case 4:
						if (tag !== 32) break;
						message.outputFormat = reader.int32();
						continue;
					case 5:
						if (tag !== 40) break;
						message.outputBytes = reader.uint32();
						continue;
					case 3:
						if (tag !== 26) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			input: isSet$1(object.input) ? bytesFromBase64(object.input) : /* @__PURE__ */ new Uint8Array(0),
			outputFormat: isSet$1(object.outputFormat) ? hashOutputFormatFromJSON(object.outputFormat) : isSet$1(object.output_format) ? hashOutputFormatFromJSON(object.output_format) : 0,
			outputBytes: isSet$1(object.outputBytes) ? globalThis.Number(object.outputBytes) : isSet$1(object.output_bytes) ? globalThis.Number(object.output_bytes) : void 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.input.length !== 0) obj.input = base64FromBytes(message.input);
		if (message.outputFormat !== 0) obj.outputFormat = hashOutputFormatToJSON(message.outputFormat);
		if (message.outputBytes !== void 0) obj.outputBytes = Math.round(message.outputBytes);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return HashDataRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseHashDataRequest();
		message.profile = object.profile ?? "";
		message.input = object.input ?? /* @__PURE__ */ new Uint8Array(0);
		message.outputFormat = object.outputFormat ?? 0;
		message.outputBytes = object.outputBytes ?? void 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseHashDataResponse() {
	return {
		hashValueHex: void 0,
		hashValueRaw: void 0,
		descriptor: void 0,
		metadata: void 0
	};
}
const HashDataResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.hashValueHex !== void 0) writer.uint32(18).string(message.hashValueHex);
		if (message.hashValueRaw !== void 0) writer.uint32(26).bytes(message.hashValueRaw);
		if (message.descriptor !== void 0) CryptoDescriptor.encode(message.descriptor, writer.uint32(34).fork()).join();
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(10).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseHashDataResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 2:
						if (tag !== 18) break;
						message.hashValueHex = reader.string();
						continue;
					case 3:
						if (tag !== 26) break;
						message.hashValueRaw = reader.bytes();
						continue;
					case 4:
						if (tag !== 34) break;
						message.descriptor = CryptoDescriptor.decode(reader, reader.uint32());
						continue;
					case 1:
						if (tag !== 10) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			hashValueHex: isSet$1(object.hashValueHex) ? globalThis.String(object.hashValueHex) : isSet$1(object.hash_value_hex) ? globalThis.String(object.hash_value_hex) : void 0,
			hashValueRaw: isSet$1(object.hashValueRaw) ? bytesFromBase64(object.hashValueRaw) : isSet$1(object.hash_value_raw) ? bytesFromBase64(object.hash_value_raw) : void 0,
			descriptor: isSet$1(object.descriptor) ? CryptoDescriptor.fromJSON(object.descriptor) : void 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.hashValueHex !== void 0) obj.hashValueHex = message.hashValueHex;
		if (message.hashValueRaw !== void 0) obj.hashValueRaw = base64FromBytes(message.hashValueRaw);
		if (message.descriptor !== void 0) obj.descriptor = CryptoDescriptor.toJSON(message.descriptor);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return HashDataResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseHashDataResponse();
		message.hashValueHex = object.hashValueHex ?? void 0;
		message.hashValueRaw = object.hashValueRaw ?? void 0;
		message.descriptor = object.descriptor !== void 0 && object.descriptor !== null ? CryptoDescriptor.fromPartial(object.descriptor) : void 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseSignCertificateRequest() {
	return {
		profile: "",
		csr: "",
		caCert: void 0,
		keySource: void 0,
		validNotBefore: void 0,
		validNotAfter: void 0,
		subject: void 0,
		crlDistributionPoints: [],
		outputFormat: 0,
		metadata: void 0
	};
}
const SignCertificateRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.csr !== "") writer.uint32(18).string(message.csr);
		if (message.caCert !== void 0) writer.uint32(34).string(message.caCert);
		if (message.keySource !== void 0) SignKeySource.encode(message.keySource, writer.uint32(90).fork()).join();
		if (message.validNotBefore !== void 0) {
			if (BigInt.asUintN(64, message.validNotBefore) !== message.validNotBefore) throw new globalThis.Error("value provided for field message.validNotBefore of type uint64 too large");
			writer.uint32(48).uint64(message.validNotBefore);
		}
		if (message.validNotAfter !== void 0) {
			if (BigInt.asUintN(64, message.validNotAfter) !== message.validNotAfter) throw new globalThis.Error("value provided for field message.validNotAfter of type uint64 too large");
			writer.uint32(56).uint64(message.validNotAfter);
		}
		if (message.subject !== void 0) writer.uint32(66).string(message.subject);
		for (const v of message.crlDistributionPoints) writer.uint32(74).string(v);
		if (message.outputFormat !== 0) writer.uint32(80).int32(message.outputFormat);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(42).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseSignCertificateRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.csr = reader.string();
						continue;
					case 4:
						if (tag !== 34) break;
						message.caCert = reader.string();
						continue;
					case 11:
						if (tag !== 90) break;
						message.keySource = SignKeySource.decode(reader, reader.uint32());
						continue;
					case 6:
						if (tag !== 48) break;
						message.validNotBefore = reader.uint64();
						continue;
					case 7:
						if (tag !== 56) break;
						message.validNotAfter = reader.uint64();
						continue;
					case 8:
						if (tag !== 66) break;
						message.subject = reader.string();
						continue;
					case 9:
						if (tag !== 74) break;
						message.crlDistributionPoints.push(reader.string());
						continue;
					case 10:
						if (tag !== 80) break;
						message.outputFormat = reader.int32();
						continue;
					case 5:
						if (tag !== 42) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			csr: isSet$1(object.csr) ? globalThis.String(object.csr) : "",
			caCert: isSet$1(object.caCert) ? globalThis.String(object.caCert) : isSet$1(object.ca_cert) ? globalThis.String(object.ca_cert) : void 0,
			keySource: isSet$1(object.keySource) ? SignKeySource.fromJSON(object.keySource) : isSet$1(object.key_source) ? SignKeySource.fromJSON(object.key_source) : void 0,
			validNotBefore: isSet$1(object.validNotBefore) ? BigInt(object.validNotBefore) : isSet$1(object.valid_not_before) ? BigInt(object.valid_not_before) : void 0,
			validNotAfter: isSet$1(object.validNotAfter) ? BigInt(object.validNotAfter) : isSet$1(object.valid_not_after) ? BigInt(object.valid_not_after) : void 0,
			subject: isSet$1(object.subject) ? globalThis.String(object.subject) : void 0,
			crlDistributionPoints: globalThis.Array.isArray(object?.crlDistributionPoints) ? object.crlDistributionPoints.map((e) => globalThis.String(e)) : globalThis.Array.isArray(object?.crl_distribution_points) ? object.crl_distribution_points.map((e) => globalThis.String(e)) : [],
			outputFormat: isSet$1(object.outputFormat) ? signOutputFormatFromJSON(object.outputFormat) : isSet$1(object.output_format) ? signOutputFormatFromJSON(object.output_format) : 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.csr !== "") obj.csr = message.csr;
		if (message.caCert !== void 0) obj.caCert = message.caCert;
		if (message.keySource !== void 0) obj.keySource = SignKeySource.toJSON(message.keySource);
		if (message.validNotBefore !== void 0) obj.validNotBefore = message.validNotBefore.toString();
		if (message.validNotAfter !== void 0) obj.validNotAfter = message.validNotAfter.toString();
		if (message.subject !== void 0) obj.subject = message.subject;
		if (message.crlDistributionPoints?.length) obj.crlDistributionPoints = message.crlDistributionPoints;
		if (message.outputFormat !== 0) obj.outputFormat = signOutputFormatToJSON(message.outputFormat);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return SignCertificateRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseSignCertificateRequest();
		message.profile = object.profile ?? "";
		message.csr = object.csr ?? "";
		message.caCert = object.caCert ?? void 0;
		message.keySource = object.keySource !== void 0 && object.keySource !== null ? SignKeySource.fromPartial(object.keySource) : void 0;
		message.validNotBefore = object.validNotBefore !== void 0 && object.validNotBefore !== null ? BigInt(object.validNotBefore) : void 0;
		message.validNotAfter = object.validNotAfter !== void 0 && object.validNotAfter !== null ? BigInt(object.validNotAfter) : void 0;
		message.subject = object.subject ?? void 0;
		message.crlDistributionPoints = object.crlDistributionPoints?.map((e) => e) || [];
		message.outputFormat = object.outputFormat ?? 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseSignCertificateResponse() {
	return {
		pem: void 0,
		der: void 0,
		descriptor: void 0,
		metadata: void 0
	};
}
const SignCertificateResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.pem !== void 0) writer.uint32(18).string(message.pem);
		if (message.der !== void 0) writer.uint32(26).bytes(message.der);
		if (message.descriptor !== void 0) CryptoDescriptor.encode(message.descriptor, writer.uint32(34).fork()).join();
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(10).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseSignCertificateResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 2:
						if (tag !== 18) break;
						message.pem = reader.string();
						continue;
					case 3:
						if (tag !== 26) break;
						message.der = reader.bytes();
						continue;
					case 4:
						if (tag !== 34) break;
						message.descriptor = CryptoDescriptor.decode(reader, reader.uint32());
						continue;
					case 1:
						if (tag !== 10) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			pem: isSet$1(object.pem) ? globalThis.String(object.pem) : void 0,
			der: isSet$1(object.der) ? bytesFromBase64(object.der) : void 0,
			descriptor: isSet$1(object.descriptor) ? CryptoDescriptor.fromJSON(object.descriptor) : void 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.pem !== void 0) obj.pem = message.pem;
		if (message.der !== void 0) obj.der = base64FromBytes(message.der);
		if (message.descriptor !== void 0) obj.descriptor = CryptoDescriptor.toJSON(message.descriptor);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return SignCertificateResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseSignCertificateResponse();
		message.pem = object.pem ?? void 0;
		message.der = object.der ?? void 0;
		message.descriptor = object.descriptor !== void 0 && object.descriptor !== null ? CryptoDescriptor.fromPartial(object.descriptor) : void 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseSignDataRequest() {
	return {
		profile: "",
		keySource: void 0,
		input: /* @__PURE__ */ new Uint8Array(0),
		signatureFormat: 0,
		metadata: void 0
	};
}
const SignDataRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.keySource !== void 0) SignKeySource.encode(message.keySource, writer.uint32(18).fork()).join();
		if (message.input.length !== 0) writer.uint32(26).bytes(message.input);
		if (message.signatureFormat !== 0) writer.uint32(32).int32(message.signatureFormat);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(42).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseSignDataRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.keySource = SignKeySource.decode(reader, reader.uint32());
						continue;
					case 3:
						if (tag !== 26) break;
						message.input = reader.bytes();
						continue;
					case 4:
						if (tag !== 32) break;
						message.signatureFormat = reader.int32();
						continue;
					case 5:
						if (tag !== 42) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			keySource: isSet$1(object.keySource) ? SignKeySource.fromJSON(object.keySource) : isSet$1(object.key_source) ? SignKeySource.fromJSON(object.key_source) : void 0,
			input: isSet$1(object.input) ? bytesFromBase64(object.input) : /* @__PURE__ */ new Uint8Array(0),
			signatureFormat: isSet$1(object.signatureFormat) ? signatureFormatFromJSON(object.signatureFormat) : isSet$1(object.signature_format) ? signatureFormatFromJSON(object.signature_format) : 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.keySource !== void 0) obj.keySource = SignKeySource.toJSON(message.keySource);
		if (message.input.length !== 0) obj.input = base64FromBytes(message.input);
		if (message.signatureFormat !== 0) obj.signatureFormat = signatureFormatToJSON(message.signatureFormat);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return SignDataRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseSignDataRequest();
		message.profile = object.profile ?? "";
		message.keySource = object.keySource !== void 0 && object.keySource !== null ? SignKeySource.fromPartial(object.keySource) : void 0;
		message.input = object.input ?? /* @__PURE__ */ new Uint8Array(0);
		message.signatureFormat = object.signatureFormat ?? 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseSignDataResponse() {
	return {
		signature: /* @__PURE__ */ new Uint8Array(0),
		descriptor: void 0,
		metadata: void 0
	};
}
const SignDataResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.signature.length !== 0) writer.uint32(10).bytes(message.signature);
		if (message.descriptor !== void 0) CryptoDescriptor.encode(message.descriptor, writer.uint32(18).fork()).join();
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(26).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseSignDataResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.signature = reader.bytes();
						continue;
					case 2:
						if (tag !== 18) break;
						message.descriptor = CryptoDescriptor.decode(reader, reader.uint32());
						continue;
					case 3:
						if (tag !== 26) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			signature: isSet$1(object.signature) ? bytesFromBase64(object.signature) : /* @__PURE__ */ new Uint8Array(0),
			descriptor: isSet$1(object.descriptor) ? CryptoDescriptor.fromJSON(object.descriptor) : void 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.signature.length !== 0) obj.signature = base64FromBytes(message.signature);
		if (message.descriptor !== void 0) obj.descriptor = CryptoDescriptor.toJSON(message.descriptor);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return SignDataResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseSignDataResponse();
		message.signature = object.signature ?? /* @__PURE__ */ new Uint8Array(0);
		message.descriptor = object.descriptor !== void 0 && object.descriptor !== null ? CryptoDescriptor.fromPartial(object.descriptor) : void 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseVerifyDataRequest() {
	return {
		profile: "",
		keySource: void 0,
		input: /* @__PURE__ */ new Uint8Array(0),
		signature: /* @__PURE__ */ new Uint8Array(0),
		signatureFormat: 0,
		metadata: void 0
	};
}
const VerifyDataRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.keySource !== void 0) SignKeySource.encode(message.keySource, writer.uint32(18).fork()).join();
		if (message.input.length !== 0) writer.uint32(26).bytes(message.input);
		if (message.signature.length !== 0) writer.uint32(34).bytes(message.signature);
		if (message.signatureFormat !== 0) writer.uint32(40).int32(message.signatureFormat);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(50).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseVerifyDataRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.keySource = SignKeySource.decode(reader, reader.uint32());
						continue;
					case 3:
						if (tag !== 26) break;
						message.input = reader.bytes();
						continue;
					case 4:
						if (tag !== 34) break;
						message.signature = reader.bytes();
						continue;
					case 5:
						if (tag !== 40) break;
						message.signatureFormat = reader.int32();
						continue;
					case 6:
						if (tag !== 50) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			keySource: isSet$1(object.keySource) ? SignKeySource.fromJSON(object.keySource) : isSet$1(object.key_source) ? SignKeySource.fromJSON(object.key_source) : void 0,
			input: isSet$1(object.input) ? bytesFromBase64(object.input) : /* @__PURE__ */ new Uint8Array(0),
			signature: isSet$1(object.signature) ? bytesFromBase64(object.signature) : /* @__PURE__ */ new Uint8Array(0),
			signatureFormat: isSet$1(object.signatureFormat) ? signatureFormatFromJSON(object.signatureFormat) : isSet$1(object.signature_format) ? signatureFormatFromJSON(object.signature_format) : 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.keySource !== void 0) obj.keySource = SignKeySource.toJSON(message.keySource);
		if (message.input.length !== 0) obj.input = base64FromBytes(message.input);
		if (message.signature.length !== 0) obj.signature = base64FromBytes(message.signature);
		if (message.signatureFormat !== 0) obj.signatureFormat = signatureFormatToJSON(message.signatureFormat);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return VerifyDataRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseVerifyDataRequest();
		message.profile = object.profile ?? "";
		message.keySource = object.keySource !== void 0 && object.keySource !== null ? SignKeySource.fromPartial(object.keySource) : void 0;
		message.input = object.input ?? /* @__PURE__ */ new Uint8Array(0);
		message.signature = object.signature ?? /* @__PURE__ */ new Uint8Array(0);
		message.signatureFormat = object.signatureFormat ?? 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseVerifyDataResponse() {
	return {
		valid: false,
		metadata: void 0
	};
}
const VerifyDataResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.valid !== false) writer.uint32(8).bool(message.valid);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(18).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseVerifyDataResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 8) break;
						message.valid = reader.bool();
						continue;
					case 2:
						if (tag !== 18) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			valid: isSet$1(object.valid) ? globalThis.Boolean(object.valid) : false,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.valid !== false) obj.valid = message.valid;
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return VerifyDataResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseVerifyDataResponse();
		message.valid = object.valid ?? false;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseEncryptDataRequest() {
	return {
		profile: "",
		keySource: void 0,
		plaintext: /* @__PURE__ */ new Uint8Array(0),
		encryptMetadata: void 0,
		metadata: void 0
	};
}
const EncryptDataRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.keySource !== void 0) KeySource.encode(message.keySource, writer.uint32(18).fork()).join();
		if (message.plaintext.length !== 0) writer.uint32(26).bytes(message.plaintext);
		if (message.encryptMetadata !== void 0) EncryptMetadata.encode(message.encryptMetadata, writer.uint32(34).fork()).join();
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(42).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseEncryptDataRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.keySource = KeySource.decode(reader, reader.uint32());
						continue;
					case 3:
						if (tag !== 26) break;
						message.plaintext = reader.bytes();
						continue;
					case 4:
						if (tag !== 34) break;
						message.encryptMetadata = EncryptMetadata.decode(reader, reader.uint32());
						continue;
					case 5:
						if (tag !== 42) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			keySource: isSet$1(object.keySource) ? KeySource.fromJSON(object.keySource) : isSet$1(object.key_source) ? KeySource.fromJSON(object.key_source) : void 0,
			plaintext: isSet$1(object.plaintext) ? bytesFromBase64(object.plaintext) : /* @__PURE__ */ new Uint8Array(0),
			encryptMetadata: isSet$1(object.encryptMetadata) ? EncryptMetadata.fromJSON(object.encryptMetadata) : isSet$1(object.encrypt_metadata) ? EncryptMetadata.fromJSON(object.encrypt_metadata) : void 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.keySource !== void 0) obj.keySource = KeySource.toJSON(message.keySource);
		if (message.plaintext.length !== 0) obj.plaintext = base64FromBytes(message.plaintext);
		if (message.encryptMetadata !== void 0) obj.encryptMetadata = EncryptMetadata.toJSON(message.encryptMetadata);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return EncryptDataRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseEncryptDataRequest();
		message.profile = object.profile ?? "";
		message.keySource = object.keySource !== void 0 && object.keySource !== null ? KeySource.fromPartial(object.keySource) : void 0;
		message.plaintext = object.plaintext ?? /* @__PURE__ */ new Uint8Array(0);
		message.encryptMetadata = object.encryptMetadata !== void 0 && object.encryptMetadata !== null ? EncryptMetadata.fromPartial(object.encryptMetadata) : void 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseEncryptDataResponse() {
	return {
		ciphertext: /* @__PURE__ */ new Uint8Array(0),
		cipherMetadata: void 0,
		descriptor: void 0,
		metadata: void 0
	};
}
const EncryptDataResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.ciphertext.length !== 0) writer.uint32(10).bytes(message.ciphertext);
		if (message.cipherMetadata !== void 0) CipherMetadata.encode(message.cipherMetadata, writer.uint32(18).fork()).join();
		if (message.descriptor !== void 0) CryptoDescriptor.encode(message.descriptor, writer.uint32(34).fork()).join();
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(26).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseEncryptDataResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.ciphertext = reader.bytes();
						continue;
					case 2:
						if (tag !== 18) break;
						message.cipherMetadata = CipherMetadata.decode(reader, reader.uint32());
						continue;
					case 4:
						if (tag !== 34) break;
						message.descriptor = CryptoDescriptor.decode(reader, reader.uint32());
						continue;
					case 3:
						if (tag !== 26) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			ciphertext: isSet$1(object.ciphertext) ? bytesFromBase64(object.ciphertext) : /* @__PURE__ */ new Uint8Array(0),
			cipherMetadata: isSet$1(object.cipherMetadata) ? CipherMetadata.fromJSON(object.cipherMetadata) : isSet$1(object.cipher_metadata) ? CipherMetadata.fromJSON(object.cipher_metadata) : void 0,
			descriptor: isSet$1(object.descriptor) ? CryptoDescriptor.fromJSON(object.descriptor) : void 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.ciphertext.length !== 0) obj.ciphertext = base64FromBytes(message.ciphertext);
		if (message.cipherMetadata !== void 0) obj.cipherMetadata = CipherMetadata.toJSON(message.cipherMetadata);
		if (message.descriptor !== void 0) obj.descriptor = CryptoDescriptor.toJSON(message.descriptor);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return EncryptDataResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseEncryptDataResponse();
		message.ciphertext = object.ciphertext ?? /* @__PURE__ */ new Uint8Array(0);
		message.cipherMetadata = object.cipherMetadata !== void 0 && object.cipherMetadata !== null ? CipherMetadata.fromPartial(object.cipherMetadata) : void 0;
		message.descriptor = object.descriptor !== void 0 && object.descriptor !== null ? CryptoDescriptor.fromPartial(object.descriptor) : void 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseDecryptDataRequest() {
	return {
		profile: "",
		keySource: void 0,
		ciphertext: /* @__PURE__ */ new Uint8Array(0),
		decryptMetadata: void 0,
		metadata: void 0
	};
}
const DecryptDataRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.profile !== "") writer.uint32(10).string(message.profile);
		if (message.keySource !== void 0) KeySource.encode(message.keySource, writer.uint32(18).fork()).join();
		if (message.ciphertext.length !== 0) writer.uint32(26).bytes(message.ciphertext);
		if (message.decryptMetadata !== void 0) DecryptMetadata.encode(message.decryptMetadata, writer.uint32(34).fork()).join();
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(42).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseDecryptDataRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.profile = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.keySource = KeySource.decode(reader, reader.uint32());
						continue;
					case 3:
						if (tag !== 26) break;
						message.ciphertext = reader.bytes();
						continue;
					case 4:
						if (tag !== 34) break;
						message.decryptMetadata = DecryptMetadata.decode(reader, reader.uint32());
						continue;
					case 5:
						if (tag !== 42) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			profile: isSet$1(object.profile) ? globalThis.String(object.profile) : "",
			keySource: isSet$1(object.keySource) ? KeySource.fromJSON(object.keySource) : isSet$1(object.key_source) ? KeySource.fromJSON(object.key_source) : void 0,
			ciphertext: isSet$1(object.ciphertext) ? bytesFromBase64(object.ciphertext) : /* @__PURE__ */ new Uint8Array(0),
			decryptMetadata: isSet$1(object.decryptMetadata) ? DecryptMetadata.fromJSON(object.decryptMetadata) : isSet$1(object.decrypt_metadata) ? DecryptMetadata.fromJSON(object.decrypt_metadata) : void 0,
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.profile !== "") obj.profile = message.profile;
		if (message.keySource !== void 0) obj.keySource = KeySource.toJSON(message.keySource);
		if (message.ciphertext.length !== 0) obj.ciphertext = base64FromBytes(message.ciphertext);
		if (message.decryptMetadata !== void 0) obj.decryptMetadata = DecryptMetadata.toJSON(message.decryptMetadata);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return DecryptDataRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseDecryptDataRequest();
		message.profile = object.profile ?? "";
		message.keySource = object.keySource !== void 0 && object.keySource !== null ? KeySource.fromPartial(object.keySource) : void 0;
		message.ciphertext = object.ciphertext ?? /* @__PURE__ */ new Uint8Array(0);
		message.decryptMetadata = object.decryptMetadata !== void 0 && object.decryptMetadata !== null ? DecryptMetadata.fromPartial(object.decryptMetadata) : void 0;
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseDecryptDataResponse() {
	return {
		plaintext: /* @__PURE__ */ new Uint8Array(0),
		metadata: void 0
	};
}
const DecryptDataResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.plaintext.length !== 0) writer.uint32(10).bytes(message.plaintext);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(18).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseDecryptDataResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.plaintext = reader.bytes();
						continue;
					case 2:
						if (tag !== 18) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			plaintext: isSet$1(object.plaintext) ? bytesFromBase64(object.plaintext) : /* @__PURE__ */ new Uint8Array(0),
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.plaintext.length !== 0) obj.plaintext = base64FromBytes(message.plaintext);
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return DecryptDataResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseDecryptDataResponse();
		message.plaintext = object.plaintext ?? /* @__PURE__ */ new Uint8Array(0);
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseBenchmarkRequest() {
	return { metadata: void 0 };
}
const BenchmarkRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(10).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseBenchmarkRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return { metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0 };
	},
	toJSON(message) {
		const obj = {};
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return BenchmarkRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseBenchmarkRequest();
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseBenchmarkResponse() {
	return {
		benchmarkResults: "",
		metadata: void 0
	};
}
const BenchmarkResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.benchmarkResults !== "") writer.uint32(10).string(message.benchmarkResults);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(18).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseBenchmarkResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.benchmarkResults = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			benchmarkResults: isSet$1(object.benchmarkResults) ? globalThis.String(object.benchmarkResults) : isSet$1(object.benchmark_results) ? globalThis.String(object.benchmark_results) : "",
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.benchmarkResults !== "") obj.benchmarkResults = message.benchmarkResults;
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return BenchmarkResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseBenchmarkResponse();
		message.benchmarkResults = object.benchmarkResults ?? "";
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseFakeEndpointRequest() {
	return { metadata: void 0 };
}
const FakeEndpointRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(10).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseFakeEndpointRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return { metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0 };
	},
	toJSON(message) {
		const obj = {};
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return FakeEndpointRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseFakeEndpointRequest();
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
function createBaseFakeEndpointResponse() {
	return {
		message: "",
		metadata: void 0
	};
}
const FakeEndpointResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.message !== "") writer.uint32(10).string(message.message);
		if (message.metadata !== void 0) Metadata.encode(message.metadata, writer.uint32(18).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseFakeEndpointResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.message = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.metadata = Metadata.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			message: isSet$1(object.message) ? globalThis.String(object.message) : "",
			metadata: isSet$1(object.metadata) ? Metadata.fromJSON(object.metadata) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.message !== "") obj.message = message.message;
		if (message.metadata !== void 0) obj.metadata = Metadata.toJSON(message.metadata);
		return obj;
	},
	create(base) {
		return FakeEndpointResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseFakeEndpointResponse();
		message.message = object.message ?? "";
		message.metadata = object.metadata !== void 0 && object.metadata !== null ? Metadata.fromPartial(object.metadata) : void 0;
		return message;
	}
};
var CryptoServiceClientImpl = class {
	rpc;
	service;
	constructor(rpc, opts) {
		this.service = opts?.service || "cryptobroker.v1.CryptoService";
		this.rpc = rpc;
		this.HashData = this.HashData.bind(this);
		this.SignCertificate = this.SignCertificate.bind(this);
		this.SignData = this.SignData.bind(this);
		this.VerifyData = this.VerifyData.bind(this);
		this.EncryptData = this.EncryptData.bind(this);
		this.DecryptData = this.DecryptData.bind(this);
	}
	HashData(request) {
		const data = HashDataRequest.encode(request).finish();
		return this.rpc.request(this.service, "HashData", data).then((data) => HashDataResponse.decode(new BinaryReader(data)));
	}
	SignCertificate(request) {
		const data = SignCertificateRequest.encode(request).finish();
		return this.rpc.request(this.service, "SignCertificate", data).then((data) => SignCertificateResponse.decode(new BinaryReader(data)));
	}
	SignData(request) {
		const data = SignDataRequest.encode(request).finish();
		return this.rpc.request(this.service, "SignData", data).then((data) => SignDataResponse.decode(new BinaryReader(data)));
	}
	VerifyData(request) {
		const data = VerifyDataRequest.encode(request).finish();
		return this.rpc.request(this.service, "VerifyData", data).then((data) => VerifyDataResponse.decode(new BinaryReader(data)));
	}
	EncryptData(request) {
		const data = EncryptDataRequest.encode(request).finish();
		return this.rpc.request(this.service, "EncryptData", data).then((data) => EncryptDataResponse.decode(new BinaryReader(data)));
	}
	DecryptData(request) {
		const data = DecryptDataRequest.encode(request).finish();
		return this.rpc.request(this.service, "DecryptData", data).then((data) => DecryptDataResponse.decode(new BinaryReader(data)));
	}
};
var CryptoDevServiceClientImpl = class {
	rpc;
	service;
	constructor(rpc, opts) {
		this.service = opts?.service || "cryptobroker.v1.CryptoDevService";
		this.rpc = rpc;
		this.Benchmark = this.Benchmark.bind(this);
		this.FakeEndpoint = this.FakeEndpoint.bind(this);
	}
	Benchmark(request) {
		const data = BenchmarkRequest.encode(request).finish();
		return this.rpc.request(this.service, "Benchmark", data).then((data) => BenchmarkResponse.decode(new BinaryReader(data)));
	}
	FakeEndpoint(request) {
		const data = FakeEndpointRequest.encode(request).finish();
		return this.rpc.request(this.service, "FakeEndpoint", data).then((data) => FakeEndpointResponse.decode(new BinaryReader(data)));
	}
};
function bytesFromBase64(b64) {
	if (globalThis.Buffer) return Uint8Array.from(globalThis.Buffer.from(b64, "base64"));
	else {
		const bin = globalThis.atob(b64);
		const arr = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; ++i) arr[i] = bin.charCodeAt(i);
		return arr;
	}
}
function base64FromBytes(arr) {
	if (globalThis.Buffer) return globalThis.Buffer.from(arr).toString("base64");
	else {
		const bin = [];
		arr.forEach((byte) => {
			bin.push(globalThis.String.fromCharCode(byte));
		});
		return globalThis.btoa(bin.join(""));
	}
}
function isSet$1(value) {
	return value !== null && value !== void 0;
}
// src/lib/proto/third_party/grpc/health/v1/health.ts
function healthCheckResponse_ServingStatusFromJSON(object) {
	switch (object) {
		case 0:
		case "UNKNOWN": return 0;
		case 1:
		case "SERVING": return 1;
		case 2:
		case "NOT_SERVING": return 2;
		case 3:
		case "SERVICE_UNKNOWN": return 3;
		default: return -1;
	}
}
function healthCheckResponse_ServingStatusToJSON(object) {
	switch (object) {
		case 0: return "UNKNOWN";
		case 1: return "SERVING";
		case 2: return "NOT_SERVING";
		case 3: return "SERVICE_UNKNOWN";
		default: return "UNRECOGNIZED";
	}
}
function createBaseHealthCheckRequest() {
	return { service: "" };
}
const HealthCheckRequest = {
	encode(message, writer = new BinaryWriter()) {
		if (message.service !== "") writer.uint32(10).string(message.service);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseHealthCheckRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.service = reader.string();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return { service: isSet(object.service) ? globalThis.String(object.service) : "" };
	},
	toJSON(message) {
		const obj = {};
		if (message.service !== "") obj.service = message.service;
		return obj;
	},
	create(base) {
		return HealthCheckRequest.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseHealthCheckRequest();
		message.service = object.service ?? "";
		return message;
	}
};
function createBaseHealthCheckResponse() {
	return { status: 0 };
}
const HealthCheckResponse = {
	encode(message, writer = new BinaryWriter()) {
		if (message.status !== 0) writer.uint32(8).int32(message.status);
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseHealthCheckResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 8) break;
						message.status = reader.int32();
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return { status: isSet(object.status) ? healthCheckResponse_ServingStatusFromJSON(object.status) : 0 };
	},
	toJSON(message) {
		const obj = {};
		if (message.status !== 0) obj.status = healthCheckResponse_ServingStatusToJSON(message.status);
		return obj;
	},
	create(base) {
		return HealthCheckResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseHealthCheckResponse();
		message.status = object.status ?? 0;
		return message;
	}
};
function createBaseHealthListRequest() {
	return {};
}
const HealthListRequest = {
	encode(_, writer = new BinaryWriter()) {
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseHealthListRequest();
			while (reader.pos < end) {
				const tag = reader.uint32();
				tag >>> 3;
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(_) {
		return {};
	},
	toJSON(_) {
		return {};
	},
	create(base) {
		return HealthListRequest.fromPartial(base ?? {});
	},
	fromPartial(_) {
		return createBaseHealthListRequest();
	}
};
function createBaseHealthListResponse() {
	return { statuses: {} };
}
const HealthListResponse = {
	encode(message, writer = new BinaryWriter()) {
		globalThis.Object.entries(message.statuses).forEach(([key, value]) => {
			HealthListResponse_StatusesEntry.encode({
				key,
				value
			}, writer.uint32(10).fork()).join();
		});
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseHealthListResponse();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1: {
						if (tag !== 10) break;
						const entry1 = HealthListResponse_StatusesEntry.decode(reader, reader.uint32());
						if (entry1.value !== void 0) message.statuses[entry1.key] = entry1.value;
						continue;
					}
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return { statuses: isObject(object.statuses) ? globalThis.Object.entries(object.statuses).reduce((acc, [key, value]) => {
			globalThis.Object.defineProperty(acc, key, {
				value: HealthCheckResponse.fromJSON(value),
				enumerable: true,
				configurable: true,
				writable: true
			});
			return acc;
		}, {}) : {} };
	},
	toJSON(message) {
		const obj = {};
		if (message.statuses) {
			const entries = globalThis.Object.entries(message.statuses);
			if (entries.length > 0) {
				obj.statuses = {};
				entries.forEach(([k, v]) => {
					obj.statuses[k] = HealthCheckResponse.toJSON(v);
				});
			}
		}
		return obj;
	},
	create(base) {
		return HealthListResponse.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseHealthListResponse();
		message.statuses = globalThis.Object.entries(object.statuses ?? {}).reduce((acc, [key, value]) => {
			if (value !== void 0) acc[key] = HealthCheckResponse.fromPartial(value);
			return acc;
		}, {});
		return message;
	}
};
function createBaseHealthListResponse_StatusesEntry() {
	return {
		key: "",
		value: void 0
	};
}
const HealthListResponse_StatusesEntry = {
	encode(message, writer = new BinaryWriter()) {
		if (message.key !== "") writer.uint32(10).string(message.key);
		if (message.value !== void 0) HealthCheckResponse.encode(message.value, writer.uint32(18).fork()).join();
		return writer;
	},
	decode(input, length) {
		const reader = input instanceof BinaryReader ? input : new BinaryReader(input);
		const previousRecursionDepth = reader.__tsProtoDecodeDepth ?? 0;
		if (previousRecursionDepth >= 100) throw new globalThis.Error("protobuf decode recursion limit exceeded");
		reader.__tsProtoDecodeDepth = previousRecursionDepth + 1;
		try {
			const end = length === void 0 ? reader.len : reader.pos + length;
			const message = createBaseHealthListResponse_StatusesEntry();
			while (reader.pos < end) {
				const tag = reader.uint32();
				switch (tag >>> 3) {
					case 1:
						if (tag !== 10) break;
						message.key = reader.string();
						continue;
					case 2:
						if (tag !== 18) break;
						message.value = HealthCheckResponse.decode(reader, reader.uint32());
						continue;
				}
				if ((tag & 7) === 4 || tag === 0) break;
				reader.skip(tag & 7);
			}
			return message;
		} finally {
			reader.__tsProtoDecodeDepth = previousRecursionDepth;
		}
	},
	fromJSON(object) {
		return {
			key: isSet(object.key) ? globalThis.String(object.key) : "",
			value: isSet(object.value) ? HealthCheckResponse.fromJSON(object.value) : void 0
		};
	},
	toJSON(message) {
		const obj = {};
		if (message.key !== "") obj.key = message.key;
		if (message.value !== void 0) obj.value = HealthCheckResponse.toJSON(message.value);
		return obj;
	},
	create(base) {
		return HealthListResponse_StatusesEntry.fromPartial(base ?? {});
	},
	fromPartial(object) {
		const message = createBaseHealthListResponse_StatusesEntry();
		message.key = object.key ?? "";
		message.value = object.value !== void 0 && object.value !== null ? HealthCheckResponse.fromPartial(object.value) : void 0;
		return message;
	}
};
var HealthClientImpl = class {
	rpc;
	service;
	constructor(rpc, opts) {
		this.service = opts?.service || "grpc.health.v1.Health";
		this.rpc = rpc;
		this.Check = this.Check.bind(this);
		this.List = this.List.bind(this);
	}
	Check(request) {
		const data = HealthCheckRequest.encode(request).finish();
		return this.rpc.request(this.service, "Check", data).then((data) => HealthCheckResponse.decode(new BinaryReader(data)));
	}
	List(request) {
		const data = HealthListRequest.encode(request).finish();
		return this.rpc.request(this.service, "List", data).then((data) => HealthListResponse.decode(new BinaryReader(data)));
	}
};
function isObject(value) {
	return typeof value === "object" && value !== null;
}
function isSet(value) {
	return value !== null && value !== void 0;
}
// src/lib/request_validation.ts
const maxProfileNameLen = 64;
const maxHashDataInputBytes = 1048576;
const maxCSRBytes = 65536;
const maxCACertBytes = 65536;
const maxSubjectLen = 1024;
const maxCRLDistributionPoints = 16;
const maxCRLDistributionPointLen = 2048;
const maxKeyIdLen = 64;
const maxMetadataIdLen = 128;
const maxTraceIdLen = 32;
const maxSpanIdLen = 16;
const maxTraceFlagsLen = 2;
const maxTraceStateLen = 512;
const maxCorrelationIdLen = 128;
const maxUint64 = BigInt("18446744073709551615");
function typeError(field, msg) {
	return /* @__PURE__ */ new TypeError(`${field}: ${msg}`);
}
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function assertObject(value, field) {
	if (!isRecord(value) || Object.keys(value).length === 0) throw typeError(field, "must be a non-empty object");
}
function assertString(value, field, max, required = false) {
	if (typeof value !== "string") throw typeError(field, "must be a string");
	if (required && value === "") throw typeError(field, "required");
	if (value.length > max) throw typeError(field, `too large (max ${max})`);
}
function assertOptionalString(value, field, max) {
	if (value === void 0) return;
	assertString(value, field, max);
}
function enumKeysToStringArray(enumType) {
	return Object.keys(enumType).filter((key) => isNaN(Number(key))).filter((key) => key !== "UNRECOGNIZED");
}
function assertEnumValue(value, enumType, field) {
	const values = Object.values(enumType).filter((v) => typeof v === "number").filter((v) => v != -1);
	const stringValues = enumKeysToStringArray(enumType);
	if (!values.includes(value)) throw typeError(field, `must be one of: ${stringValues.join(", ")}`);
}
function assertOptionalEnumValue(value, enumType, field) {
	if (value === void 0) return;
	assertEnumValue(value, enumType, field);
}
function assertOptionalUint32(value, field) {
	if (value === void 0) return;
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 0xffffffff) throw typeError(field, "must be an unsigned 32-bit integer");
}
function assertOptionalUint64(value, field) {
	if (value === void 0) return;
	if (typeof value === "bigint") {
		if (value < 0n || value > maxUint64) throw typeError(field, "must be a uint64-compatible value");
		return;
	}
	if (typeof value === "number") {
		if (!Number.isSafeInteger(value) || value < 0 || value > Number.MAX_SAFE_INTEGER) throw typeError(field, "must be a uint64-compatible value");
		return;
	}
	throw typeError(field, "must be a uint64-compatible value");
}
function assertUint8Array(value, field) {
	if (!(value instanceof Uint8Array)) throw typeError(field, "must be Uint8Array");
}
function assertOptionalUint8Array(value, field) {
	if (value === void 0) return;
	assertUint8Array(value, field);
}
function validateMetadata(metadata) {
	if (metadata === void 0) return;
	assertObject(metadata, "metadata");
	assertOptionalString(metadata.id, "metadata.id", maxMetadataIdLen);
	if (metadata.traceContext === void 0) return;
	assertObject(metadata.traceContext, "metadata.traceContext");
	assertString(metadata.traceContext.traceId, "metadata.traceContext.traceId", maxTraceIdLen);
	assertString(metadata.traceContext.spanId, "metadata.traceContext.spanId", maxSpanIdLen);
	assertString(metadata.traceContext.traceFlags, "metadata.traceContext.traceFlags", maxTraceFlagsLen);
	assertString(metadata.traceContext.traceState, "metadata.traceContext.traceState", maxTraceStateLen);
	assertString(metadata.traceContext.correlationId, "metadata.traceContext.correlationId", maxCorrelationIdLen);
}
function validateSignKeySource(signKeySource) {
	assertObject(signKeySource, "keySource");
	if (signKeySource.single !== void 0) {
		assertObject(signKeySource.single, "keySource.single");
		assertOptionalString(signKeySource.single.keyId, "keySource.single.keyId", maxKeyIdLen);
		assertOptionalUint8Array(signKeySource.single.rawKey, "keySource.single.rawKey");
	}
	if (signKeySource.componentKeys !== void 0) {
		assertObject(signKeySource.componentKeys, "keySource.componentKeys");
		if (!signKeySource.componentKeys.keys || !Array.isArray(signKeySource.componentKeys.keys)) throw typeError("keySource.componentKeys.keys", "must be an array");
		signKeySource.componentKeys.keys.forEach((keySource, index) => {
			assertObject(keySource, `keySource.componentKeys.keys[${index}]`);
			assertOptionalString(keySource.keyId, `keySource.componentKeys.keys[${index}].keyId`, maxKeyIdLen);
			assertOptionalUint8Array(keySource.rawKey, `keySource.componentKeys.keys[${index}].rawKey`);
		});
	}
	if (signKeySource.single !== void 0 && signKeySource.componentKeys !== void 0) throw typeError("keySource", "too many key sources - either single or componentKeys must be provided");
	if (signKeySource.single === void 0 && signKeySource.componentKeys === void 0) throw typeError("keySource", "missing key source - either single or componentKeys must be provided");
}
function validateBenchmarkPayload(payload) {
	assertObject(payload, "payload");
	validateMetadata(payload.metadata);
}
function validateHashDataPayload(payload) {
	assertObject(payload, "payload");
	assertString(payload.profile, "profile", maxProfileNameLen, true);
	assertEnumValue(payload.outputFormat, HashOutputFormat, "outputFormat");
	assertUint8Array(payload.input, "input");
	assertOptionalUint32(payload.outputBytes, "outputBytes");
	if (payload.input.length > maxHashDataInputBytes) throw typeError("input", `too large (max ${maxHashDataInputBytes})`);
	validateMetadata(payload.metadata);
}
function validateSignCertificatePayload(payload) {
	assertObject(payload, "payload");
	assertString(payload.profile, "profile", maxProfileNameLen, true);
	assertString(payload.csr, "csr", maxCSRBytes, true);
	assertString(payload.caCert, "caCert", maxCACertBytes, true);
	assertObject(payload.keySource, "keySource");
	assertOptionalUint64(payload.validNotBefore, "validNotBefore");
	assertOptionalUint64(payload.validNotAfter, "validNotAfter");
	assertOptionalString(payload.subject, "subject", maxSubjectLen);
	assertEnumValue(payload.outputFormat, SignOutputFormat, "outputFormat");
	if (payload.crlDistributionPoints !== void 0) {
		if (!Array.isArray(payload.crlDistributionPoints)) throw typeError("crlDistributionPoints", "must be an array");
		if (payload.crlDistributionPoints.length > maxCRLDistributionPoints) throw typeError("crlDistributionPoints", `too many entries (max ${maxCRLDistributionPoints})`);
		payload.crlDistributionPoints.forEach((value, index) => {
			assertString(value, `crlDistributionPoints[${index}]`, maxCRLDistributionPointLen);
		});
	}
	validateMetadata(payload.metadata);
	validateSignKeySource(payload.keySource);
}
function validateEncryptDataPayload(payload) {
	assertObject(payload, "payload");
	assertString(payload.profile, "profile", maxProfileNameLen, true);
	assertObject(payload.keySource, "keySource");
	assertOptionalString(payload.keySource.keyId, "keySource.keyId", maxKeyIdLen);
	assertOptionalUint8Array(payload.keySource.rawKey, "keySource.rawKey");
	assertUint8Array(payload.plaintext, "plaintext");
	assertObject(payload.encryptMetadata, "encryptMetadata");
	assertUint8Array(payload.encryptMetadata.nonce, "encryptMetadata.nonce");
	assertOptionalUint8Array(payload.encryptMetadata.aad, "encryptMetadata.aad");
	if (payload.keySource.keyId === void 0 && payload.keySource.rawKey === void 0) throw typeError("keySource", "missing key source - either keyId or rawKey must be provided");
	if (payload.keySource.keyId !== void 0 && payload.keySource.rawKey !== void 0) throw typeError("keySource", "too many key sources - either keyId or rawKey must be provided");
	validateMetadata(payload.metadata);
}
function validateDecryptDataPayload(payload) {
	assertObject(payload, "payload");
	assertString(payload.profile, "profile", maxProfileNameLen, true);
	assertObject(payload.keySource, "keySource");
	assertOptionalString(payload.keySource.keyId, "keySource.keyId", maxKeyIdLen);
	assertOptionalUint8Array(payload.keySource.rawKey, "keySource.rawKey");
	assertUint8Array(payload.ciphertext, "ciphertext");
	assertObject(payload.decryptMetadata, "decryptMetadata");
	assertUint8Array(payload.decryptMetadata.nonce, "decryptMetadata.nonce");
	assertOptionalUint8Array(payload.decryptMetadata.aad, "decryptMetadata.aad");
	assertOptionalUint8Array(payload.decryptMetadata.tag, "decryptMetadata.tag");
	if (payload.keySource.keyId === void 0 && payload.keySource.rawKey === void 0) throw typeError("keySource", "missing key source - either keyId or rawKey must be provided");
	if (payload.keySource.keyId !== void 0 && payload.keySource.rawKey !== void 0) throw typeError("keySource", "too many key sources - either keyId or rawKey must be provided");
	validateMetadata(payload.metadata);
}
function validateSignDataPayload(payload) {
	assertObject(payload, "payload");
	assertString(payload.profile, "profile", maxProfileNameLen, true);
	assertObject(payload.keySource, "keySource");
	assertObject(payload.input, "input");
	assertOptionalEnumValue(payload.signatureFormat, SignatureFormat, "signatureFormat");
	validateMetadata(payload.metadata);
	validateSignKeySource(payload.keySource);
}
function validateVerifyDataPayload(payload) {
	assertObject(payload, "payload");
	assertString(payload.profile, "profile", maxProfileNameLen, true);
	assertObject(payload.keySource, "keySource");
	assertObject(payload.input, "input");
	assertUint8Array(payload.signature, "signature");
	assertOptionalEnumValue(payload.signatureFormat, SignatureFormat, "signatureFormat");
	validateMetadata(payload.metadata);
	validateSignKeySource(payload.keySource);
}
// \0@oxc-project+runtime@0.162.0/helpers/esm/decorate.js
function __decorate(decorators, target, key, desc) {
	var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
	if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
	else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
	return c > 3 && r && Object.defineProperty(target, key, r), r;
}
// src/lib/client.ts
const breakers = /* @__PURE__ */ new WeakMap();
function WithCircuitBreaker(_prototype, name, descriptor) {
	const original = descriptor.value;
	descriptor.value = function(...args) {
		const self = this;
		let byMethod = breakers.get(self);
		if (!byMethod) {
			byMethod = /* @__PURE__ */ new Map();
			breakers.set(self, byMethod);
		}
		let breaker = byMethod.get(name);
		if (!breaker) {
			breaker = new opossum.default((...args) => original.apply(this, args), self.breakerConfig);
			byMethod.set(name, breaker);
		}
		return breaker.fire(...args);
	};
	return descriptor;
}
var CryptoBrokerClient = class CryptoBrokerClient {
	client;
	healthClient;
	devClient;
	address;
	conn;
	breakerConfig;
	constructor(opts = {}) {
		this.address = "unix:/tmp/open-crypto-broker/crypto-broker-server.sock";
		const grpcOptions = {
			["grpc.service_config"]: JSON.stringify(defaultServiceConfig),
			...opts.grpcOptions,
			["grpc.max_send_message_length"]: 2097152,
			["grpc.max_receive_message_length"]: 1048576
		};
		this.breakerConfig = circuitBreakerConfigFactory(opts.circuitBreakerOptions);
		this.conn = new _grpc_grpc_js.Client(this.address, _grpc_grpc_js.credentials.createInsecure(), grpcOptions);
		const sendRequest = (service, method, data) => {
			const path = `/${service}/${method}`;
			return new Promise((resolve, reject) => {
				const resultCallback = (err, res) => {
					if (err) return reject(err);
					resolve(res);
				};
				function passThrough(argument) {
					return argument;
				}
				this.conn.makeUnaryRequest(path, (d) => Buffer.from(d), passThrough, data, resultCallback);
			});
		};
		const rpc = { request: sendRequest };
		const hcRpc = { request: sendRequest };
		this.client = new CryptoServiceClientImpl(rpc);
		this.healthClient = new HealthClientImpl(hcRpc);
		this.devClient = new CryptoDevServiceClientImpl(rpc);
	}
	static async NewLibrary(opts) {
		const instance = new CryptoBrokerClient(opts);
		const conn_max_retries = opts?.connectOptions?.retryAmount ?? 60;
		const conn_retry_delay_ms = 1e3;
		for (let attempt = 1; attempt <= conn_max_retries; attempt++) {
			const deadline = Date.now() + conn_retry_delay_ms;
			try {
				await new Promise((resolve, reject) => {
					instance.conn.waitForReady(deadline, (err) => err ? reject(err) : resolve());
				});
				return instance;
			} catch {
				console.error(`Could not establish connection. Retrying... (${attempt}/${conn_max_retries})`);
			}
		}
		throw new Error("retry limit reached");
	}
	async benchmarkData(payload) {
		validateBenchmarkPayload(payload);
		const req = { metadata: {
			id: payload.metadata?.id || (0, crypto.randomUUID)(),
			...payload.metadata?.traceContext !== void 0 && { traceContext: payload.metadata?.traceContext }
		} };
		return this.devClient.Benchmark(req).then((res) => res);
	}
	async hashData(payload) {
		validateHashDataPayload(payload);
		const req = {
			profile: payload.profile,
			input: payload.input,
			outputFormat: payload.outputFormat,
			outputBytes: payload.outputBytes,
			metadata: {
				id: payload.metadata?.id || (0, crypto.randomUUID)(),
				...payload.metadata?.traceContext !== void 0 && { traceContext: payload.metadata?.traceContext }
			}
		};
		return this.client.HashData(req).then((res) => res);
	}
	async signCertificate(payload) {
		validateSignCertificatePayload(payload);
		const keySource = formatValidateSignKeySource(payload.keySource, "private");
		const req = {
			profile: payload.profile,
			csr: payload.csr,
			caCert: payload.caCert,
			keySource,
			outputFormat: payload.outputFormat,
			metadata: {
				id: payload.metadata?.id || (0, crypto.randomUUID)(),
				...payload.metadata?.traceContext !== void 0 && { traceContext: payload.metadata?.traceContext }
			},
			validNotBefore: payload.validNotBefore,
			validNotAfter: payload.validNotAfter,
			subject: payload.subject,
			crlDistributionPoints: payload.crlDistributionPoints || []
		};
		return this.client.SignCertificate(req).then((res) => res);
	}
	async encryptData(payload) {
		validateEncryptDataPayload(payload);
		const req = {
			profile: payload.profile,
			keySource: payload.keySource,
			plaintext: payload.plaintext,
			encryptMetadata: payload.encryptMetadata,
			metadata: {
				id: payload.metadata?.id || (0, crypto.randomUUID)(),
				...payload.metadata?.traceContext !== void 0 && { traceContext: payload.metadata?.traceContext }
			}
		};
		return this.client.EncryptData(req).then((res) => res);
	}
	async decryptData(payload) {
		validateDecryptDataPayload(payload);
		const req = {
			profile: payload.profile,
			keySource: payload.keySource,
			ciphertext: payload.ciphertext,
			decryptMetadata: payload.decryptMetadata,
			metadata: {
				id: payload.metadata?.id || (0, crypto.randomUUID)(),
				...payload.metadata?.traceContext !== void 0 && { traceContext: payload.metadata?.traceContext }
			}
		};
		return this.client.DecryptData(req).then((res) => res);
	}
	async signData(payload) {
		validateSignDataPayload(payload);
		const keySource = formatValidateSignKeySource(payload.keySource, "private");
		const req = {
			profile: payload.profile,
			keySource,
			input: payload.input,
			signatureFormat: payload.signatureFormat,
			metadata: {
				id: payload.metadata?.id || (0, crypto.randomUUID)(),
				...payload.metadata?.traceContext !== void 0 && { traceContext: payload.metadata?.traceContext }
			}
		};
		return this.client.SignData(req).then((res) => res);
	}
	async verifyData(payload) {
		validateVerifyDataPayload(payload);
		const keySource = formatValidateSignKeySource(payload.keySource, "public");
		const req = {
			profile: payload.profile,
			keySource,
			input: payload.input,
			signature: payload.signature,
			signatureFormat: payload.signatureFormat,
			metadata: {
				id: payload.metadata?.id || (0, crypto.randomUUID)(),
				...payload.metadata?.traceContext !== void 0 && { traceContext: payload.metadata?.traceContext }
			}
		};
		return this.client.VerifyData(req).then((res) => res);
	}
	async healthData() {
		const req = { service: "" };
		const status_unknown = { status: 0 };
		return this.healthClient.Check(req).then((res) => res).catch(() => status_unknown);
	}
};
__decorate([WithCircuitBreaker], CryptoBrokerClient.prototype, "hashData", null);
__decorate([WithCircuitBreaker], CryptoBrokerClient.prototype, "signCertificate", null);
__decorate([WithCircuitBreaker], CryptoBrokerClient.prototype, "encryptData", null);
__decorate([WithCircuitBreaker], CryptoBrokerClient.prototype, "decryptData", null);
__decorate([WithCircuitBreaker], CryptoBrokerClient.prototype, "signData", null);
__decorate([WithCircuitBreaker], CryptoBrokerClient.prototype, "verifyData", null);
__decorate([WithCircuitBreaker], CryptoBrokerClient.prototype, "healthData", null);
const VERSION = "0.6.0";
const GIT_HASH = "0a33e2a124da219ddba270be4d37f4081bf143bd";
exports.CryptoBrokerClient = CryptoBrokerClient;
exports.DecryptDataResponse = DecryptDataResponse;
exports.EncryptDataResponse = EncryptDataResponse;
exports.GIT_HASH = GIT_HASH;
exports.HashDataOutputFormat = HashOutputFormat;
exports.HashDataResponse = HashDataResponse;
exports.SignCertificateOutputFormat = SignOutputFormat;
exports.SignCertificateResponse = SignCertificateResponse;
exports.SignDataResponse = SignDataResponse;
exports.SignatureFormat = SignatureFormat;
exports.VERSION = VERSION;

//# sourceMappingURL=client.cjs.map