import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyTotp(secret: unknown, code: string, now = Date.now()): boolean {
  if (typeof secret !== 'string' || !/^[A-Z2-7]{16,128}$/.test(secret) || !/^\d{6}$/.test(code)) return false;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of secret) {
    buffer = (buffer << 5) | alphabet.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 0xff);
    }
  }
  const counter = Math.floor(now / 30000);
  for (const offset of [-1, 0, 1]) {
    if (counter + offset < 0) continue;
    const message = Buffer.alloc(8);
    message.writeBigUInt64BE(BigInt(counter + offset));
    const digest = createHmac('sha1', Buffer.from(bytes)).update(message).digest();
    const index = digest[digest.length - 1] & 0xf;
    const value = ((digest.readUInt32BE(index) & 0x7fffffff) % 1000000).toString().padStart(6, '0');
    if (timingSafeEqual(Buffer.from(code), Buffer.from(value))) return true;
  }
  return false;
}
