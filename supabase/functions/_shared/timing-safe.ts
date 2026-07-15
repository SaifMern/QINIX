// Timing-safe string comparison to prevent timing attacks
// Uses a fixed-length approach to avoid leaking length information

export function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);

  // Use a fixed length to prevent leaking length info via timing
  const fixedLength = Math.max(aBytes.length, bBytes.length, 64);

  // XOR all bytes in constant time — always iterate fixedLength
  let result = aBytes.length ^ bBytes.length;
  for (let i = 0; i < fixedLength; i++) {
    // Use 0 for out-of-bounds bytes; the length XOR above catches mismatches
    const aByte = i < aBytes.length ? aBytes[i] : 0;
    const bByte = i < bBytes.length ? bBytes[i] : 0;
    result |= aByte ^ bByte;
  }

  return result === 0;
}
