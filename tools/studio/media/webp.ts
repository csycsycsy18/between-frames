export function imageChunksOnly(bytes: Buffer) {
  if (bytes.length < 12 || bytes.toString('ascii', 0, 4) !== 'RIFF'
      || bytes.readUInt32LE(4) + 8 !== bytes.length || bytes.toString('ascii', 8, 12) !== 'WEBP') return false;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunk = bytes.toString('ascii', offset, offset + 4);
    if (!['VP8 ', 'VP8L', 'VP8X', 'ALPH'].includes(chunk)) return false;
    const size = bytes.readUInt32LE(offset + 4);
    offset += 8 + size + size % 2;
  }
  return offset === bytes.length;
}
