import { hmac } from '@noble/hashes/hmac.js';
import { sha3_256 } from '@noble/hashes/sha3.js';
import { timingSafeEqual } from 'node:crypto';

/**
 * Symmetric crypto used by auth. SHA3-256 and HMAC-SHA3-256 with 256-bit keys
 * stay strong against quantum computers (Grover's algorithm only halves the
 * security level, leaving 128 bits).
 */

const encoder = new TextEncoder();

export function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

/** 256-bit random token, base64url. Used as the session token. */
export function randomToken(): string {
  return Buffer.from(randomBytes(32)).toString('base64url');
}

/** A uniformly random 6-digit code (rejection sampling, so no digit is more likely). */
export function randomCode(): string {
  const limit = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000;
  for (;;) {
    const [value] = crypto.getRandomValues(new Uint32Array(1));
    if (value! < limit) return String(value! % 1_000_000).padStart(6, '0');
  }
}

export function sha3Hex(input: string): string {
  return Buffer.from(sha3_256(encoder.encode(input))).toString('hex');
}

export function hmacSha3Hex(keyHex: string, message: string): string {
  return Buffer.from(hmac(sha3_256, Buffer.from(keyHex, 'hex'), encoder.encode(message))).toString('hex');
}

/** Compares two strings without leaking where they differ through timing. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
