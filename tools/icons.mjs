// Generates custom 9x9 Go board icons (180, 192, 512) with wood grid & black/white stones.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const g1 = n * 0.34;
  const g2 = n * 0.66;
  const lineW = Math.max(1.5, n * 0.022);
  const stoneR = n * 0.145;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let rgb = 0xe1bd7f; // warm goban wood
      // Outer border
      if (x < n * 0.07 || x > n * 0.93 || y < n * 0.07 || y > n * 0.93) {
        rgb = 0x38574a; // pine green frame
      } else if (Math.abs(x - g1) < lineW || Math.abs(x - g2) < lineW || Math.abs(y - g1) < lineW || Math.abs(y - g2) < lineW) {
        rgb = 0x49381f; // grid line
      }
      // Black stone at (g1, g1) and (g2, g2), White stone at (g2, g1) and (g1, g2)
      const dB1 = Math.hypot(x - g1, y - g1);
      const dB2 = Math.hypot(x - g2, y - g2);
      const dW1 = Math.hypot(x - g2, y - g1);
      const dW2 = Math.hypot(x - g1, y - g2);
      if (dB1 < stoneR || dB2 < stoneR) rgb = 0x1f1f1d;
      else if (dW1 < stoneR || dW2 < stoneR) rgb = (dW1 > stoneR - lineW && dW1 < stoneR) || (dW2 > stoneR - lineW && dW2 < stoneR) ? 0x8a8272 : 0xfbfaf5;

      data.writeUIntBE(rgb, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
